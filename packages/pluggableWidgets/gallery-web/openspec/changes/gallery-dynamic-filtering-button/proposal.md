## Why

A Gallery has no columns and, unless the developer fills the Filters placeholder, no header at all. End users therefore cannot build their own filters on a Gallery, while Data Grid 2 is getting inline dynamic filtering (spike WC-3152, epic WC-2875, V1 WC-3644). Gallery users need the same capability, adapted to a layout the widget does not control. See CD-1045.

## What Changes

- Add an opt-in **Dynamic filtering** group to the Gallery properties. When disabled (default) the Gallery behaves exactly as today.
- When enabled, the Gallery renders a slim **built-in bar above the items** with a **Filters** button (with an active-count badge) and, while filtering, a row of **chips** with **Clear all**.
- The button opens a **panel** (popover on desktop, bottom sheet on phone) with **condition rows** (Field · Operator · Value). One AND-or-OR choice applies to all rules.
- The developer lists the **filterable attributes** (attribute, label, allowed operators, default operator) because a Gallery has no columns to infer them from.
- New JS action **Open dynamic filter** (Data Widgets module) so a developer can open the panel from their own button, following the `Reset_All_Filters` pattern. Trigger options: built-in button / none.
- The panel is built as a **shared, widget-agnostic component** (a store plus a React view) in `@mendix/widget-plugin-filtering`, so Data Grid 2 can adopt it later. It builds on `@mendix/filter-commons` conditions.
- Filters can be stored through the existing **Personalization** (`settings-storage`).
- Fix the header's `aria-label` that is never rendered.

Delivered in four phases, each one mergeable on its own:

1. XML properties, typings, `editorConfig`, `editorPreview`.
2. Built-in button, panel shell, **Open dynamic filter** action.
3. Condition builder as a shared component, wired to the data source.
4. Chips, Clear all, count badge, accessibility, Personalization.

## Capabilities

### New Capabilities

- `gallery-dynamic-filtering`: how the Gallery enables, shows, opens, applies, summarises, stores and clears user-built filters.
- `dynamic-filter-panel`: the reusable condition-row panel (rules, operators per attribute type, one combine choice, apply modes) and its filter-condition output, independent of Gallery.

### Modified Capabilities

<!-- none: existing Gallery specs (pagination, selection, refresh) are untouched -->

## Impact

- **Files (gallery-web)**: `src/Gallery.xml`, `src/Gallery.editorConfig.ts`, `src/Gallery.editorPreview.tsx`, `typings/GalleryProps.d.ts` (generated), `src/components/GalleryHeader.tsx`, `src/components/GalleryWidget.tsx`, new `src/features/dynamic-filtering/*`, `src/model/*` wiring, `src/helpers/useGalleryJSActions.ts`, `src/features/settings-storage/*`, `CHANGELOG.md`, `package.json` (minor bump), `e2e/`, `component-tests/`.
- **Files (shared)**: new code in `packages/shared/widget-plugin-filtering` (store, controller, React component) and small additions to `packages/shared/filter-commons`; new event name in `packages/shared/widget-plugin-external-events`.
- **Data Widgets module**: new `Open_Dynamic_Filter` JS action (module version bump and changelog).
- **Behaviour**: none for existing apps, because the feature is off by default. Existing filter widgets in the Filters placeholder keep working and combine with the new filter using AND.
- **API / XML**: new properties and one new JS action (minor version).
- **Dependencies**: none added.
- **Accessibility**: new interactive UI. It must meet the checklist in `design.md`.
- **Related**: CD-1045 (this work), WC-3152 / WC-2875 / WC-3644 (DG2 dynamic filter).
