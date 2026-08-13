import { mixerState } from './mixerState.js';

const COLORS = ['OFF', 'RD', 'GN', 'YE', 'BL', 'MG', 'CY', 'WH', 'OFFi', 'RDi', 'GNi', 'YEi', 'BLi', 'MGi', 'CYi', 'WHi'];

function toSCNRouting(routingStr) {
    if (!routingStr) return '';
    return routingStr
        .replace(/LOCAL/g, 'AN')
        .replace(/AES-A/g, 'A')
        .replace(/AES-B/g, 'B');
}

function fromSCNRouting(routingStr) {
    if (!routingStr) return '';
    if (routingStr.startsWith('AN')) return routingStr.replace('AN', 'LOCAL');
    if (routingStr.startsWith('A') && !routingStr.startsWith('AUX') && !routingStr.startsWith('AES')) return routingStr.replace('A', 'AES-A');
    if (routingStr.startsWith('B') && !routingStr.startsWith('BUS')) return routingStr.replace('B', 'AES-B');
    return routingStr;
}

function linToDbStr(val) {
    if (val <= 0) return '-oo';
    if (val < 0.25) {
        const db = -60 + (val / 0.25) * 30;
        let s = db.toFixed(1);
        return s === '-0.0' ? '0.0' : s;
    } else if (val < 0.5) {
        const db = -30 + ((val - 0.25) / 0.25) * 15;
        let s = db.toFixed(1);
        return s === '-0.0' ? '0.0' : (db > 0 ? '+' + s : s);
    } else if (val < 0.75) {
        const db = -15 + ((val - 0.5) / 0.25) * 15;
        let s = db.toFixed(1);
        return s === '-0.0' ? '0.0' : (db > 0 ? '+' + s : s);
    } else {
        const db = ((val - 0.75) / 0.25) * 10;
        let s = db.toFixed(1);
        return s === '0.0' ? '0.0' : (db > 0 ? '+' + s : s);
    }
}

function dbStrToLin(str) {
    if (str === '-oo') return 0.0;
    const db = parseFloat(str);
    if (isNaN(db) || db <= -60) return 0.0;
    if (db < -30) return (db + 60) / 30 * 0.25;
    if (db < -15) return 0.25 + (db + 30) / 15 * 0.25;
    if (db < 0) return 0.5 + (db + 15) / 15 * 0.25;
    return 0.75 + (db) / 10 * 0.25;
}

function formatFreq(f) {
    if (f >= 1000) {
        return (f / 1000).toFixed(2).replace('.', 'k');
    }
    return f.toFixed(1);
}

function parseFreq(str) {
    if (str.includes('k')) {
        return parseFloat(str.replace('k', '.')) * 1000;
    }
    return parseFloat(str);
}

class SceneManager {
    constructor() {
        this.storageKey = 'x32_scenes';
    }

    getScenes() {
        try {
            const scenes = localStorage.getItem(this.storageKey);
            return scenes ? JSON.parse(scenes) : Array(100).fill(null);
        } catch (e) {
            return Array(100).fill(null);
        }
    }

    saveScenes(scenes) {
        localStorage.setItem(this.storageKey, JSON.stringify(scenes));
    }

    saveScene(idx, name) {
        const scenes = this.getScenes();
        if (idx >= 0 && idx < 100) {
            scenes[idx] = {
                name: name || `Scene ${String(idx).padStart(2, '0')}`,
                state: JSON.parse(JSON.stringify(mixerState.getState()))
            };
            this.saveScenes(scenes);
        }
    }

    loadScene(idx) {
        const scenes = this.getScenes();
        const scene = scenes[idx];
        if (scene && scene.state) {
            mixerState.updateState(scene.state);
        }
    }

    getSceneList() {
        return this.getScenes().map((s, i) => ({
            index: i,
            id: String(i).padStart(2, '0'),
            name: s ? s.name : ''
        }));
    }

    /**
     * Export native Behringer X32 .scn file format
     */
    exportToSCN(idx, options = {}) {
        const download = options.download !== false;
        const state = mixerState.getState();
        const scene = this.getScenes()[idx] || { name: `Scene_${String(idx).padStart(2, '0')}` };

        let scnText = `#2.7# "${scene.name}" "" %000000000 1\n`;
        scnText += `/config/chlink OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF OFF\n`;
        scnText += `/config/auxlink OFF OFF OFF OFF\n`;
        scnText += `/config/fxlink OFF OFF OFF OFF\n`;
        scnText += `/config/buslink OFF OFF OFF OFF OFF OFF OFF OFF\n`;
        scnText += `/config/mtxlink OFF OFF OFF\n`;
        scnText += `/config/mute OFF OFF OFF OFF OFF OFF\n`;
        scnText += `/config/linkcfg ON ON ON ON\n`;
        scnText += `/config/mono LR+M ON\n`;
        scnText += `/config/solo   0.0 AUX78 0.0 PFL PFL PFL ON OFF ON -22 OFF OFF OFF   0.3 OFF OFF OFF\n`;
        scnText += `/config/talk ON EXT\n`;
        scnText += `/config/talk/A -12.0 OFF OFF %000000000000000001\n`;
        scnText += `/config/talk/B -12.0 ON OFF %000000000010000000\n`;
        scnText += `/config/osc -40.0 100.2 1k00 F1 PINK 17\n`;

        const r = state.routing || {};
        const inB = r.inputs || { block1: 'LOCAL1-8', block2: 'LOCAL9-16', block3: 'LOCAL17-24', block4: 'LOCAL25-32' };
        scnText += `/config/routing/IN ${toSCNRouting(inB.block1)} ${toSCNRouting(inB.block2)} ${toSCNRouting(inB.block3)} ${toSCNRouting(inB.block4)} AUX1-4\n`;
        scnText += `/config/routing/AES50A ${(r.aes50a || ['OUT1-8', 'OUT9-16', 'OUT1-8', 'OUT9-16', 'P161-8', 'P169-16']).map(toSCNRouting).join(' ')}\n`;
        scnText += `/config/routing/AES50B ${(r.aes50b || ['OUT1-8', 'OUT9-16', 'OUT9-16', 'OUT9-16', 'P161-8', 'P169-16']).map(toSCNRouting).join(' ')}\n`;
        scnText += `/config/routing/CARD ${(r.card || ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32']).map(toSCNRouting).join(' ')}\n`;
        scnText += `/config/routing/OUT ${(r.out || ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16']).map(toSCNRouting).join(' ')}\n`;
        scnText += `/config/routing/PLAY AN1-8 AN1-8 AN1-8 AN1-8 AUX1-4\n`;
        scnText += `/config/routing REC\n`;
        scnText += `/config/userctrl/A MG\n`;
        scnText += `/config/userctrl/A/enc "X000" "X100" "X201" "X300"\n`;
        scnText += `/config/userctrl/A/btn "O40" "X100" "X201" "X300" "P0051" "P0052" "P0053" "P0054"\n`;
        scnText += `/config/userctrl/B GN\n`;
        scnText += `/config/userctrl/B/enc "DG" "DJ" "DK" "DL"\n`;
        scnText += `/config/userctrl/B/btn "P0010" "P0011" "P0012" "P0013" "P0000" "P0000" "P0000" "P0000"\n`;
        scnText += `/config/userctrl/C BL\n`;
        scnText += `/config/userctrl/C/enc "" "-" "-" "-"\n`;
        scnText += `/config/userctrl/C/btn "-" "-" "-" "-" "S200" "S201" "S202" "-"\n`;
        scnText += `/config/tape 0.0 0.0 ON\n`;
        scnText += `/config/amixenable OFF OFF\n`;

        state.channels.forEach((ch, i) => {
            const chNum = String(i + 1).padStart(2, '0');
            const colIdx = ch.color !== undefined ? ch.color : 0;
            scnText += `/ch/${chNum}/config "${ch.name || ''}" ${ch.icon || 1} ${COLORS[colIdx] || 'OFF'} ${i+1}\n`;
            scnText += `/ch/${chNum}/delay OFF   0.3\n`;
            scnText += `/ch/${chNum}/preamp +0.0 OFF OFF 24  79\n`;
            scnText += `/ch/${chNum}/gate ON EXP4 -46.5 27.0 20  100  576 0\n`;
            scnText += `/ch/${chNum}/gate/filter OFF 3.0 1k39\n`;
            scnText += `/ch/${chNum}/dyn ON COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF\n`;
            scnText += `/ch/${chNum}/dyn/filter ON 3.0 1k17\n`;
            scnText += `/ch/${chNum}/insert OFF POST OFF\n`;
            scnText += `/ch/${chNum}/eq ON\n`;
            
            if (ch.eq && ch.eq.bands) {
                ch.eq.bands.forEach((band, bIdx) => {
                    if (bIdx < 4) {
                        const bandGain = band.gain || 0;
                        scnText += `/ch/${chNum}/eq/${bIdx+1} PEQ ${formatFreq(band.freq || 100)} ${bandGain > 0 ? '+'+bandGain.toFixed(2) : bandGain.toFixed(2)} ${(band.q || 2.0).toFixed(1)}\n`;
                    }
                });
            } else {
                for (let j = 1; j <= 4; j++) scnText += `/ch/${chNum}/eq/${j} PEQ 100.0 +0.00 2.0\n`;
            }
            
            const dbVal = linToDbStr(ch.fader || 0.0);
            scnText += `/ch/${chNum}/mix ${ch.mute ? 'OFF' : 'ON'}  ${dbVal} ON +0 OFF   -oo\n`;
            
            if (ch.sends) {
                ch.sends.forEach((sendVal, sIdx) => {
                    const sDb = linToDbStr(sendVal);
                    scnText += `/ch/${chNum}/mix/${String(sIdx+1).padStart(2, '0')} ON   ${sDb} +0 POST\n`;
                });
            } else {
                for (let j = 1; j <= 16; j++) scnText += `/ch/${chNum}/mix/${String(j).padStart(2, '0')} ON   -oo +0 POST\n`;
            }
            
            let maskStr = ('00000000' + (ch.dcaMask || 0).toString(2)).slice(-8);
            scnText += `/ch/${chNum}/grp %${maskStr} %000000\n`;
            scnText += `/ch/${chNum}/automix OFF -12.0\n`;
        });

        for (let i = 1; i <= 8; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/auxin/${n}/config "" 1 OFF ${i}\n`;
            scnText += `/auxin/${n}/preamp +0.0 OFF OFF 24  79\n`;
            scnText += `/auxin/${n}/eq OFF\n`;
            for (let j = 1; j <= 4; j++) scnText += `/auxin/${n}/eq/${j} PEQ 100.0 +0.00 2.0\n`;
            scnText += `/auxin/${n}/mix ON   -oo ON +0 OFF   -oo\n`;
            for (let j = 1; j <= 16; j++) scnText += `/auxin/${n}/mix/${String(j).padStart(2, '0')} ON   -oo +0 POST\n`;
            scnText += `/auxin/${n}/grp %00000000 %000000\n`;
        }

        for (let i = 1; i <= 8; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/fxrtn/${n}/config "" 1 OFF ${i}\n`;
            scnText += `/fxrtn/${n}/eq OFF\n`;
            for (let j = 1; j <= 4; j++) scnText += `/fxrtn/${n}/eq/${j} PEQ 100.0 +0.00 2.0\n`;
            scnText += `/fxrtn/${n}/mix ON   -oo ON +0 OFF   -oo\n`;
            for (let j = 1; j <= 16; j++) scnText += `/fxrtn/${n}/mix/${String(j).padStart(2, '0')} ON   -oo +0 POST\n`;
            scnText += `/fxrtn/${n}/grp %00000000 %000000\n`;
        }

        for (let i = 1; i <= 16; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/bus/${n}/config "" 1 OFF ${i}\n`;
            scnText += `/bus/${n}/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF\n`;
            scnText += `/bus/${n}/dyn/filter OFF 3.0 1k17\n`;
            scnText += `/bus/${n}/insert OFF POST OFF\n`;
            scnText += `/bus/${n}/eq OFF\n`;
            for (let j = 1; j <= 6; j++) scnText += `/bus/${n}/eq/${j} PEQ 100.0 +0.00 2.0\n`;
            scnText += `/bus/${n}/mix ON   -oo ON +0 OFF   -oo\n`;
            for (let j = 1; j <= 6; j++) scnText += `/bus/${n}/mix/${String(j).padStart(2, '0')} ON   -oo +0 POST\n`;
            scnText += `/bus/${n}/grp %00000000 %000000\n`;
        }

        for (let i = 1; i <= 6; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/mtx/${n}/config "" 1 OFF ${i}\n`;
            scnText += `/mtx/${n}/preamp +0.0 OFF OFF 24  79\n`;
            scnText += `/mtx/${n}/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF\n`;
            scnText += `/mtx/${n}/dyn/filter OFF 3.0 1k17\n`;
            scnText += `/mtx/${n}/insert OFF POST OFF\n`;
            scnText += `/mtx/${n}/eq OFF\n`;
            for (let j = 1; j <= 6; j++) scnText += `/mtx/${n}/eq/${j} PEQ 100.0 +0.00 2.0\n`;
            scnText += `/mtx/${n}/mix ON   -oo ON +0 OFF   -oo\n`;
        }

        scnText += `/main/st/config "" 1 OFF 1\n`;
        scnText += `/main/st/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF\n`;
        scnText += `/main/st/dyn/filter OFF 3.0 1k17\n`;
        scnText += `/main/st/insert OFF POST OFF\n`;
        scnText += `/main/st/eq OFF\n`;
        for (let j = 1; j <= 6; j++) scnText += `/main/st/eq/${j} PEQ 100.0 +0.00 2.0\n`;
        scnText += `/main/st/mix ON   -oo ON +0 OFF   -oo\n`;
        for (let j = 1; j <= 6; j++) scnText += `/main/st/mix/${String(j).padStart(2, '0')} ON   -oo +0 POST\n`;

        scnText += `/main/m/config "" 1 OFF 1\n`;
        scnText += `/main/m/dyn OFF COMP PEAK LIN -26.0 3.0 2 8.00 71 0.03  538 POST 0 100 OFF\n`;
        scnText += `/main/m/dyn/filter OFF 3.0 1k17\n`;
        scnText += `/main/m/insert OFF POST OFF\n`;
        scnText += `/main/m/eq OFF\n`;
        for (let j = 1; j <= 6; j++) scnText += `/main/m/eq/${j} PEQ 100.0 +0.00 2.0\n`;
        scnText += `/main/m/mix ON   -oo ON +0 OFF   -oo\n`;
        for (let j = 1; j <= 6; j++) scnText += `/main/m/mix/${String(j).padStart(2, '0')} ON   -oo +0 POST\n`;

        if (state.dcas) {
            state.dcas.forEach((dca, i) => {
                const dbVal = linToDbStr(dca.fader || 0.0);
                const colIdx = dca.color !== undefined ? dca.color : 0;
                scnText += `/dca/${i+1} ${dca.mute ? 'OFF' : 'ON'} ${dbVal} "${dca.name || ''}" ${dca.icon || 1} ${COLORS[colIdx] || 'OFF'}\n`;
            });
        }

        for (let i = 1; i <= 8; i++) scnText += `/fx/${i} HALL INS INS 0\n`;

        for (let i = 1; i <= 16; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/outputs/main/${n} OFF OFF OFF OFF OFF OFF OFF\n`;
        }
        for (let i = 1; i <= 6; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/outputs/aux/${n} OFF OFF OFF\n`;
        }
        for (let i = 1; i <= 16; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/outputs/p16/${n} OFF OFF OFF OFF\n`;
        }
        for (let i = 1; i <= 2; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/outputs/aes/${n} OFF OFF OFF\n`;
        }
        for (let i = 1; i <= 2; i++) {
            let n = String(i).padStart(2, '0');
            scnText += `/outputs/rec/${n} OFF OFF\n`;
        }
        for (let i = 0; i <= 127; i++) {
            let n = String(i).padStart(3, '0');
            scnText += `/headamp/${n} 0.0 OFF\n`;
        }

        if (r.matrix) {
            scnText += `#ROUTING_MATRIX_JSON# ${JSON.stringify(r.matrix)}\n`;
        }
        if (r.outputMatrix) {
            scnText += `#OUTPUT_MATRIX_JSON# ${JSON.stringify(r.outputMatrix)}\n`;
        }

        if (download) {
            const blob = new Blob([scnText], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${String(scene.name || 'scene').replace(/[^a-zA-Z0-9_-]/g, '_')}.scn`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        return scnText;
    }

    /**
     * Export current mixer state as .scn via Electron dialog when available, else Blob download.
     */
    async exportCurrentScene(idx = 0) {
        const scenes = this.getScenes();
        const scene = scenes[idx] || { name: `Scene_${String(idx).padStart(2, '0')}` };
        const text = this.buildScnText(idx);
        if (window.electronAPI?.saveSceneText) {
            const result = await window.electronAPI.saveSceneText({
                defaultPath: `${String(scene.name || 'scene').replace(/[^a-zA-Z0-9_-]/g, '_')}.scn`,
                content: text
            });
            if (result?.canceled) return { ok: false, canceled: true };
            if (!result?.ok) throw new Error(result?.error || 'Failed to write scene file');
            return { ok: true, path: result.path };
        }
        this.exportToSCN(idx, { download: true });
        return { ok: true };
    }

    /** Build SCN text for slot idx (uses live mixer state + slot name). */
    buildScnText(idx) {
        return this.exportToSCN(idx, { download: false });
    }

    async importSceneFromDialog() {
        if (window.electronAPI?.openSceneText) {
            const result = await window.electronAPI.openSceneText();
            if (result?.canceled) return { ok: false, canceled: true };
            if (!result?.ok) return { ok: false, error: result?.error || 'Open failed' };
            try {
                this.importFromSCNFile(result.text);
                return { ok: true };
            } catch (e) {
                return { ok: false, error: e.message };
            }
        }
        // Browser fallback: hidden file input
        return new Promise((resolve) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.scn,text/plain';
            input.onchange = async () => {
                const file = input.files?.[0];
                if (!file) {
                    resolve({ ok: false, canceled: true });
                    return;
                }
                try {
                    const text = await file.text();
                    this.importFromSCNFile(text);
                    resolve({ ok: true });
                } catch (e) {
                    resolve({ ok: false, error: e.message });
                }
            };
            input.click();
        });
    }

    /**
     * Parse native Behringer X32 .scn file text
     */
    parseSCNText(scnText) {
        const lines = scnText.split('\n');
        const newState = JSON.parse(JSON.stringify(mixerState.getState()));
        if (!newState.routing) {
            newState.routing = {
                inputs: { block1: 'LOCAL1-8', block2: 'LOCAL9-16', block3: 'LOCAL17-24', block4: 'LOCAL25-32' },
                aes50a: ['OUT1-8', 'OUT9-16', 'OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
                aes50b: ['OUT1-8', 'OUT9-16', 'OUT9-16', 'OUT9-16', 'P161-8', 'P169-16'],
                card: ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32'],
                out: ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16'],
                matrix: Array(128).fill(null).map(() => Array(32).fill(false)),
                hardwarePorts: {
                    localOut: ['OUT1-4', 'OUT5-8', 'OUT9-12', 'OUT13-16'],
                    aes50aOut: ['OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
                    aes50bOut: ['OUT1-8', 'OUT9-16', 'P161-8', 'P169-16'],
                    cardOut: ['LOCAL1-8', 'LOCAL9-16', 'LOCAL17-24', 'LOCAL25-32']
                }
            };
        }

        lines.forEach(line => {
            line = line.trim();
            if (!line) return;
            if (line.startsWith('/config/routing/IN')) {
                const parts = line.split(/\s+/);
                if (parts.length >= 5) {
                    newState.routing.inputs = { block1: fromSCNRouting(parts[1]), block2: fromSCNRouting(parts[2]), block3: fromSCNRouting(parts[3]), block4: fromSCNRouting(parts[4]) };
                }
            } else if (line.startsWith('/config/routing/AES50A')) {
                const parts = line.split(/\s+/).slice(1);
                if (parts.length >= 6) newState.routing.aes50a = parts.map(fromSCNRouting);
            } else if (line.startsWith('/config/routing/AES50B')) {
                const parts = line.split(/\s+/).slice(1);
                if (parts.length >= 6) newState.routing.aes50b = parts.map(fromSCNRouting);
            } else if (line.startsWith('/config/routing/CARD')) {
                const parts = line.split(/\s+/).slice(1);
                if (parts.length >= 4) newState.routing.card = parts.map(fromSCNRouting);
            } else if (line.startsWith('/config/routing/OUT')) {
                const parts = line.split(/\s+/).slice(1);
                if (parts.length >= 4) newState.routing.out = parts.map(fromSCNRouting);
            } else if (line.startsWith('#ROUTING_MATRIX_JSON#')) {
                try {
                    const jsonStr = line.replace('#ROUTING_MATRIX_JSON#', '').trim();
                    newState.routing.matrix = JSON.parse(jsonStr);
                } catch (e) {}
            } else if (line.startsWith('#OUTPUT_MATRIX_JSON#')) {
                try {
                    const jsonStr = line.replace('#OUTPUT_MATRIX_JSON#', '').trim();
                    newState.routing.outputMatrix = JSON.parse(jsonStr);
                } catch (e) {}
            } else if (line.startsWith('/ch/')) {
                const parts = line.split(/\s+/);
                const pathParts = parts[0].split('/');
                const chIdx = parseInt(pathParts[2], 10) - 1;

                if (chIdx >= 0 && chIdx < 32 && newState.channels[chIdx]) {
                    const ch = newState.channels[chIdx];
                    if (pathParts[3] === 'config') {
                        const matchName = line.match(/"([^"]*)"/);
                        if (matchName) ch.name = matchName[1];
                        const lastIdx = parts.length - 1;
                        if (lastIdx > 1) {
                            const colorStr = parts[lastIdx - 1];
                            const cIdx = COLORS.indexOf(colorStr);
                            if (cIdx >= 0) ch.color = cIdx;
                        }
                    } else if (pathParts[3] === 'mix' && pathParts.length === 4) {
                        ch.mute = parts[1] === 'OFF';
                        ch.fader = dbStrToLin(parts[2]);
                    } else if (pathParts[3] === 'eq' && pathParts.length === 5) {
                        const bandIdx = parseInt(pathParts[4], 10) - 1;
                        if (ch.eq && ch.eq.bands && bandIdx >= 0 && bandIdx < ch.eq.bands.length) {
                            ch.eq.bands[bandIdx].freq = parseFreq(parts[2]);
                            ch.eq.bands[bandIdx].gain = parseFloat(parts[3]);
                        }
                    } else if (pathParts[3] === 'mix' && pathParts.length === 5) {
                        const sendIdx = parseInt(pathParts[4], 10) - 1;
                        if (ch.sends && sendIdx >= 0 && sendIdx < ch.sends.length) {
                            ch.sends[sendIdx] = dbStrToLin(parts[2]);
                        }
                    } else if (pathParts[3] === 'grp') {
                        const maskStr = parts[1];
                        if (maskStr && maskStr.startsWith('%')) {
                            ch.dcaMask = parseInt(maskStr.substring(1), 2);
                        }
                    }
                }
            } else if (line.startsWith('/dca/')) {
                const parts = line.split(/\s+/);
                const pathParts = parts[0].split('/');
                const dcaIdx = parseInt(pathParts[2], 10) - 1;
                if (dcaIdx >= 0 && dcaIdx < 8 && newState.dcas[dcaIdx]) {
                    const dca = newState.dcas[dcaIdx];
                    dca.mute = parts[1] === 'OFF';
                    dca.fader = dbStrToLin(parts[2]);
                    const matchName = line.match(/"([^"]*)"/);
                    if (matchName) dca.name = matchName[1];
                    const colorStr = parts[parts.length - 1];
                    const cIdx = COLORS.indexOf(colorStr);
                    if (cIdx >= 0) dca.color = cIdx;
                }
            }
        });

        return newState;
    }

    importFromSCNFile(fileText) {
        try {
            const newState = this.parseSCNText(fileText);
            if (newState) {
                mixerState.updateState(newState);
            }
        } catch (e) {
            console.error('Error importing SCN file:', e);
        }
    }
}

export const sceneManager = new SceneManager();
