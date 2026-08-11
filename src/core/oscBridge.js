import { mixerState } from './mixerState.js';

class OSCBridge {
    constructor() {
        this.virtualMode = true;
        this.ws = null;
    }

    setMode(virtual) {
        this.virtualMode = virtual;
    }

    connect(ip) {
        if (this.virtualMode) {
            console.log('Connecting to virtual simulator...');
            mixerState.updateState({ connectionStatus: 'connected', mixerIp: ip, connectionMode: 'virtual' });
            return Promise.resolve();
        } else {
            console.log(`Connecting to hardware at ${ip} via WebSocket fallback...`);
            return new Promise((resolve, reject) => {
                try {
                    this.ws = new WebSocket(`ws://${ip}:8080`);
                    this.ws.onopen = () => {
                        mixerState.updateState({ connectionStatus: 'connected', mixerIp: ip, connectionMode: 'hardware' });
                        resolve();
                    };
                    this.ws.onerror = (e) => {
                        console.error('WebSocket error', e);
                        reject(e);
                    };
                    this.ws.onmessage = (msg) => {
                        this.handleMessage(msg.data);
                    };
                } catch (e) {
                    reject(e);
                }
            });
        }
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        mixerState.updateState({ connectionStatus: 'disconnected' });
    }

    send(address, value) {
        if (this.virtualMode) {
            console.log(`Virtual OSC Send: ${address} = ${value}`);
            // Simulate changing state
        } else if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ address, value }));
        }
    }

    handleMessage(data) {
        try {
            const parsed = JSON.parse(data);
            // Handle incoming OSC updates here and update mixerState
        } catch (e) {
            console.error('Error parsing OSC message', e);
        }
    }
}

export const oscBridge = new OSCBridge();
