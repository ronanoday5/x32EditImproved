/* ==========================================================================
   AGENT 5: MULTI-CLIENT DEBOUNCED OSC QUEUE
   ========================================================================== */

export class OSCQueue {
  constructor() {
    this.queue = [];
    this.timer = null;
    this.rateMs = 30; // 30ms rate limit per packet batch
  }

  enqueue(address, args) {
    // Remove pending duplicates for the exact same address to prevent jitter
    this.queue = this.queue.filter(item => item.address !== address);
    this.queue.push({ address, args, timestamp: Date.now() });

    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.rateMs);
    }
  }

  flush() {
    this.timer = null;
    if (this.queue.length === 0) return;

    const batch = [...this.queue];
    this.queue = [];
    
    // Dispatch batch safely
    batch.forEach(item => {
      // Dispatch to network socket handler if connected
    });
  }
}

export const oscQueue = new OSCQueue();
