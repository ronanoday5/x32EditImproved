export class RecorderViewComponent {
    constructor(containerEl) {
        this.container = containerEl || null;
        this.state = 'stopped'; // 'stopped', 'playing', 'recording', 'ff', 'rw'
        this.time = 0;
        this.leftLevel = 0;
        this.rightLevel = 0;
        this.timer = null;
        this.meterTimer = null;
        
        // Bind methods
        this.handleStop = this.handleStop.bind(this);
        this.handlePlay = this.handlePlay.bind(this);
        this.handleRecord = this.handleRecord.bind(this);
        this.handleFF = this.handleFF.bind(this);
        this.handleRW = this.handleRW.bind(this);
    }

    mount(containerEl) {
        if (containerEl) this.container = containerEl;
        this.render();
        this.attachEvents();
        // Set initial state
        this.setState('stopped');
    }

    unmount() {
        this.stopTimers();
        this.detachEvents();
        if (this.container) {
            this.container.innerHTML = '';
        }
    }

    formatTime(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    startTimers() {
        this.stopTimers();
        
        // Timecode timer
        this.timer = setInterval(() => {
            if (this.state === 'playing' || this.state === 'recording') {
                this.time += 1;
            } else if (this.state === 'ff') {
                this.time += 5;
            } else if (this.state === 'rw') {
                this.time = Math.max(0, this.time - 5);
                if (this.time === 0) this.setState('stopped');
            }
            this.updateTimeDisplay();
        }, 1000);

        // Meter animation timer
        this.meterTimer = setInterval(() => {
            if (this.state === 'playing' || this.state === 'recording') {
                // Generate realistic looking audio meter bounce
                const targetL = Math.random() * 100;
                const targetR = Math.random() * 100;
                
                // Smooth rise, fast fall
                this.leftLevel = this.leftLevel < targetL 
                    ? this.leftLevel + (targetL - this.leftLevel) * 0.5 
                    : this.leftLevel - 5;
                    
                this.rightLevel = this.rightLevel < targetR 
                    ? this.rightLevel + (targetR - this.rightLevel) * 0.5 
                    : this.rightLevel - 5;
                    
                this.leftLevel = Math.max(0, Math.min(100, this.leftLevel));
                this.rightLevel = Math.max(0, Math.min(100, this.rightLevel));
            } else {
                // Decay to 0
                this.leftLevel = Math.max(0, this.leftLevel - 8);
                this.rightLevel = Math.max(0, this.rightLevel - 8);
            }
            this.updateMeters();
        }, 50);
    }

    stopTimers() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        if (this.meterTimer) {
            clearInterval(this.meterTimer);
            this.meterTimer = null;
        }
    }

    setState(newState) {
        if (this.state === newState) return;
        this.state = newState;
        
        if (newState === 'stopped') {
            this.leftLevel = 0;
            this.rightLevel = 0;
            this.updateMeters();
            this.stopTimers();
        } else {
            this.startTimers();
        }
        
        this.updateButtons();
    }

    updateTimeDisplay() {
        if (!this.container) return;
        const display = this.container.querySelector('.recorder-lcd-text');
        if (display) {
            display.textContent = this.formatTime(this.time);
        }
    }

    updateMeters() {
        if (!this.container) return;
        const leftBar = this.container.querySelector('.meter-bar-l');
        const rightBar = this.container.querySelector('.meter-bar-r');
        if (leftBar && rightBar) {
            leftBar.style.width = `${this.leftLevel}%`;
            rightBar.style.width = `${this.rightLevel}%`;
        }
    }

    updateButtons() {
        if (!this.container) return;
        const btns = this.container.querySelectorAll('.transport-btn');
        btns.forEach(btn => btn.classList.remove('active'));
        
        if (this.state === 'recording') {
            this.container.querySelector('.btn-rec')?.classList.add('active');
        } else if (this.state === 'playing') {
            this.container.querySelector('.btn-play')?.classList.add('active');
        } else if (this.state === 'ff') {
            this.container.querySelector('.btn-ff')?.classList.add('active');
        } else if (this.state === 'rw') {
            this.container.querySelector('.btn-rw')?.classList.add('active');
        } else if (this.state === 'stopped') {
            this.container.querySelector('.btn-stop')?.classList.add('active');
        }
    }

    handleStop() { this.setState('stopped'); }
    handlePlay() { 
        if (this.state === 'recording') return; // Don't allow play while recording unless stopped first
        this.setState('playing'); 
    }
    handleRecord() { 
        if (this.state === 'playing') this.setState('stopped'); // Stop playback before record
        this.setState('recording'); 
    }
    handleFF() { this.setState('ff'); }
    handleRW() { this.setState('rw'); }

    attachEvents() {
        this.container.querySelector('.btn-stop')?.addEventListener('click', this.handleStop);
        this.container.querySelector('.btn-play')?.addEventListener('click', this.handlePlay);
        this.container.querySelector('.btn-rec')?.addEventListener('click', this.handleRecord);
        this.container.querySelector('.btn-ff')?.addEventListener('click', this.handleFF);
        this.container.querySelector('.btn-rw')?.addEventListener('click', this.handleRW);
    }

    detachEvents() {
        this.container.querySelector('.btn-stop')?.removeEventListener('click', this.handleStop);
        this.container.querySelector('.btn-play')?.removeEventListener('click', this.handlePlay);
        this.container.querySelector('.btn-rec')?.removeEventListener('click', this.handleRecord);
        this.container.querySelector('.btn-ff')?.removeEventListener('click', this.handleFF);
        this.container.querySelector('.btn-rw')?.removeEventListener('click', this.handleRW);
    }

    render() {
        this.container.innerHTML = `
            <style>
                .recorder-container {
                    padding: 20px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100%;
                    background: #0a0b10;
                }
                
                .recorder-module {
                    background: linear-gradient(180deg, #2a2d35 0%, #1a1c23 100%);
                    border: 1px solid #111;
                    border-radius: 8px;
                    padding: 24px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.8), inset 0 2px 2px rgba(255,255,255,0.05);
                    display: flex;
                    flex-direction: column;
                    gap: 30px;
                    font-family: 'Inter', system-ui, sans-serif;
                    color: #e0e0e0;
                    width: 100%;
                    max-width: 600px;
                    position: relative;
                }
                
                .recorder-screws {
                    position: absolute;
                    width: 14px;
                    height: 14px;
                    background: radial-gradient(circle, #555 0%, #111 100%);
                    border-radius: 50%;
                    border: 1px solid #000;
                    box-shadow: inset 0 1px 2px rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.5);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .recorder-screws::after {
                    content: '';
                    width: 8px;
                    height: 2px;
                    background: #111;
                    transform: rotate(45deg);
                }
                .screw-tl { top: 12px; left: 12px; }
                .screw-tr { top: 12px; right: 12px; }
                .screw-bl { bottom: 12px; left: 12px; }
                .screw-br { bottom: 12px; right: 12px; }

                .recorder-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 2px solid #111;
                    padding-bottom: 15px;
                    margin-bottom: -10px;
                }
                .recorder-title {
                    font-size: 16px;
                    font-weight: 800;
                    letter-spacing: 3px;
                    color: #999;
                    text-transform: uppercase;
                    text-shadow: 0 1px 1px #000;
                }
                .usb-port-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .usb-label {
                    font-size: 10px;
                    color: #666;
                    font-weight: bold;
                    letter-spacing: 1px;
                }
                .usb-port {
                    width: 45px;
                    height: 16px;
                    background: #050505;
                    border: 2px solid #333;
                    border-radius: 2px;
                    position: relative;
                    box-shadow: inset 0 2px 6px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.1);
                }
                .usb-port::after {
                    content: '';
                    position: absolute;
                    top: 5px;
                    left: 6px;
                    right: 6px;
                    height: 2px;
                    background: #888;
                }

                .recorder-display-section {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }
                
                .recorder-lcd-container {
                    background: #050505;
                    border: 3px solid #111;
                    border-radius: 8px;
                    padding: 20px;
                    box-shadow: inset 0 0 20px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.05);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    position: relative;
                }
                
                .recorder-lcd-bg {
                    font-family: 'Courier New', monospace;
                    font-size: 72px;
                    font-weight: bold;
                    color: #1a0505;
                    position: absolute;
                    user-select: none;
                    letter-spacing: 6px;
                }
                
                .recorder-lcd-text {
                    font-family: 'Courier New', monospace;
                    font-size: 72px;
                    font-weight: bold;
                    color: #ff3333;
                    text-shadow: 0 0 15px rgba(255, 51, 51, 0.8), 0 0 5px rgba(255, 51, 51, 0.5);
                    letter-spacing: 6px;
                    position: relative;
                    z-index: 1;
                }

                .recorder-meters {
                    background: #0d0f14;
                    border: 2px solid #111;
                    border-radius: 6px;
                    padding: 15px;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    box-shadow: inset 0 2px 8px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.05);
                }
                
                .meter-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                
                .meter-label {
                    font-size: 12px;
                    font-weight: 800;
                    color: #777;
                    width: 15px;
                    text-shadow: 0 1px 1px #000;
                }
                
                .meter-track {
                    flex: 1;
                    height: 14px;
                    position: relative;
                    background: #111;
                    border-radius: 2px;
                }
                
                .meter-bg {
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: linear-gradient(90deg, #0a330a 0%, #0a330a 70%, #4d3d00 70%, #4d3d00 90%, #4d0f0f 90%, #4d0f0f 100%);
                    border-radius: 2px;
                }
                
                .meter-bar {
                    position: absolute;
                    top: 0; left: 0; bottom: 0;
                    width: 0%;
                    background: linear-gradient(90deg, #33cc33 0%, #33cc33 70%, #ffcc00 70%, #ffcc00 90%, #ff3333 90%, #ff3333 100%);
                    transition: width 0.05s ease-out;
                    border-radius: 2px;
                }
                
                .meter-segments {
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: repeating-linear-gradient(90deg, transparent, transparent 4px, #111 4px, #111 6px);
                    z-index: 2;
                }
                
                .meter-scale {
                    display: flex;
                    justify-content: space-between;
                    padding-left: 27px;
                    font-size: 10px;
                    font-weight: bold;
                    color: #555;
                    margin-top: -2px;
                }

                .recorder-transport {
                    display: flex;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 20px;
                    background: #1d2025;
                    border-radius: 8px;
                    border: 1px solid #15171a;
                    box-shadow: inset 0 2px 4px rgba(255,255,255,0.02), 0 5px 15px rgba(0,0,0,0.3);
                }
                
                .transport-btn {
                    flex: 1;
                    height: 55px;
                    border: none;
                    border-radius: 4px;
                    background: linear-gradient(180deg, #3a3f48 0%, #25282e 100%);
                    color: #888;
                    font-size: 20px;
                    cursor: pointer;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.1);
                    border: 1px solid #111;
                    position: relative;
                    transition: all 0.1s;
                }
                
                .transport-btn:active {
                    transform: translateY(2px);
                    box-shadow: 0 1px 2px rgba(0,0,0,0.5), inset 0 2px 4px rgba(0,0,0,0.5);
                }
                
                .transport-btn .led {
                    position: absolute;
                    top: -10px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 24px;
                    height: 6px;
                    border-radius: 3px;
                    background: #111;
                    border: 1px solid #000;
                    box-shadow: inset 0 1px 2px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.1);
                }
                
                .transport-btn.btn-rec.active .led {
                    background: #ff3333;
                    box-shadow: 0 0 12px #ff3333, inset 0 1px 2px rgba(255,255,255,0.8);
                    border-color: #aa1111;
                }
                
                .transport-btn.btn-play.active .led {
                    background: #33cc33;
                    box-shadow: 0 0 12px #33cc33, inset 0 1px 2px rgba(255,255,255,0.8);
                    border-color: #118811;
                }
                
                .transport-btn.active {
                    background: linear-gradient(180deg, #2a2d35 0%, #1a1c23 100%);
                    box-shadow: 0 1px 2px rgba(0,0,0,0.5), inset 0 2px 4px rgba(0,0,0,0.5);
                    transform: translateY(2px);
                    color: #fff;
                }
                
                .transport-btn.btn-rec.active { color: #ff3333; }
                .transport-btn.btn-play.active { color: #33cc33; }
                
                .btn-icon {
                    font-size: 24px;
                    line-height: 1;
                }
                .btn-rec .btn-icon { font-size: 20px; }
            </style>
            
            <div class="recorder-container">
                <div class="recorder-module">
                    <div class="recorder-screws screw-tl"></div>
                    <div class="recorder-screws screw-tr"></div>
                    <div class="recorder-screws screw-bl"></div>
                    <div class="recorder-screws screw-br"></div>
                    
                    <div class="recorder-header">
                        <div class="recorder-title">USB 2-Track Recorder</div>
                        <div class="usb-port-wrapper">
                            <span class="usb-label">USB</span>
                            <div class="usb-port" title="USB Drive Port"></div>
                        </div>
                    </div>

                    <div class="recorder-display-section">
                        <div class="recorder-lcd-container">
                            <div class="recorder-lcd-bg">88:88:88</div>
                            <div class="recorder-lcd-text">${this.formatTime(this.time)}</div>
                        </div>
                        
                        <div class="recorder-meters">
                            <div class="meter-row">
                                <div class="meter-label">L</div>
                                <div class="meter-track">
                                    <div class="meter-bg"></div>
                                    <div class="meter-bar meter-bar-l" style="width: 0%"></div>
                                    <div class="meter-segments"></div>
                                </div>
                            </div>
                            <div class="meter-row">
                                <div class="meter-label">R</div>
                                <div class="meter-track">
                                    <div class="meter-bg"></div>
                                    <div class="meter-bar meter-bar-r" style="width: 0%"></div>
                                    <div class="meter-segments"></div>
                                </div>
                            </div>
                            <div class="meter-scale">
                                <span>-48</span>
                                <span>-36</span>
                                <span>-24</span>
                                <span>-12</span>
                                <span>-6</span>
                                <span>0</span>
                            </div>
                        </div>
                    </div>

                    <div class="recorder-transport">
                        <button class="transport-btn btn-rw" title="Rewind">
                            <div class="btn-icon">&#9664;&#9664;</div>
                        </button>
                        <button class="transport-btn btn-stop active" title="Stop">
                            <div class="btn-icon">&#9632;</div>
                        </button>
                        <button class="transport-btn btn-play" title="Play">
                            <div class="led"></div>
                            <div class="btn-icon">&#9654;</div>
                        </button>
                        <button class="transport-btn btn-rec" title="Record">
                            <div class="led"></div>
                            <div class="btn-icon">&#9679;</div>
                        </button>
                        <button class="transport-btn btn-ff" title="Fast Forward">
                            <div class="btn-icon">&#9654;&#9654;</div>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
}
