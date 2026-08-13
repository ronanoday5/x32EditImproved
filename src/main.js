/* ==========================================================================
   COMPLETE MAIN APPLICATION ORCHESTRATOR
   Progressive Percentage-Based Boot System & On-Demand Dynamic View Routing
   ========================================================================== */

import { mixerState } from './core/mixerState.js';
import { simulator } from './core/virtualSimulator.js';
import { HeaderBarComponent } from './components/header/HeaderBar.js';
import { SOFControllerComponent } from './components/sof/SOFController.js';
import { InspectorPanelComponent } from './components/dsp/InspectorPanel.js';
import { FaderBankComponent } from './components/mixer/FaderBank.js';
import { SidebarPanelComponent } from './components/sidebar/SidebarPanel.js';
import { FooterBarComponent } from './components/footer/FooterBar.js';
import { ScribbleStripEditorModal } from './components/mixer/ScribbleStripEditor.js';
import { UIScaler } from './core/uiScaler.js';
import { heartbeatEngine } from './core/heartbeatEngine.js';

// Initialize High-DPI UI Scaler & Background Heartbeat
UIScaler.init();
heartbeatEngine.start();

// ─── Active View Registry & Dynamic Imports Cache ─────────────────────────────
let activeViewComp = null;
let inspectorComp = null;
let faderComp = null;
const viewModuleCache = {};
let navGen = 0;

function restoreConsolePanels() {
  const inspector = document.getElementById('dsp-inspector');
  const faderPan = document.getElementById('fader-workspace');
  if (inspector) inspector.style.display = '';
  if (faderPan) faderPan.style.display = '';
}

function clearMainView() {
  const mainWs = document.getElementById('main-workspace');
  if (!mainWs) return;

  if (activeViewComp) {
    activeViewComp.unmount?.();
    activeViewComp = null;
    const overlay = mainWs.querySelector('#view-overlay');
    if (overlay) overlay.remove();
  }
}

async function showViewOverlay(title, loadAndMountFn) {
  const gen = ++navGen;
  clearMainView();
  const mainWs = document.getElementById('main-workspace');
  const overlay = document.createElement('div');
  overlay.id = 'view-overlay';
  overlay.className = 'glass-panel';
  overlay.style.cssText = `
    flex:1; border-radius:10px; display:flex; flex-direction:column;
    overflow:hidden; min-height:0;
  `;
  overlay.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border-bottom:1px solid var(--border-subtle); flex-shrink:0;">
      <span style="font-weight:800; font-size:14px; color:#fff">${title}</span>
      <button id="btn-close-view" class="action-btn" style="font-size:11px">✕ Back to Console</button>
    </div>
    <div id="view-content" style="flex:1; overflow:auto; min-height:0;"></div>
  `;

  const inspector = document.getElementById('dsp-inspector');
  const faderPan = document.getElementById('fader-workspace');
  if (inspector) inspector.style.display = 'none';
  if (faderPan) faderPan.style.display = 'none';

  mainWs.appendChild(overlay);

  overlay.querySelector('#btn-close-view').addEventListener('click', () => {
    navGen += 1;
    clearMainView();
    restoreConsolePanels();
  });

  const contentEl = overlay.querySelector('#view-content');
  const comp = await loadAndMountFn(contentEl);
  if (gen !== navGen) {
    comp?.unmount?.();
    return;
  }
  activeViewComp = comp;
}

/** Close any overlay and restore the console — used by Connect Cancel etc. */
export function closeOverlayToConsole() {
  navGen += 1;
  clearMainView();
  restoreConsolePanels();
}

async function handleNavChange(key) {
  switch (key) {
    case 'home':
      clearMainView();
      const inspector = document.getElementById('dsp-inspector');
      const faderPan = document.getElementById('fader-workspace');
      if (inspector) inspector.style.display = '';
      if (faderPan) faderPan.style.display = '';
      break;

    case 'meters':
      await showViewOverlay('📊 METERS — ALL CHANNELS', async (el) => {
        if (!viewModuleCache.Meters) {
          viewModuleCache.Meters = await import('./components/meters/MetersView.js');
        }
        const comp = new viewModuleCache.Meters.MetersViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'effects':
      await showViewOverlay('🎛 FX RACK — 8 PROCESSOR SLOTS', async (el) => {
        if (!viewModuleCache.FXRack) {
          viewModuleCache.FXRack = await import('./components/fx/FXRackView.js');
        }
        const comp = new viewModuleCache.FXRack.FXRackViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'routing':
      await showViewOverlay('🔀 ROUTING MATRIX', async (el) => {
        if (!viewModuleCache.Routing) {
          viewModuleCache.Routing = await import('./components/routing/RoutingMatrix.js');
        }
        const comp = new viewModuleCache.Routing.RoutingMatrixComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'monitor':
      await showViewOverlay('🎧 MONITOR & TALKBACK', async (el) => {
        if (!viewModuleCache.Monitor) {
          viewModuleCache.Monitor = await import('./components/monitor/MonitorView.js');
        }
        const comp = new viewModuleCache.Monitor.MonitorViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'setup':
      await showViewOverlay('⚙️ CONSOLE SETUP & PREAMPS', async (el) => {
        if (!viewModuleCache.Setup) {
          viewModuleCache.Setup = await import('./components/setup/SetupView.js');
        }
        const comp = new viewModuleCache.Setup.SetupViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'library':
      await showViewOverlay('📚 X32 PRESET LIBRARY MANAGER', async (el) => {
        if (!viewModuleCache.Library) {
          viewModuleCache.Library = await import('./components/library/LibraryView.js');
        }
        const comp = new viewModuleCache.Library.LibraryViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'scenes':
      await showViewOverlay('🎬 SCENE & SNAPSHOT MANAGEMENT', async (el) => {
        if (!viewModuleCache.SceneManagement) {
          viewModuleCache.SceneManagement = await import('./components/routing/SceneManagementView.js');
        }
        const comp = new viewModuleCache.SceneManagement.SceneManagementView(el);
        comp.mount();
        return comp;
      });
      break;

    case 'utility':
      await showViewOverlay('CONNECT / SETUP', async (el) => {
        if (!viewModuleCache.Connect) {
          viewModuleCache.Connect = await import('./components/connect/ConnectDialog.js');
        }
        const comp = new viewModuleCache.Connect.ConnectDialogComponent({
          onClose: () => closeOverlayToConsole()
        });
        comp.mount(el);
        return comp;
      });
      break;

    case 'mute_grp':
      await showViewOverlay('🔇 MUTE GROUPS', async (el) => {
        if (!viewModuleCache.MuteGrp) {
          viewModuleCache.MuteGrp = await import('./components/mute_grp/MuteGroupView.js');
        }
        const comp = new viewModuleCache.MuteGrp.MuteGroupViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    case 'recorder':
      await showViewOverlay('⏺ USB RECORDER', async (el) => {
        if (!viewModuleCache.Recorder) {
          viewModuleCache.Recorder = await import('./components/recorder/RecorderView.js');
        }
        const comp = new viewModuleCache.Recorder.RecorderViewComponent(el);
        comp.mount(el);
        return comp;
      });
      break;

    default:
      await showViewOverlay(`⚙️ ${key.toUpperCase()}`, async (el) => {
        el.innerHTML = `<div style="padding:40px; color:var(--text-muted); font-size:14px;">Coming soon…</div>`;
        return { unmount: () => {} };
      });
  }
}

// ─── Percentage-Based Progressive Boot Sequence ──────────────────────────────
function updateLoadingProgress(percent, statusMsg) {
  const barFill = document.getElementById('loading-bar-fill');
  const percentText = document.getElementById('loading-percent-text');
  const statusText = document.getElementById('loading-status-msg');

  if (barFill) barFill.style.width = `${percent}%`;
  if (percentText) percentText.textContent = `${percent}%`;
  if (statusText) statusText.textContent = statusMsg;
}

const microtick = () => new Promise(resolve => Promise.resolve().then(resolve));

async function runProgressiveBootSequence() {
  console.log('🚀 X32 Edit Improved — Progressive Boot Started');

  // Hard safety fallback: remove splash screen after 300ms no matter what
  const safetyTimer = setTimeout(() => {
    const loadingScreen = document.getElementById('app-loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.add('fade-out');
      setTimeout(() => loadingScreen.remove(), 200);
    }
  }, 300);

  try {
    updateLoadingProgress(20, 'Initializing Mixer State Engine…');
    const modalEl = document.getElementById('modal-container');
    const scribbleModal = modalEl ? new ScribbleStripEditorModal(modalEl) : null;

    updateLoadingProgress(40, 'Mounting Header & SOF Controller…');
    const headerEl = document.getElementById('header-bar');
    if (headerEl) new HeaderBarComponent(headerEl).mount();

    const sofEl = document.getElementById('sof-bar');
    if (sofEl) new SOFControllerComponent(sofEl).mount();

    updateLoadingProgress(65, 'Building Fader Bank Workspace…');
    const faderEl = document.getElementById('fader-workspace');
    if (faderEl) {
      faderComp = new FaderBankComponent(faderEl, (ch) => scribbleModal?.open(ch));
      faderComp.mount();
    }

    updateLoadingProgress(85, 'Loading Interactive DSP Inspector…');
    const dspEl = document.getElementById('dsp-inspector');
    if (dspEl) {
      inspectorComp = new InspectorPanelComponent(dspEl);
      inspectorComp.mount();
    }

    updateLoadingProgress(95, 'Initializing Master Sidebar & Meters…');
    const sidebarEl = document.getElementById('right-sidebar');
    if (sidebarEl) new SidebarPanelComponent(sidebarEl, handleNavChange).mount();

    const footerEl = document.getElementById('footer-bar');
    if (footerEl) new FooterBarComponent(footerEl).mount();

    updateLoadingProgress(100, 'Console Engine Ready!');
    // Virtual simulator drives offline meters when in virtual mode
    if (mixerState.state.connectionMode === 'virtual') {
      simulator.start();
    } else {
      simulator.stop();
    }

    if (window.electronAPI) {
      window.electronAPI.onClearSolos(() => mixerState.clearAllSolos());
      window.electronAPI.onOpenConnect(() => handleNavChange('utility'));
      window.electronAPI.onMenuSaveScene(async () => {
        try {
          const { sceneManager } = await import('./core/sceneManager.js');
          const result = await sceneManager.exportCurrentScene(0);
          if (result?.canceled) return;
          if (result?.ok) {
            console.log('Scene saved', result.path || '(download)');
          } else {
            window.alert('Save Scene failed.');
          }
        } catch (err) {
          console.error('Save Scene failed:', err);
          window.alert(`Save Scene failed: ${err.message || err}`);
        }
      });
      window.electronAPI.onMenuLoadScene(async () => {
        try {
          const { sceneManager } = await import('./core/sceneManager.js');
          const result = await sceneManager.importSceneFromDialog();
          if (result?.canceled) return;
          if (!result?.ok) {
            window.alert(`Load Scene failed: ${result?.error || 'unknown'}`);
          }
        } catch (err) {
          console.error('Load Scene failed:', err);
          window.alert(`Load Scene failed: ${err.message || err}`);
        }
      });
      window.electronAPI.onRecallSnapshot(() => {
        import('./core/sceneManager.js').then(({ sceneManager }) => {
          const scenes = sceneManager.getScenes();
          const idx = scenes.findIndex((s) => s);
          if (idx >= 0) sceneManager.loadScene(idx);
          else console.warn('No saved scene slots to recall');
        }).catch((err) => console.error('Recall snapshot failed:', err));
      });
    }
  } catch (err) {
    console.error('⚠️ Boot warning (non-fatal):', err);
  } finally {
    clearTimeout(safetyTimer);
    const loadingScreen = document.getElementById('app-loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.add('fade-out');
      setTimeout(() => loadingScreen.remove(), 200);
    }
    console.log('✅ X32 Edit Improved — Boot Complete. Virtual Simulator Active.');
  }
}

// ─── Bootstrap Entry Point ───────────────────────────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runProgressiveBootSequence);
} else {
  runProgressiveBootSequence();
}
