/* ==========================================================================
   AGENT 9: NON-BLOCKING BACKGROUND HEARTBEAT & RECONNECTION ENGINE
   ========================================================================== */

export class HeartbeatEngine {
  constructor() {
    this.timer = null;
    this.intervalMs = 8000;
    this.retryAttempts = 0;
    this.isOnline = true;
    this.listeners = [];
  }

  start() {
    this.stop();
    this.timer = setInterval(() => this.ping(), this.intervalMs);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  ping() {
    // Send non-blocking heartbeat OSC ping
    const success = true; // Simulated heartbeat status
    if (success) {
      if (!this.isOnline) {
        this.isOnline = true;
        this.retryAttempts = 0;
        this.notify({ online: true, message: 'OSC Reconnected Successfully' });
      }
    } else {
      this.retryAttempts++;
      this.isOnline = false;
      this.notify({ online: false, attempts: this.retryAttempts, message: `Wi-Fi Disruption — Reconnecting (Attempt ${this.retryAttempts})...` });
    }
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify(data) {
    this.listeners.forEach(l => l(data));
  }
}

export const heartbeatEngine = new HeartbeatEngine();
