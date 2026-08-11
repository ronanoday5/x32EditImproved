import { mixerState } from '../../core/mixerState.js';

export class RoutingMatrixComponent {
    constructor(containerEl) {
        this.container = containerEl || null;
        this.unsubscribe = null;
        this.activeTab = 'inputs'; // 'inputs' | 'outputs'
        this.inputSourceBank = 'all'; // 'all' | 'local' | 'aes50a' | 'aes50b' | 'card'
        this.outputDestBank = 'all'; // 'all' | 'local' | 'aes50a' | 'aes50b' | 'card' | 'ultranet'
        
        // Input Matrix state: 128 rows (32 Local + 32 S32#1 AES-A + 32 S32#2 AES-B + 32 Card) x 32 Channels
        this.inputMatrixState = Array(128).fill(null).map(() => Array(32).fill(false));
        for (let i = 0; i < 16; i++) {
            this.inputMatrixState[i][i] = true;
        }

        // Output Matrix state: 38 rows (sources) x 96 columns (destinations)
        // Rows:
        // 0-15: MixBus 1-16
        // 16: Main L
        // 17: Main R
        // 18: Mono / Center
        // 19: Monitor L/R
        // 20-25: Matrix 1-6
        // 26-37: Direct Out Ch 1-12
        // Destination Columns:
        // 0-15: Local Console XLR Out 1-16
        // 16-31: S32 #1 Stagebox XLR Out 1-16 (AES50-A)
        // 32-47: S32 #2 Stagebox XLR Out 1-16 (AES50-B)
        // 48-79: Card USB Multitrack Out 1-32
        // 80-95: Ultranet P16 Out 1-16
        this.outputMatrixState = Array(38).fill(null).map(() => Array(96).fill(false));
        for (let i = 0; i < 14; i++) {
            this.outputMatrixState[i][i] = true; // MixBus 1-14 -> Local XLR Out 1-14
            this.outputMatrixState[i][i + 16] = true; // MixBus 1-14 -> S32 #1 Out 1-14
            this.outputMatrixState[i][i + 32] = true; // MixBus 1-14 -> S32 #2 Out 1-14
            this.outputMatrixState[i][i + 48] = true; // MixBus 1-14 -> Card USB Out 1-14
            this.outputMatrixState[i][i + 80] = true; // MixBus 1-14 -> Ultranet P16 1-14
        }
        // Outputs 15 & 16 default to Main L (Row 16) and Main R (Row 17)
        [0, 16, 32, 48, 80].forEach(offset => {
            this.outputMatrixState[16][offset + 14] = true; // Main L -> Out 15
            this.outputMatrixState[17][offset + 15] = true; // Main R -> Out 16
        });

        if (mixerState.state && mixerState.state.routing) {
            if (mixerState.state.routing.matrix && mixerState.state.routing.matrix.length >= 128) {
                this.inputMatrixState = mixerState.state.routing.matrix;
            }
            if (mixerState.state.routing.outputMatrix && mixerState.state.routing.outputMatrix.length >= 38) {
                this.outputMatrixState = mixerState.state.routing.outputMatrix;
            }
        }

        this.hoverRow = -1;
        this.hoverCol = -1;
    }

    mount(containerEl) {
        if (containerEl) this.container = containerEl;
        this.render();
        this.unsubscribe = mixerState.subscribe(() => this.update());
    }

    unmount() {
        if (this.unsubscribe) this.unsubscribe();
        if (this.container) this.container.innerHTML = '';
    }

    render() {
        if (!this.container) return;

        const isInputs = this.activeTab === 'inputs';
        const visibleRowIndices = isInputs ? this.getVisibleInputRows() : this.getVisibleOutputRows();
        const visibleColIndices = isInputs ? this.getVisibleInputCols() : this.getVisibleOutputCols();

        this.container.innerHTML = `
            <style>
                .routing-matrix-wrapper {
                    display: flex;
                    flex-direction: column;
                    height: 100%;
                    background: #0d0f15;
                    color: var(--text-primary, #e1e7f5);
                    font-family: 'Inter', system-ui, -apple-system, sans-serif;
                    user-select: none;
                }

                .routing-top-bar {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    padding: 12px 24px;
                    background: #141722;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                }

                .routing-top-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .routing-sub-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: #090a0f;
                    padding: 6px 12px;
                    border-radius: 6px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                }

                .main-tab-group {
                    display: flex;
                    gap: 8px;
                    background: #090a0f;
                    padding: 4px;
                    border-radius: 8px;
                    border: 1px solid rgba(255, 255, 255, 0.06);
                }

                .main-tab-btn {
                    padding: 8px 24px;
                    background: transparent;
                    border: none;
                    color: #7a829e;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 0.8px;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .main-tab-btn:hover {
                    color: #ffffff;
                    background: rgba(255, 255, 255, 0.05);
                }

                .main-tab-btn.active {
                    background: linear-gradient(135deg, #00f0ff 0%, #0077ff 100%);
                    color: #000000;
                    font-weight: 900;
                    box-shadow: 0 2px 10px rgba(0, 240, 255, 0.35);
                }

                .bank-filter-group {
                    display: flex;
                    gap: 6px;
                    align-items: center;
                }

                .bank-filter-btn {
                    padding: 4px 10px;
                    background: #181c2b;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    color: #8a92b0;
                    font-size: 10px;
                    font-weight: 700;
                    border-radius: 4px;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }

                .bank-filter-btn:hover {
                    background: #252c40;
                    color: #fff;
                }

                .bank-filter-btn.active {
                    background: #00f0ff;
                    color: #000;
                    font-weight: 800;
                    border-color: #00f0ff;
                }

                .routing-actions-group {
                    display: flex;
                    gap: 8px;
                }

                .action-btn {
                    padding: 6px 12px;
                    background: #1c202e;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: #b0b8d0;
                    font-size: 11px;
                    font-weight: 600;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.15s ease;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .action-btn:hover {
                    background: #252a3d;
                    color: #fff;
                    border-color: rgba(255, 255, 255, 0.2);
                }

                .action-btn:active {
                    transform: scale(0.97);
                }

                .exclusivity-badge {
                    font-size: 11px;
                    font-weight: 700;
                    color: #00f0ff;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .matrix-scroll-area {
                    flex: 1;
                    overflow: auto;
                    padding: 20px;
                    background: radial-gradient(circle at 50% 30%, #131622 0%, #090a0f 100%);
                    display: flex;
                    justify-content: flex-start;
                    align-items: flex-start;
                }

                .matrix-grid {
                    display: grid;
                    grid-template-columns: 190px repeat(8, 30px) 12px repeat(8, 30px) 12px repeat(8, 30px) 12px repeat(8, 30px);
                    grid-auto-rows: 30px;
                    gap: 3px 3px;
                    align-items: center;
                    background: #11131c;
                    padding: 16px;
                    border-radius: 12px;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
                }

                .top-corner-header {
                    grid-row: 1 / span 2;
                    grid-column: 1;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: flex-end;
                    padding-right: 14px;
                    border-right: 2px solid rgba(255, 255, 255, 0.1);
                    border-bottom: 2px solid rgba(255, 255, 255, 0.1);
                    font-size: 10px;
                    font-weight: 800;
                    color: var(--text-dim, #555);
                    letter-spacing: 1px;
                }

                .block-header {
                    grid-row: 1;
                    background: rgba(255, 255, 255, 0.03);
                    border-radius: 4px;
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 10px;
                    font-weight: 800;
                    color: #00f0ff;
                    letter-spacing: 1px;
                    margin-bottom: 2px;
                }

                .col-header {
                    grid-row: 2;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 10px;
                    font-weight: 700;
                    color: #8a92b0;
                    height: 100%;
                    border-bottom: 2px solid rgba(255, 255, 255, 0.1);
                }

                .col-header.highlight {
                    color: #00f0ff;
                    font-weight: 900;
                    text-shadow: 0 0 8px rgba(0, 240, 255, 0.6);
                }

                .row-header {
                    display: flex;
                    align-items: center;
                    justify-content: flex-end;
                    padding-right: 14px;
                    font-size: 11px;
                    font-weight: 600;
                    color: #8a92b0;
                    height: 100%;
                    border-right: 2px solid rgba(255, 255, 255, 0.1);
                    white-space: nowrap;
                }

                .row-header.highlight {
                    color: #00f0ff;
                    font-weight: 800;
                    text-shadow: 0 0 8px rgba(0, 240, 255, 0.6);
                }

                .row-header.s32a-tag { color: #ff9d00; }
                .row-header.s32b-tag { color: #e600ff; }
                .row-header.card-tag { color: #00ffaa; }

                .gap-cell {
                    background: transparent;
                    pointer-events: none;
                }

                .matrix-cell {
                    width: 30px;
                    height: 30px;
                    background: #181c28;
                    border-radius: 5px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: all 0.12s ease;
                    border: 1px solid rgba(255, 255, 255, 0.04);
                    position: relative;
                }

                .matrix-cell:hover {
                    background: #252c40;
                    border-color: #00f0ff;
                    transform: scale(1.12);
                    z-index: 10;
                }

                .matrix-cell.crosshair-row,
                .matrix-cell.crosshair-col {
                    background: #202738;
                    border-color: rgba(0, 240, 255, 0.3);
                }

                .matrix-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.12);
                    transition: all 0.15s ease;
                }

                .matrix-cell.connected {
                    background: rgba(0, 240, 255, 0.15);
                    border-color: #00f0ff;
                    box-shadow: inset 0 0 8px rgba(0, 240, 255, 0.4);
                }

                .matrix-cell.connected .matrix-dot {
                    background: #00f0ff;
                    box-shadow: 0 0 10px #00f0ff, 0 0 4px #ffffff;
                    transform: scale(1.3);
                }

                .matrix-cell.connected.s32a-connected {
                    background: rgba(255, 157, 0, 0.2);
                    border-color: #ff9d00;
                }
                .matrix-cell.connected.s32a-connected .matrix-dot { background: #ff9d00; box-shadow: 0 0 10px #ff9d00; }

                .matrix-cell.connected.s32b-connected {
                    background: rgba(230, 0, 255, 0.2);
                    border-color: #e600ff;
                }
                .matrix-cell.connected.s32b-connected .matrix-dot { background: #e600ff; box-shadow: 0 0 10px #e600ff; }
            </style>

            <div class="routing-matrix-wrapper">
                <!-- Top Control Bar -->
                <div class="routing-top-bar">
                    <div class="routing-top-row">
                        <div class="main-tab-group">
                            <button class="main-tab-btn ${isInputs ? 'active' : ''}" data-tab="inputs">🎙️ INPUT ROUTING</button>
                            <button class="main-tab-btn ${!isInputs ? 'active' : ''}" data-tab="outputs">🔊 OUTPUT ROUTING</button>
                        </div>

                        <div class="routing-actions-group">
                            ${isInputs ? `
                                <button class="action-btn" id="btn-patch-1to1-local">⚡ 1:1 Local Patch</button>
                                <button class="action-btn" id="btn-patch-1to1-s32a" style="color: #ff9d00; border-color: rgba(255, 157, 0, 0.3);">🔌 1:1 AES-A IN</button>
                                <button class="action-btn" id="btn-patch-1to1-s32b" style="color: #e600ff; border-color: rgba(230, 0, 255, 0.3);">🔌 1:1 AES-B IN</button>
                            ` : `
                                <button class="action-btn" id="btn-patch-1to1-out">⚡ Default Patch</button>
                            `}
                            <button class="action-btn" id="btn-patch-clear">🚫 Clear All</button>
                        </div>
                    </div>

                    <div class="routing-sub-row">
                        <div class="exclusivity-badge">
                            ${isInputs ? '🔒 EXCLUSIVE SINGLE SOURCE: Supports AES-A Stagebox (32ch) + AES-B Stagebox (32ch) + Local XLR (32ch) + USB Card (32ch).' : '🔒 EXCLUSIVE OUTPUT PORT SOURCE: Map console MixBusses, Main L/R, & Matrix to physical XLRs, stageboxes, & USB Card.'}
                        </div>
                        <div class="bank-filter-group">
                            <span style="font-size: 10px; color: #667; font-weight: 700; margin-right: 4px;">${isInputs ? 'SOURCE VIEW:' : 'DESTINATION VIEW:'}</span>
                            ${isInputs ? `
                                <button class="bank-filter-btn ${this.inputSourceBank === 'all' ? 'active' : ''}" data-bank="all">🌐 ALL (128 CH)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === 'local' ? 'active' : ''}" data-bank="local">🎙️ LOCAL XLR (1-32)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === 'aes50a' ? 'active' : ''}" data-bank="aes50a">🔌 AES-A IN (1-32)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === 'aes50b' ? 'active' : ''}" data-bank="aes50b">🔌 AES-B IN (1-32)</button>
                                <button class="bank-filter-btn ${this.inputSourceBank === 'card' ? 'active' : ''}" data-bank="card">💻 CARD USB (1-32)</button>
                            ` : `
                                <button class="bank-filter-btn ${this.outputDestBank === 'all' ? 'active' : ''}" data-bank="all">🌐 ALL DESTINATIONS</button>
                                <button class="bank-filter-btn ${this.outputDestBank === 'local' ? 'active' : ''}" data-bank="local">🔊 LOCAL XLR OUT (1-16)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === 'aes50a' ? 'active' : ''}" data-bank="aes50a">🔌 AES-A OUT (1-16)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === 'aes50b' ? 'active' : ''}" data-bank="aes50b">🔌 AES-B OUT (1-16)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === 'card' ? 'active' : ''}" data-bank="card">💻 CARD USB OUT (1-32)</button>
                                <button class="bank-filter-btn ${this.outputDestBank === 'ultranet' ? 'active' : ''}" data-bank="ultranet">🎧 ULTRANET P16 (1-16)</button>
                            `}
                        </div>
                    </div>
                </div>

                <!-- Matrix Scrollable Canvas Grid -->
                <div class="matrix-scroll-area">
                    <div class="matrix-grid" style="${this.renderMatrixGridStyle(visibleColIndices)}">
                        <div class="top-corner-header">
                            <span>DESTINATION &#x25B6;</span>
                            <span style="margin-top: 4px;">SOURCE &#x25BC;</span>
                        </div>

                        <!-- Row 1: Dynamic Hardware Block Group Headers -->
                        ${this.renderBlockHeaders(visibleColIndices)}

                        <!-- Row 2: Column Headers -->
                        ${this.renderColumnHeaders(visibleColIndices)}

                        <!-- Data Rows -->
                        ${this.renderDataRows(visibleRowIndices, visibleColIndices)}
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    }

    renderMatrixGridStyle(colIndices) {
        let styleStr = 'grid-template-columns: 190px ';
        colIndices.forEach((col, idx) => {
            if (idx > 0 && idx % 8 === 0) {
                styleStr += '12px ';
            }
            styleStr += '30px ';
        });
        return styleStr;
    }

    renderBlockHeaders(colIndices) {
        let html = '';
        const isInputs = this.activeTab === 'inputs';

        for (let i = 0; i < colIndices.length; i += 8) {
            const chunk = colIndices.slice(i, i + 8);
            const startCol = chunk[0];
            const endCol = chunk[chunk.length - 1];

            const blockIndex = i / 8;
            const gridColStart = blockIndex * 9 + 2;
            const gridColSpan = chunk.length;

            let label = '';
            if (isInputs) {
                label = `CHANNELS ${startCol + 1}-${endCol + 1}`;
            } else {
                if (startCol < 16) {
                    label = `LOCAL XLR OUT (${startCol + 1}-${endCol + 1})`;
                } else if (startCol < 32) {
                    label = `AES-A OUT (${startCol - 15}-${endCol - 15})`;
                } else if (startCol < 48) {
                    label = `AES-B OUT (${startCol - 31}-${endCol - 31})`;
                } else if (startCol < 80) {
                    label = `CARD USB OUT (${startCol - 47}-${endCol - 47})`;
                } else {
                    label = `ULTRANET P16 (${startCol - 79}-${endCol - 79})`;
                }
            }

            if (blockIndex > 0) {
                const gapGridCol = gridColStart - 1;
                html += `<div class="gap-cell" style="grid-row: 1; grid-column: ${gapGridCol};"></div>`;
            }

            html += `
                <div class="block-header" style="grid-row: 1; grid-column: ${gridColStart} / span ${gridColSpan};">
                    ${label}
                </div>
            `;
        }
        return html;
    }

    getVisibleInputRows() {
        if (this.inputSourceBank === 'local') return Array.from({ length: 32 }, (_, i) => i);
        if (this.inputSourceBank === 'aes50a') return Array.from({ length: 32 }, (_, i) => i + 32);
        if (this.inputSourceBank === 'aes50b') return Array.from({ length: 32 }, (_, i) => i + 64);
        if (this.inputSourceBank === 'card') return Array.from({ length: 32 }, (_, i) => i + 96);
        return Array.from({ length: 128 }, (_, i) => i); // 'all'
    }

    getVisibleInputCols() {
        return Array.from({ length: 32 }, (_, i) => i); // Ch 1-32
    }

    getVisibleOutputRows() {
        return Array.from({ length: 38 }, (_, i) => i); // Busses, Mains, Matrix, Direct Outs
    }

    getVisibleOutputCols() {
        if (this.outputDestBank === 'local') return Array.from({ length: 16 }, (_, i) => i);
        if (this.outputDestBank === 'aes50a') return Array.from({ length: 16 }, (_, i) => i + 16);
        if (this.outputDestBank === 'aes50b') return Array.from({ length: 16 }, (_, i) => i + 32);
        if (this.outputDestBank === 'card') return Array.from({ length: 32 }, (_, i) => i + 48);
        if (this.outputDestBank === 'ultranet') return Array.from({ length: 16 }, (_, i) => i + 80);

        return Array.from({ length: 96 }, (_, i) => i); // 'all'
    }

    renderColumnHeaders(colIndices) {
        let html = '';
        let trackIndex = 2; // Track 1 is row label

        colIndices.forEach((col, idx) => {
            if (idx > 0 && idx % 8 === 0) {
                html += `<div class="gap-cell" style="grid-column: ${trackIndex};"></div>`;
                trackIndex++;
            }

            const label = this.getColumnShortLabel(col);
            const isHighlight = this.hoverCol === col;
            html += `
                <div class="col-header ${isHighlight ? 'highlight' : ''}" style="grid-column: ${trackIndex};" data-col="${col}">
                    ${label}
                </div>
            `;
            trackIndex++;
        });
        return html;
    }

    renderDataRows(rowIndices, colIndices) {
        let html = '';
        const isInputs = this.activeTab === 'inputs';
        const targetMatrix = isInputs ? this.inputMatrixState : this.outputMatrixState;

        rowIndices.forEach((row, renderRowIdx) => {
            const gridRowIndex = renderRowIdx + 3; // Row 1 block headers, Row 2 col headers
            const rowLabel = this.getRowLabel(row);
            const isRowHighlight = this.hoverRow === row;
            const isS32A = isInputs && row >= 32 && row < 64;
            const isS32B = isInputs && row >= 64 && row < 96;

            let tagClass = '';
            if (isS32A) tagClass = 's32a-tag';
            if (isS32B) tagClass = 's32b-tag';

            // Row Label
            html += `
                <div class="row-header ${isRowHighlight ? 'highlight' : ''} ${tagClass}" style="grid-row: ${gridRowIndex}; grid-column: 1;">
                    ${rowLabel}
                </div>
            `;

            let trackIndex = 2;
            colIndices.forEach((col, renderColIdx) => {
                if (renderColIdx > 0 && renderColIdx % 8 === 0) {
                    html += `<div class="gap-cell" style="grid-row: ${gridRowIndex}; grid-column: ${trackIndex};"></div>`;
                    trackIndex++;
                }

                const isConnected = targetMatrix[row] ? targetMatrix[row][col] : false;
                const isCrossRow = this.hoverRow === row;
                const isCrossCol = this.hoverCol === col;
                let crossClass = '';
                if (isCrossRow) crossClass = 'crosshair-row';
                if (isCrossCol) crossClass = 'crosshair-col';

                let connClass = '';
                if (isConnected) {
                    connClass = 'connected';
                    if (isS32A) connClass += ' s32a-connected';
                    if (isS32B) connClass += ' s32b-connected';
                }

                html += `
                    <div class="matrix-cell ${connClass} ${crossClass}"
                         style="grid-row: ${gridRowIndex}; grid-column: ${trackIndex};"
                         data-row="${row}" data-col="${col}"
                         title="Patch ${rowLabel} -> ${this.getColumnFullLabel(col)}">
                        <div class="matrix-dot"></div>
                    </div>
                `;
                trackIndex++;
            });
        });

        return html;
    }

    getColumnShortLabel(index) {
        if (this.activeTab === 'inputs') return `${index + 1}`;

        // Output Destinations Short Labels
        if (index < 16) return `Loc ${index + 1}`;
        if (index < 32) return `A-${index - 15}`;
        if (index < 48) return `B-${index - 31}`;
        if (index < 80) return `Card ${index - 47}`;
        return `P16-${index - 79}`;
    }

    getColumnFullLabel(index) {
        if (this.activeTab === 'inputs') return `Channel ${index + 1}`;

        // Output Destinations Full Labels
        if (index < 16) return `Local XLR Out ${index + 1}`;
        if (index < 32) return `S32 #1 AES50-A Out ${index - 15}`;
        if (index < 48) return `S32 #2 AES50-B Out ${index - 31}`;
        if (index < 80) return `Card USB Multitrack Out ${index - 47}`;
        return `Ultranet P16 Out ${index - 79}`;
    }

    getRowLabel(index) {
        if (this.activeTab === 'inputs') {
            if (index < 32) return `Local XLR In ${index + 1}`;
            if (index < 64) return `AES-A IN ${index - 31}`;
            if (index < 96) return `AES-B IN ${index - 63}`;
            return `Card USB In ${index - 95}`;
        }
        // Output Sources
        if (index < 16) return `MixBus ${index + 1}`;
        if (index === 16) return `Main L`;
        if (index === 17) return `Main R`;
        if (index === 18) return `Mono / Center`;
        if (index === 19) return `Monitor L/R`;
        if (index < 26) return `Matrix ${index - 19}`;
        return `Direct Out Ch ${index - 25}`;
    }

    bindEvents() {
        // Main Tab buttons
        this.container.querySelectorAll('.main-tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.activeTab = e.target.dataset.tab;
                this.render();
            });
        });

        // Bank Filter buttons
        this.container.querySelectorAll('.bank-filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (this.activeTab === 'inputs') {
                    this.inputSourceBank = e.target.dataset.bank;
                } else {
                    this.outputDestBank = e.target.dataset.bank;
                }
                this.render();
            });
        });

        // 1:1 Local Direct Patch
        const btn1to1Local = this.container.querySelector('#btn-patch-1to1-local');
        if (btn1to1Local) {
            btn1to1Local.addEventListener('click', () => {
                for (let r = 0; r < 128; r++) {
                    for (let c = 0; c < 32; c++) {
                        this.inputMatrixState[r][c] = (r < 32 && r === c);
                    }
                }
                this.syncStateAndRender();
            });
        }

        // 1:1 S32 #1 AES50-A Direct Patch
        const btn1to1S32A = this.container.querySelector('#btn-patch-1to1-s32a');
        if (btn1to1S32A) {
            btn1to1S32A.addEventListener('click', () => {
                for (let r = 0; r < 128; r++) {
                    for (let c = 0; c < 32; c++) {
                        this.inputMatrixState[r][c] = (r >= 32 && r < 64 && (r - 32) === c);
                    }
                }
                this.syncStateAndRender();
            });
        }

        // 1:1 S32 #2 AES50-B Direct Patch
        const btn1to1S32B = this.container.querySelector('#btn-patch-1to1-s32b');
        if (btn1to1S32B) {
            btn1to1S32B.addEventListener('click', () => {
                for (let r = 0; r < 128; r++) {
                    for (let c = 0; c < 32; c++) {
                        this.inputMatrixState[r][c] = (r >= 64 && r < 96 && (r - 64) === c);
                    }
                }
                this.syncStateAndRender();
            });
        }

        // 1:1 Bus Direct Output Patch (Out 1-14 -> Bus 1-14, Out 15 -> Main L, Out 16 -> Main R)
        const btn1to1Out = this.container.querySelector('#btn-patch-1to1-out');
        if (btn1to1Out) {
            btn1to1Out.addEventListener('click', () => {
                for (let r = 0; r < 38; r++) {
                    for (let c = 0; c < 96; c++) {
                        this.outputMatrixState[r][c] = false;
                    }
                }
                for (let c = 0; c < 96; c++) {
                    const localIdx = c % 16;
                    if (localIdx < 14) {
                        this.outputMatrixState[localIdx][c] = true;
                    } else if (localIdx === 14) {
                        this.outputMatrixState[16][c] = true; // Main L -> Out 15
                    } else if (localIdx === 15) {
                        this.outputMatrixState[17][c] = true; // Main R -> Out 16
                    }
                }
                this.syncStateAndRender();
            });
        }

        // Clear All button
        const btnClear = this.container.querySelector('#btn-patch-clear');
        if (btnClear) {
            btnClear.addEventListener('click', () => {
                if (this.activeTab === 'inputs') {
                    for (let r = 0; r < 128; r++) {
                        for (let c = 0; c < 32; c++) {
                            this.inputMatrixState[r][c] = false;
                        }
                    }
                } else {
                    for (let r = 0; r < 38; r++) {
                        for (let c = 0; c < 96; c++) {
                            this.outputMatrixState[r][c] = false;
                        }
                    }
                }
                this.syncStateAndRender();
            });
        }

        // Matrix cell clicks
        this.container.querySelectorAll('.matrix-cell').forEach(cell => {
            cell.addEventListener('click', (e) => {
                const r = parseInt(e.currentTarget.dataset.row, 10);
                const c = parseInt(e.currentTarget.dataset.col, 10);

                const isInputs = this.activeTab === 'inputs';
                const targetMatrix = isInputs ? this.inputMatrixState : this.outputMatrixState;
                const totalRows = isInputs ? 128 : 38;

                const willConnect = !targetMatrix[r][c];

                if (willConnect) {
                    for (let rowIdx = 0; rowIdx < totalRows; rowIdx++) {
                        targetMatrix[rowIdx][c] = false;
                    }
                    targetMatrix[r][c] = true;
                } else {
                    targetMatrix[r][c] = false;
                }
                this.syncStateAndRender();
            });
        });

        const scrollArea = this.container.querySelector('.matrix-scroll-area') || this.container;
        scrollArea.addEventListener('mouseover', (e) => {
            const cell = e.target.closest('.matrix-cell');
            if (cell) {
                this.hoverRow = parseInt(cell.dataset.row, 10);
                this.hoverCol = parseInt(cell.dataset.col, 10);
                this.updateCrosshairs();
            }
        });

        scrollArea.addEventListener('mouseout', (e) => {
            const cell = e.target.closest('.matrix-cell');
            if (cell) {
                this.hoverRow = -1;
                this.hoverCol = -1;
                this.updateCrosshairs();
            }
        });
    }

    syncStateAndRender() {
        if (mixerState.state && mixerState.state.routing) {
            mixerState.state.routing.matrix = this.inputMatrixState;
            mixerState.state.routing.outputMatrix = this.outputMatrixState;
            mixerState.notify();
        }
        this.render();
    }

    updateCrosshairs() {
        if (!this.container) return;
        this.container.querySelectorAll('.matrix-cell').forEach(cell => {
            const r = parseInt(cell.dataset.row, 10);
            const c = parseInt(cell.dataset.col, 10);
            if (r === this.hoverRow || c === this.hoverCol) {
                cell.classList.add(r === this.hoverRow ? 'crosshair-row' : 'crosshair-col');
            } else {
                cell.classList.remove('crosshair-row', 'crosshair-col');
            }
        });
    }

    update() {
        // External sync
    }
}
