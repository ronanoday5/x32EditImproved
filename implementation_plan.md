# Implementation Plan: Sidebar Feature Views

The goal is to implement, expand, and polish **all** of the feature views corresponding to the sidebar navigation items: **METERS**, **ROUTING**, **SETUP**, **LIBRARY**, **EFFECTS**, **MONITOR**, **RECORDER**, **MUTE GROUPS**, and **UTILITY**. 

Currently, some of these views exist as rudimentary implementations or stubs in the `src/components` directory. We will use a multi-agent approach to significantly speed up the development process, upgrading the existing stubs and building the missing components in parallel to achieve a high-fidelity, production-ready UI for all of them.

## User Review Required

Please review the two multi-agent execution options below and let me know which one you prefer to proceed with.

## Open Questions
- Since we are upgrading all views, do you have any specific requirements for how the **LIBRARY** view handles the newly implemented `.scn` file format (e.g., immediate loading vs. just parsing details)?
- For the **RECORDER** view, do you want standard transport controls (Play/Stop/Record) along with left/right master meters?

---

## Proposed Changes

We will systematically build or upgrade the following components and update `main.js` to serve them seamlessly.

### [MODIFY/NEW] Feature Components

1. **METERS** (`src/components/meters/MetersView.js`)
   - Upgrade the current basic meter bars to high-fidelity SVG/Canvas meters with accurate dB scales, peak hold indicators, and clipping alerts.
2. **ROUTING** (`src/components/routing/RoutingMatrix.js`)
   - Expand the matrix to handle 32x16 patchbay assignments with a clear, interactive grid (Inputs, Outputs, Card, AES50).
3. **SETUP** (`src/components/setup/SetupView.js`) - *[NEW]*
   - Create a comprehensive tabbed interface for Global, Network, GUI Prefs, and Audio configuration.
4. **LIBRARY** (`src/components/library/LibraryView.js`) - *[NEW]*
   - Create a split-pane layout for Scene Management: list of saved `.scn` scenes on the left, and Scene details/metadata on the right.
5. **EFFECTS** (`src/components/fx/FXRackView.js`)
   - Polish the 8-processor FX rack UI, adding specific controls for reverbs, delays, and EQs rather than just empty slots.
6. **MONITOR** (`src/components/monitor/MonitorView.js`)
   - Upgrade the talkback and monitor section with clear source selection routing and level controls.
7. **RECORDER** (`src/components/recorder/RecorderView.js`) - *[NEW]*
   - Create a transport control UI (Play, Stop, Record, FF, RW) with a large timecode display and dedicated L/R recording meters.
8. **MUTE GROUPS** (`src/components/mute_grp/MuteGroupView.js`) - *[NEW]*
   - Extract the inline mute group HTML from `main.js` into a dedicated component. Enhance the UI to assign and toggle the 6 mute groups across channels.
9. **UTILITY** (`src/components/connect/ConnectDialog.js`)
   - Refine the connection utility screen for IP/Network device discovery and offline mode toggling.

### [MODIFY] [main.js](file:///Users/ronangarrettoday/Desktop/Applications/x32 Edit improved/src/main.js)
- Update `handleNavChange` to asynchronously import and mount these new/upgraded components when their respective sidebar tabs are clicked.

---

## Execution Options (Choose One)

### Option 1: Maximum Parallelization (Domain-Specific Agents)
We will invoke 3 specialized subagents working in parallel, grouped by their feature domains.
- **Agent A (Routing & Signal)**: Upgrades `MetersView.js`, `RoutingMatrix.js`, and `MonitorView.js`.
- **Agent B (System & Operations)**: Builds `SetupView.js`, `LibraryView.js`, and `ConnectDialog.js`.
- **Agent C (Mix & Processing)**: Builds/upgrades `FXRackView.js`, `RecorderView.js`, and `MuteGroupView.js`.
- **Main Agent (Me)**: Acts as the orchestrator. Once all agents complete their tasks, I will wire them up in `main.js` and verify the build.
- **Pros:** Fast development time; grouping by domain gives each agent necessary context.
- **Cons:** High concurrent file activity, though they operate in separate directories.

### Option 2: Sequential Phased Rollout (Iterative Execution)
We will invoke subagents sequentially in 3 distinct phases, ensuring one phase is fully integrated and tested before moving to the next.
- **Phase 1**: Agent builds/upgrades the core mix views: `Meters`, `Mute Groups`, `Effects`. (Main Agent integrates).
- **Phase 2**: Agent builds/upgrades the routing/I-O views: `Routing`, `Monitor`, `Recorder`. (Main Agent integrates).
- **Phase 3**: Agent builds/upgrades the system views: `Setup`, `Library`, `Utility`. (Main Agent integrates).
- **Pros:** Extremely safe execution with zero file contention; easier to review changes incrementally.
- **Cons:** Slower overall execution time than Option 1 due to sequential integration.

---

## Verification Plan

### Automated Tests
- Once the agents complete their tasks (or after each phase in Option 2), I will run the build script (`node scripts/build-clean.js`) to ensure there are no syntax or bundling errors.

### Manual Verification
- After successful compilation, I will instruct you to open the app, click through all 9 tabs in the sidebar, and verify that the new UIs render correctly and match the aesthetic of the rest of the application.
