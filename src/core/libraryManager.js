/* ==========================================================================
   X32 LIBRARY & PRESET MANAGER CORE ENGINE
   Handles Channel (.chn), FX (.fx), and Routing (.rou) Presets & Serialization
   Includes 25 Expert Live Audio Engineer Signal Chain Blueprints
   ========================================================================== */

import { mixerState } from './mixerState.js';

const STORAGE_KEY_CHN = 'x32_library_channel';
const STORAGE_KEY_FX = 'x32_library_fx';
const STORAGE_KEY_ROU = 'x32_library_routing';

// 25 Comprehensive Live Audio Engineer Signal Chain Blueprints
export const ENGINEER_BLUEPRINTS = [
  {
    id: 0,
    name: 'Kick In',
    category: 'Drums',
    icon: 1, color: 1,
    preamp: { gain: 0.35, phantom: true, invert: false, hpfOn: true, hpfFreq: 30, hpSlope: 24 },
    gate: { on: true, mode: 'GATE', thresh: -32, range: -24, attack: 1, hold: 15, release: 120, filterOn: true, filterType: 'HC', filterFreq: 80 },
    comp: { on: true, thresh: -16, ratio: 4.0, attack: 15, release: 100, knee: 2, det: 'PEAK', env: 'LOG', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 55, gain: 4.0, q: 1.4 }, { freq: 380, gain: -7.5, q: 2.5 }, { freq: 2800, gain: 3.5, q: 1.8 }, { freq: 7500, gain: 2.0, q: 2.0 }] },
    notes: {
      preamp: 'Shure Beta 91A inside drum shell. Target Peak -18 to -12 dBFS. HPF 30Hz 24dB/oct.',
      dynamics: 'Gate tuned with 80Hz High-Cut filter to prevent tom bleed. VCA punch compressor (4:1, 15ms attack, 100ms release).',
      eq: 'Cut 380Hz boxy resonance (-7.5dB). Boost 55Hz sub punch (+4dB) & 2.8kHz click (+3.5dB).',
      fx: 'Route to Sub Group 1-2 (Drum Bus). Send -20dB to FX1 (Short Drum Plate 1.2s, Pre-delay 10ms).'
    }
  },
  {
    id: 1,
    name: 'Kick Out',
    category: 'Drums',
    icon: 1, color: 1,
    preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 25, hpSlope: 24 },
    gate: { on: true, mode: 'GATE', thresh: -30, range: -30, attack: 2, hold: 25, release: 150, filterOn: false },
    comp: { on: true, thresh: -18, ratio: 5.0, attack: 20, release: 150, knee: 1, det: 'RMS', env: 'LOG', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 45, gain: 5.0, q: 1.2 }, { freq: 320, gain: -8.0, q: 3.0 }, { freq: 1500, gain: -3.0, q: 2.0 }, { freq: 5500, gain: 2.5, q: 1.5 }] },
    notes: {
      preamp: 'Audix D6 / AKG D112 at sound hole. HPF 25Hz 24dB/oct.',
      dynamics: 'Heavy sub-control compressor (5:1, 20ms attack, 150ms release).',
      eq: 'Deep sub weight +5dB @ 45Hz. Deep narrow cut -8dB @ 320Hz low-mid mud.',
      fx: 'Dry in mix. Route to Drum Bus.'
    }
  },
  {
    id: 2,
    name: 'Snare Top',
    category: 'Drums',
    icon: 3, color: 1,
    preamp: { gain: 0.40, phantom: false, invert: false, hpfOn: true, hpfFreq: 75, hpSlope: 18 },
    gate: { on: true, mode: 'EXP3', thresh: -36, range: -18, attack: 0.5, hold: 20, release: 100, filterOn: false },
    comp: { on: true, thresh: -15, ratio: 3.5, attack: 8, release: 90, knee: 2, det: 'PEAK', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 180, gain: 2.5, q: 1.8 }, { freq: 650, gain: -4.5, q: 2.2 }, { freq: 3200, gain: 3.0, q: 2.0 }, { freq: 9000, gain: 3.5, q: 1.5 }] },
    notes: {
      preamp: 'Shure SM57 / Telefunken M80 top head. HPF 75Hz.',
      dynamics: 'EXP3 expander for natural decay. FET style compressor (3.5:1, 8ms attack, 90ms release).',
      eq: 'Boost 180Hz crack (+2.5dB). Notch 650Hz ring (-4.5dB). Boost 3.2kHz transient (+3dB) & 9kHz air (+3.5dB).',
      fx: 'Send -12dB to FX2 (Bright Snare Plate 1.6s, Pre-delay 20ms).'
    }
  },
  {
    id: 3,
    name: 'Snare Bottom',
    category: 'Drums',
    icon: 3, color: 1,
    preamp: { gain: 0.42, phantom: false, invert: true, hpfOn: true, hpfFreq: 120, hpSlope: 24 },
    gate: { on: true, mode: 'GATE', thresh: -32, range: -24, attack: 0.2, hold: 10, release: 80, filterOn: false },
    comp: { on: true, thresh: -14, ratio: 4.0, attack: 3, release: 60, knee: 0, det: 'PEAK', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 220, gain: -3.0, q: 2.0 }, { freq: 1000, gain: -2.5, q: 1.5 }, { freq: 4500, gain: 3.0, q: 2.0 }, { freq: 10000, gain: 4.0, q: 1.2 }] },
    notes: {
      preamp: 'Shure KSM137 / SM57 bottom wires. Phase Invert ON (Ø). HPF 120Hz.',
      dynamics: 'Fast gate (0.2ms attack, 80ms release). Fast peak limiter compressor.',
      eq: 'Boost 4.5kHz wire sizzle (+3dB) & 10kHz ultra-sizzle (+4dB).',
      fx: 'Send -16dB to FX2 (Snare Plate).'
    }
  },
  {
    id: 4,
    name: 'High Tom',
    category: 'Drums',
    icon: 2, color: 1,
    preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 90, hpSlope: 18 },
    gate: { on: true, mode: 'GATE', thresh: -28, range: -35, attack: 1, hold: 40, release: 200, filterOn: true, filterType: 'BP', filterFreq: 150 },
    comp: { on: true, thresh: -16, ratio: 3.5, attack: 12, release: 120, knee: 2, det: 'PEAK', env: 'LOG', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 140, gain: 3.0, q: 1.6 }, { freq: 500, gain: -6.0, q: 2.5 }, { freq: 3500, gain: 3.0, q: 2.0 }, { freq: 8500, gain: 1.5, q: 1.5 }] },
    notes: {
      preamp: 'Sennheiser e604. HPF 90Hz. Pan L35.',
      dynamics: 'Gate with 150Hz Bandpass key filter. Compressor (3.5:1, 12ms attack).',
      eq: 'Boost 140Hz fundamental (+3dB). Cut 500Hz cardboard (-6dB). Boost 3.5kHz stick attack (+3dB).',
      fx: 'Send -18dB to FX1 (Drum Hall).'
    }
  },
  {
    id: 5,
    name: 'Middle Tom',
    category: 'Drums',
    icon: 2, color: 1,
    preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 80, hpSlope: 18 },
    gate: { on: true, mode: 'GATE', thresh: -30, range: -35, attack: 1, hold: 50, release: 250, filterOn: true, filterType: 'BP', filterFreq: 110 },
    comp: { on: true, thresh: -16, ratio: 3.5, attack: 15, release: 140, knee: 2, det: 'PEAK', env: 'LOG', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 105, gain: 3.5, q: 1.6 }, { freq: 420, gain: -6.5, q: 2.5 }, { freq: 3000, gain: 3.0, q: 2.0 }, { freq: 7500, gain: 1.5, q: 1.5 }] },
    notes: {
      preamp: 'Sennheiser e604. HPF 80Hz. Pan Center.',
      dynamics: 'Gate with 110Hz Bandpass key filter.',
      eq: 'Boost 105Hz pitch (+3.5dB). Cut 420Hz tubby mud (-6.5dB). Boost 3kHz stick slap (+3dB).',
      fx: 'Send -18dB to FX1 (Drum Hall).'
    }
  },
  {
    id: 6,
    name: 'Low Tom',
    category: 'Drums',
    icon: 2, color: 1,
    preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 60, hpSlope: 18 },
    gate: { on: true, mode: 'GATE', thresh: -32, range: -35, attack: 1.5, hold: 60, release: 300, filterOn: true, filterType: 'BP', filterFreq: 80 },
    comp: { on: true, thresh: -17, ratio: 4.0, attack: 18, release: 180, knee: 2, det: 'PEAK', env: 'LOG', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 75, gain: 4.0, q: 1.5 }, { freq: 350, gain: -7.0, q: 2.5 }, { freq: 2500, gain: 3.5, q: 2.0 }, { freq: 6500, gain: 1.5, q: 1.5 }] },
    notes: {
      preamp: 'Audix D4 / Sennheiser e904 floor tom. HPF 60Hz. Pan R40.',
      dynamics: 'Gate with 80Hz Key filter. Compressor (4:1, 18ms attack).',
      eq: 'Boost 75Hz deep boom (+4dB). Deep cut 350Hz (-7dB). Boost 2.5kHz attack (+3.5dB).',
      fx: 'Send -16dB to FX1 (Drum Hall).'
    }
  },
  {
    id: 7,
    name: 'Hi-Hat',
    category: 'Drums',
    icon: 4, color: 1,
    preamp: { gain: 0.30, phantom: true, invert: false, hpfOn: true, hpfFreq: 350, hpSlope: 24 },
    gate: { on: false },
    comp: { on: true, thresh: -12, ratio: 2.0, attack: 25, release: 100, knee: 3, det: 'PEAK', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 450, gain: -3.0, q: 2.0 }, { freq: 1200, gain: -2.5, q: 1.8 }, { freq: 6000, gain: 2.0, q: 1.5 }, { freq: 12000, gain: 3.0, q: 1.2 }] },
    notes: {
      preamp: 'AKG C451 / Neumann KM184 condenser. +48V Phantom ON. HPF 350Hz 24dB/oct. Pan L30.',
      dynamics: 'Gentle 2:1 peak limiter to control harsh open hat spikes.',
      eq: 'High pass at 350Hz eliminates kick/snare rumble. Boost 12kHz silk (+3dB).',
      fx: 'Dry in mix.'
    }
  },
  {
    id: 8,
    name: 'Crash Cymbals',
    category: 'Drums',
    icon: 4, color: 1,
    preamp: { gain: 0.30, phantom: true, invert: false, hpfOn: true, hpfFreq: 300, hpSlope: 24 },
    gate: { on: false },
    comp: { on: false },
    eq: { on: true, bands: [{ freq: 400, gain: -4.0, q: 2.0 }, { freq: 2200, gain: -2.0, q: 2.0 }, { freq: 7500, gain: 1.5, q: 1.5 }, { freq: 13500, gain: 2.5, q: 1.2 }] },
    notes: {
      preamp: 'Condenser mics. +48V ON. HPF 300Hz 24dB/oct.',
      dynamics: 'Off to preserve full cymbal dynamic range.',
      eq: 'Cut 400Hz & 2.2kHz harshness. Boost 13.5kHz air sheen (+2.5dB).',
      fx: 'Send -22dB to FX1 (Large Hall 2.2s).'
    }
  },
  {
    id: 9,
    name: 'Ride Cymbal',
    category: 'Drums',
    icon: 4, color: 1,
    preamp: { gain: 0.32, phantom: true, invert: false, hpfOn: true, hpfFreq: 250, hpSlope: 18 },
    gate: { on: false },
    comp: { on: false },
    eq: { on: true, bands: [{ freq: 350, gain: -3.0, q: 2.0 }, { freq: 800, gain: -2.5, q: 2.0 }, { freq: 3500, gain: 2.5, q: 2.0 }, { freq: 11000, gain: 2.0, q: 1.2 }] },
    notes: {
      preamp: 'Small diaphragm condenser. +48V ON. HPF 250Hz. Pan R35.',
      dynamics: 'Off.',
      eq: 'Boost 3.5kHz ping definition (+2.5dB). Boost 11kHz sparkle (+2dB).',
      fx: 'Dry in mix.'
    }
  },
  {
    id: 10,
    name: 'Overhead Left & Right',
    category: 'Drums',
    icon: 5, color: 1,
    preamp: { gain: 0.32, phantom: true, invert: false, hpfOn: true, hpfFreq: 150, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -16, ratio: 2.5, attack: 30, release: 200, knee: 3, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 250, gain: -4.5, q: 1.8 }, { freq: 650, gain: -3.0, q: 2.0 }, { freq: 4500, gain: 2.0, q: 1.5 }, { freq: 11500, gain: 3.5, q: 1.2 }] },
    notes: {
      preamp: 'Matched pair condensers (AKG C414 / Shure KSM32). +48V ON. HPF 150Hz.',
      dynamics: 'Smooth Opto/Bus compressor (2.5:1, 30ms attack, 200ms release) to glue kit together.',
      eq: 'Cut 250Hz snare boxiness bleed (-4.5dB). Boost 11.5kHz kit air (+3.5dB).',
      fx: 'Send -18dB to FX1 (Large Acoustic Space Hall 2.0s).'
    }
  },
  {
    id: 11,
    name: 'Acoustic Guitar',
    category: 'Guitars',
    icon: 12, color: 3,
    preamp: { gain: 0.35, phantom: false, invert: false, hpfOn: true, hpfFreq: 95, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -18, ratio: 3.0, attack: 20, release: 120, knee: 3, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 180, gain: -3.5, q: 2.0 }, { freq: 800, gain: -4.0, q: 2.2 }, { freq: 3200, gain: 2.5, q: 1.8 }, { freq: 10000, gain: 3.0, q: 1.4 }] },
    notes: {
      preamp: 'Active DI / Piezo pickup. HPF 95Hz.',
      dynamics: 'Smooth Optical style compressor (3:1, 20ms attack, 120ms release).',
      eq: 'Cut 180Hz boomy body resonance (-3.5dB). Cut 800Hz piezo quack (-4dB). Boost 3.2kHz pick attack (+2.5dB).',
      fx: 'Send -14dB to FX1 (Rich Warm Plate 1.8s, Pre-delay 15ms). Send -20dB to FX3 (1/4 Note Tap Delay).'
    }
  },
  {
    id: 12,
    name: 'Electric Guitar',
    category: 'Guitars',
    icon: 13, color: 3,
    preamp: { gain: 0.38, phantom: false, invert: false, hpfOn: true, hpfFreq: 100, hpSlope: 24 },
    gate: { on: false },
    comp: { on: true, thresh: -14, ratio: 2.5, attack: 15, release: 80, knee: 2, det: 'PEAK', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 240, gain: 1.5, q: 1.6 }, { freq: 750, gain: -3.0, q: 2.5 }, { freq: 2400, gain: 3.0, q: 1.8 }, { freq: 6000, gain: -4.0, q: 1.5 }] },
    notes: {
      preamp: 'Shure SM57 / Sennheiser e906 on speaker cab. HPF 100Hz 24dB/oct.',
      dynamics: 'Gentle peak limiter (2.5:1, 15ms attack) for solo volume spikes.',
      eq: 'Boost 240Hz cab warmth (+1.5dB). Cut 750Hz buildup (-3dB). Boost 2.4kHz bite (+3dB). Cut 6kHz fizz (-4dB).',
      fx: 'Send -18dB to FX3 (Stereo Delay 320ms for leads); Send -16dB to FX1 (Room Reverb 1.4s).'
    }
  },
  {
    id: 13,
    name: 'Bass Guitar',
    category: 'Bass',
    icon: 10, color: 4,
    preamp: { gain: 0.42, phantom: false, invert: false, hpfOn: true, hpfFreq: 35, hpSlope: 24 },
    gate: { on: false },
    comp: { on: true, thresh: -20, ratio: 4.5, attack: 10, release: 160, knee: 2, det: 'PEAK', env: 'LOG', auto: 'ON' },
    eq: { on: true, bands: [{ freq: 65, gain: 3.0, q: 1.4 }, { freq: 180, gain: 2.0, q: 1.8 }, { freq: 550, gain: -6.0, q: 2.5 }, { freq: 2200, gain: 3.5, q: 2.0 }] },
    notes: {
      preamp: 'Active DI + Mic Blend. HPF 35Hz 24dB/oct.',
      dynamics: 'Heavy leveling compressor (4.5:1, 10ms attack, 160ms release, Auto-gain ON).',
      eq: 'Boost 65Hz sub weight (+3dB) & 180Hz note punch (+2dB). Deep cut 550Hz hollow mud (-6dB). Boost 2.2kHz finger growl (+3.5dB).',
      fx: 'Dry in main mix. Routed to Sub Group 3 (Bass Bus).'
    }
  },
  {
    id: 14,
    name: 'Piano / Keyboard',
    category: 'Keys',
    icon: 15, color: 5,
    preamp: { gain: 0.35, phantom: false, invert: false, hpfOn: true, hpfFreq: 60, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -16, ratio: 2.5, attack: 25, release: 180, knee: 4, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 140, gain: -2.5, q: 1.8 }, { freq: 400, gain: -3.0, q: 2.0 }, { freq: 2800, gain: 2.0, q: 1.5 }, { freq: 9500, gain: 2.5, q: 1.2 }] },
    notes: {
      preamp: 'Stereo DIs. Stereo Link ON. HPF 60Hz.',
      dynamics: 'Transparent Opto compressor (2.5:1, 25ms attack, 180ms release).',
      eq: 'Cut 140Hz & 400Hz mud buildup (-3dB). Boost 2.8kHz melody clarity (+2dB) & 9.5kHz hammer air (+2.5dB).',
      fx: 'Send -12dB to FX1 (Concert Hall Reverb 2.4s, Pre-delay 25ms).'
    }
  },
  {
    id: 15,
    name: 'Male Tenor Vocalist',
    category: 'Vocals',
    icon: 25, color: 2,
    preamp: { gain: 0.40, phantom: true, invert: false, hpfOn: true, hpfFreq: 120, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -20, ratio: 3.5, attack: 10, release: 110, knee: 3, det: 'RMS', env: 'LIN', auto: 'ON' },
    eq: { on: true, bands: [{ freq: 220, gain: -3.5, q: 2.0 }, { freq: 750, gain: -2.5, q: 2.2 }, { freq: 3800, gain: 3.0, q: 1.8 }, { freq: 11000, gain: 3.0, q: 1.4 }] },
    notes: {
      preamp: 'Handheld Condenser (Shure Beta 87A / Neumann KMS105). +48V ON. HPF 120Hz.',
      dynamics: 'Smooth dual-stage VCA compressor (3.5:1, 10ms attack, 110ms release, Auto Makeup ON).',
      eq: 'Cut 220Hz proximity boom (-3.5dB). Cut 750Hz nasal boxiness (-2.5dB). Boost 3.8kHz vocal presence (+3dB) & 11kHz air (+3dB).',
      fx: 'Send -10dB to FX1 (Vocal Hall 2.2s, Pre-delay 30ms). Send -16dB to FX3 (Quarter Note Tap Delay with Ducking).'
    }
  },
  {
    id: 16,
    name: 'Male Baritone Vocalist',
    category: 'Vocals',
    icon: 25, color: 2,
    preamp: { gain: 0.42, phantom: false, invert: false, hpfOn: true, hpfFreq: 100, hpSlope: 24 },
    gate: { on: false },
    comp: { on: true, thresh: -18, ratio: 3.8, attack: 12, release: 130, knee: 3, det: 'RMS', env: 'LOG', auto: 'ON' },
    eq: { on: true, bands: [{ freq: 160, gain: -4.0, q: 1.8 }, { freq: 450, gain: -3.0, q: 2.5 }, { freq: 2600, gain: 3.5, q: 1.6 }, { freq: 8500, gain: 3.5, q: 1.4 }] },
    notes: {
      preamp: 'Dynamic Mic (Shure SM58 / EV RE20). HPF 100Hz 24dB/oct.',
      dynamics: 'Warm LA-2A style emulation compressor (3.8:1, 12ms attack, 130ms release).',
      eq: 'Cut 160Hz heavy chest thud (-4dB). Cut 450Hz woolly mud (-3dB). Boost 2.6kHz vocal bite (+3.5dB) & 8.5kHz sheen (+3.5dB).',
      fx: 'Send -12dB to FX1 (Rich Plate Reverb 1.9s, Pre-delay 20ms). Send -18dB to FX3 (8th Note Stereo Delay).'
    }
  },
  {
    id: 17,
    name: 'Female Alto Vocalist',
    category: 'Vocals',
    icon: 25, color: 2,
    preamp: { gain: 0.40, phantom: true, invert: false, hpfOn: true, hpfFreq: 135, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -21, ratio: 3.2, attack: 8, release: 100, knee: 3, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 260, gain: -3.0, q: 2.0 }, { freq: 1100, gain: -2.5, q: 2.0 }, { freq: 4200, gain: 3.0, q: 1.7 }, { freq: 12500, gain: 4.0, q: 1.2 }] },
    notes: {
      preamp: 'Telefunken M80 / Sennheiser e935. HPF 135Hz.',
      dynamics: 'Smooth RMS compressor (3.2:1, 8ms attack, 100ms release).',
      eq: 'Cut 260Hz low-mid warmth cleanup (-3dB). Cut 1.1kHz honk (-2.5dB). Boost 4.2kHz intelligibility (+3dB) & 12.5kHz sparkle (+4dB).',
      fx: 'Send -10dB to FX1 (Vocal Hall 2.1s, Pre-delay 25ms). Send -14dB to FX3 (Ping-Pong Stereo Delay).'
    }
  },
  {
    id: 18,
    name: 'Female Soprano Vocalist',
    category: 'Vocals',
    icon: 25, color: 2,
    preamp: { gain: 0.38, phantom: true, invert: false, hpfOn: true, hpfFreq: 160, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -22, ratio: 2.8, attack: 6, release: 90, knee: 4, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 300, gain: -3.5, q: 2.2 }, { freq: 1800, gain: -2.0, q: 2.5 }, { freq: 5500, gain: 2.5, q: 1.6 }, { freq: 13500, gain: 3.0, q: 1.2 }] },
    notes: {
      preamp: 'High-End Condenser (DPA 4018 / Neumann KMS104). +48V ON. HPF 160Hz.',
      dynamics: 'Ultra-soft transparent compressor (2.8:1, 6ms attack, 90ms release).',
      eq: 'Cut 300Hz bleed (-3.5dB). Cut 1.8kHz harsh screech (-2dB). Boost 5.5kHz presence (+2.5dB) & 13.5kHz crystal top-end (+3dB).',
      fx: 'Send -8dB to FX1 (Concert Hall Reverb 2.5s, Pre-delay 35ms). Send -15dB to FX3 (Vocal Delay 380ms).'
    }
  },
  {
    id: 19,
    name: 'Trumpet',
    category: 'Brass',
    icon: 19, color: 3,
    preamp: { gain: 0.32, phantom: true, invert: false, hpfOn: true, hpfFreq: 180, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -14, ratio: 4.0, attack: 5, release: 80, knee: 1, det: 'PEAK', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 280, gain: -3.0, q: 2.0 }, { freq: 1500, gain: -4.5, q: 2.5 }, { freq: 3500, gain: 2.0, q: 2.0 }, { freq: 8000, gain: 2.5, q: 1.5 }] },
    notes: {
      preamp: 'Clip-on Condenser (DPA 4099 / Shure Beta 98). +48V ON. HPF 180Hz.',
      dynamics: 'Fast peak limiter (4:1, 5ms attack) to control piercing transients.',
      eq: 'Cut 1.5kHz piercing brass honk (-4.5dB). Boost 3.5kHz lead sheen (+2dB) & 8kHz bell sparkle (+2.5dB).',
      fx: 'Send -14dB to FX1 (Brass Chamber Reverb 1.6s, Pre-delay 15ms).'
    }
  },
  {
    id: 20,
    name: 'Trombone',
    category: 'Brass',
    icon: 19, color: 3,
    preamp: { gain: 0.35, phantom: false, invert: false, hpfOn: true, hpfFreq: 90, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -16, ratio: 3.2, attack: 12, release: 110, knee: 2, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 130, gain: 2.5, q: 1.8 }, { freq: 480, gain: -4.0, q: 2.2 }, { freq: 2200, gain: 3.0, q: 1.8 }, { freq: 6500, gain: 1.5, q: 1.5 }] },
    notes: {
      preamp: 'Sennheiser MD421 / Shure SM57. HPF 90Hz.',
      dynamics: 'Smooth compressor (3.2:1, 12ms attack, 110ms release).',
      eq: 'Boost 130Hz bell body (+2.5dB). Cut 480Hz boxy resonance (-4dB). Boost 2.2kHz brass bite (+3dB).',
      fx: 'Send -16dB to FX1 (Brass Chamber Reverb 1.6s).'
    }
  },
  {
    id: 21,
    name: 'Alto Saxophone',
    category: 'Brass',
    icon: 21, color: 3,
    preamp: { gain: 0.35, phantom: true, invert: false, hpfOn: true, hpfFreq: 130, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -18, ratio: 3.0, attack: 10, release: 100, knee: 3, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 220, gain: -2.5, q: 2.0 }, { freq: 850, gain: -3.5, q: 2.2 }, { freq: 3000, gain: 3.0, q: 1.6 }, { freq: 9000, gain: 2.5, q: 1.4 }] },
    notes: {
      preamp: 'Clip-on Condenser (Audio-Technica ATM350). +48V ON. HPF 130Hz.',
      dynamics: 'Soft-knee RMS compressor (3:1, 10ms attack, 100ms release).',
      eq: 'Cut 220Hz key & low mud (-2.5dB). Cut 850Hz reedy squawk (-3.5dB). Boost 3kHz solo presence (+3dB).',
      fx: 'Send -12dB to FX1 (Warm Plate 1.7s). Send -18dB to FX3 (Delay).'
    }
  },
  {
    id: 22,
    name: 'Tenor Saxophone',
    category: 'Brass',
    icon: 21, color: 3,
    preamp: { gain: 0.36, phantom: false, invert: false, hpfOn: true, hpfFreq: 100, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -17, ratio: 3.2, attack: 12, release: 120, knee: 3, det: 'RMS', env: 'LIN', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 160, gain: 2.0, q: 1.8 }, { freq: 600, gain: -4.0, q: 2.5 }, { freq: 2500, gain: 3.5, q: 1.8 }, { freq: 7500, gain: 2.0, q: 1.5 }] },
    notes: {
      preamp: 'Beyerdynamic M160 ribbon / DPA 4099. HPF 100Hz.',
      dynamics: 'Compressor (3.2:1, 12ms attack, 120ms release).',
      eq: 'Boost 160Hz rich body (+2dB). Cut 600Hz honk (-4dB). Boost 2.5kHz rasp & bite (+3.5dB).',
      fx: 'Send -12dB to FX1 (Warm Plate 1.8s).'
    }
  },
  {
    id: 23,
    name: 'Baritone Saxophone',
    category: 'Brass',
    icon: 21, color: 3,
    preamp: { gain: 0.40, phantom: false, invert: false, hpfOn: true, hpfFreq: 55, hpSlope: 18 },
    gate: { on: false },
    comp: { on: true, thresh: -18, ratio: 4.0, attack: 15, release: 140, knee: 2, det: 'PEAK', env: 'LOG', auto: 'ON' },
    eq: { on: true, bands: [{ freq: 85, gain: 3.5, q: 1.6 }, { freq: 320, gain: -5.0, q: 2.2 }, { freq: 1800, gain: 3.0, q: 1.8 }, { freq: 5500, gain: 1.5, q: 1.5 }] },
    notes: {
      preamp: 'EV RE20 / Sennheiser MD421. HPF 55Hz.',
      dynamics: 'Punchy leveling compressor (4:1, 15ms attack, 140ms release).',
      eq: 'Boost 85Hz low growl (+3.5dB). Cut 320Hz tubby resonance (-5dB). Boost 1.8kHz reed edge (+3dB).',
      fx: 'Send -18dB to FX1 (Room Reverb 1.4s).'
    }
  },
  {
    id: 24,
    name: 'Sousaphone / Tuba',
    category: 'Brass',
    icon: 22, color: 3,
    preamp: { gain: 0.42, phantom: false, invert: false, hpfOn: true, hpfFreq: 40, hpSlope: 24 },
    gate: { on: true, mode: 'EXP2', thresh: -34, range: -16, attack: 3, hold: 20, release: 150, filterOn: false },
    comp: { on: true, thresh: -18, ratio: 4.5, attack: 20, release: 180, knee: 2, det: 'PEAK', env: 'LOG', auto: 'OFF' },
    eq: { on: true, bands: [{ freq: 50, gain: 4.0, q: 1.4 }, { freq: 160, gain: 2.5, q: 1.8 }, { freq: 400, gain: -6.5, q: 2.5 }, { freq: 1800, gain: 3.0, q: 1.8 }] },
    notes: {
      preamp: 'AKG D112 / Shure Beta 52A at Bell. HPF 40Hz 24dB/oct.',
      dynamics: 'EXP2 expander to control stage bleed. Heavy sub compressor (4.5:1, 20ms attack).',
      eq: 'Boost 50Hz sub fundamental (+4dB) & 160Hz brass weight (+2.5dB). Deep cut 400Hz mud (-6.5dB). Boost 1.8kHz articulation (+3dB).',
      fx: 'Dry in main mix. Assigned to Sub Group 3 (Low-End Bus).'
    }
  }
];

const FACTORY_FX_PRESETS = [
  { id: 0, name: 'Vocal Hall Reverb', type: 'VREV', par: [40, 2.4, 100, 0, 0, 0, 76, 11900] },
  { id: 1, name: 'Snare Plate Reverb', type: 'PLT', par: [20, 1.2, 100, 0, 0, 0, 85, 14000] },
  { id: 2, name: 'Stereo Tap Delay', type: 'DLY', par: [375, 375, 30, 30, 0, 100, 50] },
  { id: 3, name: 'Stereo Chorus Wide', type: 'CRS', par: [1.9, 20, 20, 15.1, 16.6, 100, 83] }
];

const FACTORY_ROUTING_PRESETS = [
  { id: 0, name: 'Standard Local 32 I/O', inputs: { block1: 'LOCAL1-8', block2: 'LOCAL9-16', block3: 'LOCAL17-24', block4: 'LOCAL25-32' } },
  { id: 1, name: 'S32 Stagebox #1 Full', inputs: { block1: 'AES50A1-8', block2: 'AES50A9-16', block3: 'AES50A17-24', block4: 'AES50A25-32' } },
  { id: 2, name: 'Dual S32 Stageboxes', inputs: { block1: 'AES50A1-8', block2: 'AES50A9-16', block3: 'AES50B1-8', block4: 'AES50B9-16' } }
];

class LibraryManager {
  constructor() {
    this.channelSlots = this.loadSlots(STORAGE_KEY_CHN, ENGINEER_BLUEPRINTS);
    this.fxSlots = this.loadSlots(STORAGE_KEY_FX, FACTORY_FX_PRESETS);
    this.routingSlots = this.loadSlots(STORAGE_KEY_ROU, FACTORY_ROUTING_PRESETS);
  }

  loadSlots(key, defaults) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 100) return parsed;
      }
    } catch (e) {
      console.warn(`Error loading preset library ${key}:`, e);
    }
    
    // Initialize 100 empty slots
    const slots = Array.from({ length: 100 }, (_, i) => ({ id: i, name: '', empty: true }));
    defaults.forEach(d => {
      slots[d.id] = { ...d, empty: false, date: new Date().toLocaleDateString() };
    });
    return slots;
  }

  saveSlots(key, slots) {
    try {
      localStorage.setItem(key, JSON.stringify(slots));
    } catch (e) {
      console.error(`Failed to save preset library ${key}:`, e);
    }
  }

  // --- Channel Preset Operations ---
  saveChannelPreset(slotIdx, name, chObj) {
    const presetData = {
      id: slotIdx,
      name: name || `Ch Preset ${slotIdx}`,
      empty: false,
      date: new Date().toLocaleDateString(),
      color: chObj.color,
      icon: chObj.icon,
      preamp: JSON.parse(JSON.stringify(chObj.preamp || {})),
      gate: JSON.parse(JSON.stringify(chObj.gate || {})),
      comp: JSON.parse(JSON.stringify(chObj.comp || {})),
      eq: JSON.parse(JSON.stringify(chObj.eq || {})),
      pan: chObj.pan || 0
    };
    this.channelSlots[slotIdx] = presetData;
    this.saveSlots(STORAGE_KEY_CHN, this.channelSlots);
    return presetData;
  }

  recallChannelPreset(slotIdx, targetChId, scopeFilter = { preamp: true, gate: true, eq: true, comp: true, name: false }) {
    const preset = this.channelSlots[slotIdx] || ENGINEER_BLUEPRINTS[slotIdx];
    if (!preset || preset.empty) return false;

    const ch = mixerState.getChannelObj(targetChId);
    if (!ch) return false;

    const updates = {};
    if (scopeFilter.name && preset.name) updates.name = preset.name;
    if (scopeFilter.preamp && preset.preamp) updates.preamp = JSON.parse(JSON.stringify(preset.preamp));
    if (scopeFilter.gate && preset.gate) updates.gate = JSON.parse(JSON.stringify(preset.gate));
    if (scopeFilter.eq && preset.eq) updates.eq = JSON.parse(JSON.stringify(preset.eq));
    if (scopeFilter.comp && preset.comp) updates.comp = JSON.parse(JSON.stringify(preset.comp));
    if (preset.pan !== undefined) updates.pan = preset.pan;

    mixerState.updateChannel(targetChId, updates);
    return true;
  }

  // --- FX Preset Operations ---
  saveFXPreset(slotIdx, name, fxSlotObj) {
    const presetData = {
      id: slotIdx,
      name: name || `FX Preset ${slotIdx}`,
      empty: false,
      date: new Date().toLocaleDateString(),
      type: fxSlotObj.type || 'VREV',
      par: [...(fxSlotObj.par || [])]
    };
    this.fxSlots[slotIdx] = presetData;
    this.saveSlots(STORAGE_KEY_FX, this.fxSlots);
    return presetData;
  }

  recallFXPreset(slotIdx, targetFXSlotId) {
    const preset = this.fxSlots[slotIdx];
    if (!preset || preset.empty) return false;
    
    if (mixerState.state.fxRack && mixerState.state.fxRack[targetFXSlotId]) {
      mixerState.state.fxRack[targetFXSlotId].type = preset.type;
      mixerState.state.fxRack[targetFXSlotId].par = [...preset.par];
      mixerState.notify();
      return true;
    }
    return false;
  }

  // --- Routing Preset Operations ---
  saveRoutingPreset(slotIdx, name) {
    const routing = mixerState.state.routing || {};
    const presetData = {
      id: slotIdx,
      name: name || `Routing ${slotIdx}`,
      empty: false,
      date: new Date().toLocaleDateString(),
      inputs: JSON.parse(JSON.stringify(routing.inputs || {})),
      aes50a: [...(routing.aes50a || [])],
      aes50b: [...(routing.aes50b || [])],
      card: [...(routing.card || [])],
      out: [...(routing.out || [])]
    };
    this.routingSlots[slotIdx] = presetData;
    this.saveSlots(STORAGE_KEY_ROU, this.routingSlots);
    return presetData;
  }

  recallRoutingPreset(slotIdx) {
    const preset = this.routingSlots[slotIdx];
    if (!preset || preset.empty) return false;

    mixerState.state.routing = {
      inputs: JSON.parse(JSON.stringify(preset.inputs || {})),
      aes50a: [...(preset.aes50a || [])],
      aes50b: [...(preset.aes50b || [])],
      card: [...(preset.card || [])],
      out: [...(preset.out || [])]
    };
    mixerState.notify();
    return true;
  }

  // --- Native X32 (.chn) File Export / Import ---
  exportCHNFile(preset) {
    const safeName = (preset.name || 'Preset').replace(/"/g, '');
    let text = `#2.1# "${safeName}" %000000000 1\n`;
    text += `/ch/01/config "${safeName}" ${preset.icon || 1} ${preset.color || 0} 1\n`;
    text += `/ch/01/preamp +0.0 OFF OFF 24 79\n`;
    text += `/ch/01/gate ON EXP4 -40.0 20.0 10 100 500 0\n`;
    text += `/ch/01/dyn ON COMP PEAK LIN -20.0 4.0 2 8.00 70 0.03 500 POST 0 100 OFF\n`;
    text += `/ch/01/eq ON\n`;
    if (preset.eq && preset.eq.bands) {
      preset.eq.bands.forEach((b, i) => {
        text += `/ch/01/eq/${i+1} PEQ ${b.freq || 100} ${(b.gain || 0) > 0 ? '+'+b.gain : b.gain} ${(b.q || 2).toFixed(1)}\n`;
      });
    }
    return text;
  }

  deleteSlot(category, slotIdx) {
    if (category === 'channel') {
      this.channelSlots[slotIdx] = { id: slotIdx, name: '', empty: true };
      this.saveSlots(STORAGE_KEY_CHN, this.channelSlots);
    } else if (category === 'fx') {
      this.fxSlots[slotIdx] = { id: slotIdx, name: '', empty: true };
      this.saveSlots(STORAGE_KEY_FX, this.fxSlots);
    } else if (category === 'routing') {
      this.routingSlots[slotIdx] = { id: slotIdx, name: '', empty: true };
      this.saveSlots(STORAGE_KEY_ROU, this.routingSlots);
    }
  }
}

export const libraryManager = new LibraryManager();
