/* ==========================================================================
   OFFLINE VIRTUAL X32 CONSOLE SIMULATOR & SIGNAL GENERATOR
   ========================================================================== */

import { mixerState } from './mixerState.js';

export class VirtualX32Simulator {
  constructor() {
    this.running = false;
    this.timerId = null;
    this.phase = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    
    // Meter simulation loop running at ~30 FPS for smooth audio meters
    this.timerId = setInterval(() => {
      this.updateMeters();
    }, 33);
  }

  stop() {
    this.running = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * Simulates real-time meter levels based on channel faders, mutes, and virtual audio signals
   */
  updateMeters() {
    this.phase += 0.05;
    const state = mixerState.state;

    // Simulate input signals
    state.channels.forEach((ch, idx) => {
      if (mixerState.isChannelEffectivelyMuted(ch)) {
        ch.meters.peak = 0.0;
        ch.meters.rms = 0.0;
        return;
      }

      // Base pseudo-random audio signal with rhythm pulses
      const baseSignal = 0.4 + 0.3 * Math.sin(this.phase * (1 + idx * 0.1)) + 0.2 * (Math.random() - 0.5);
      
      // Calculate output peak considering channel fader (0.0 to 1.0)
      const rawPeak = Math.max(0, Math.min(1.0, baseSignal * ch.fader * (ch.preamp.gain * 1.5)));
      
      // Smooth decay
      ch.meters.peak = ch.meters.peak * 0.85 + rawPeak * 0.15;
      ch.meters.rms = ch.meters.peak * 0.7;
    });

    // Simulate Mix Bus levels from sends
    state.busses.forEach((bus, bIdx) => {
      if (bus.mute) {
        bus.meters.peak = 0.0;
        bus.meters.rms = 0.0;
        return;
      }

      let busSum = 0;
      state.channels.forEach((ch) => {
        if (!mixerState.isChannelEffectivelyMuted(ch)) {
          const sendLevel = ch.sends[bIdx] || 0;
          busSum += ch.meters.peak * sendLevel * 0.2;
        }
      });

      const rawBusPeak = Math.max(0, Math.min(1.0, busSum * bus.fader));
      bus.meters.peak = bus.meters.peak * 0.85 + rawBusPeak * 0.15;
      bus.meters.rms = bus.meters.peak * 0.75;
    });

    // Main Stereo LR simulation
    if (!state.mainSt.mute) {
      let mainSumL = 0;
      let mainSumR = 0;

      state.channels.forEach((ch) => {
        if (!mixerState.isChannelEffectivelyMuted(ch) && ch.mainSt) {
          const panL = Math.max(0, 1 - ch.pan / 100);
          const panR = Math.max(0, 1 + ch.pan / 100);
          mainSumL += ch.meters.peak * ch.fader * panL * 0.2;
          mainSumR += ch.meters.peak * ch.fader * panR * 0.2;
        }
      });

      state.mainSt.meters.peakL = Math.min(1.0, mainSumL * state.mainSt.fader);
      state.mainSt.meters.peakR = Math.min(1.0, mainSumR * state.mainSt.fader);
    } else {
      state.mainSt.meters.peakL = 0;
      state.mainSt.meters.peakR = 0;
    }

    mixerState.notifyMeters();
  }
}

export const simulator = new VirtualX32Simulator();
