## 0. Alignment (before phase 3, can run in parallel with phases 1 and 2)

- [x] 0.1 Read the WC-3152 POC code and the Confluence page "Inline filtering with dynamic filter in DG2". Compare its field and operator model and condition output with `design.md` decision 3. Record differences in `design.md`.
- [-] 0.2 Skipped for now: DG2 alignment is out of scope. Gallery is built first; the panel stays reusable by keeping it free of Gallery imports.
- [ ] 0.3 Decide the open questions in `design.md` (Clear all scope, result count toggle).

## 1. Phase 1: properties and editor

- [x] 1.1 Add the "Dynamic filtering" property group to `src/Gallery.xml` (enable, filterable attributes list with attribute and label, trigger, button position, apply mode, combine rules, result count toggle, texts). Per-attribute allowed operators, panel type and active-filter display are not properties in v1 (see `design.md` decisions 2, 6 and 10).
- [x] 1.2 Regenerate typings and confirm `typings/GalleryProps.d.ts` updates
- [x] 1.3 `Gallery.editorConfig.ts`: hide properties when disabled or when the trigger is None, add checks (no attributes, duplicate attributes, empty attribute, both Filters placeholder and dynamic filtering in use as a warning)
- [x] 1.4 `Gallery.editorPreview.tsx` and `getPreview`: show the bar with a Filters button when enabled
- [x] 1.5 Unit tests for `getProperties`, `check` and `getPreview` (`src/__tests__/Gallery.editorConfig.spec.ts`)
- [ ] 1.6 Verify an upgraded existing app behaves the same (feature off). Automated part done: existing 148 tests pass unchanged and the build succeeds. Still to do: open an existing app in Studio Pro with the built `.mpk`.

## 2. Phase 2: button, panel shell and action

- [x] 2.1 Add `DynamicFilterBar` and render it in `GalleryWidget.tsx` only when enabled. The filter providers are not needed by the shell and are added in phase 3 (task 3.6).
- [x] 2.2 Fix the header `aria-label` in `GalleryHeader.tsx`
- [x] 2.3 Filters button with `aria-expanded` and `aria-controls`
- [x] 2.4 Panel shell: popover on desktop, bottom sheet on phone, Esc and focus return, focus trap on phone. Phone is the Gallery's own viewport breakpoint (under 768px); container-width behaviour is deferred (see `design.md` decision 6).
- [x] 2.5 Add `Open_Dynamic_Filter` JS action to `packages/modules/data-widgets`, add the event name in `widget-plugin-external-events`, and subscribe in `useGalleryJSActions.ts`
- [x] 2.6 Unit tests: bar renders with an empty placeholder, panel open and close, focus handling, action opens the panel, unknown name is a no-op
- [ ] 2.7 Data Widgets module changelog and version

## 3. Phase 3: condition builder

The builder lives in `gallery-web/src/features/dynamic-filter/core/` and imports nothing from the rest of the Gallery (checked by a test). Moving it to a shared package later is a file move.

- [x] 3.1 Field descriptor, rule and operator types (`core/types.ts`, `core/operators.ts`)
- [x] 3.2 `DynamicFilterModel`: rules, add, remove, set field, operator, value, one combine choice, edited and applied copies, serialize and restore (`core/DynamicFilterModel.ts`)
- [x] 3.3 Rule to `FilterCondition` mapping per type (string, number, date, boolean, enum), written in `core/conditions.ts` because the existing mapping in `widget-plugin-filtering` is private
- [x] 3.4 Operator lists per type and their labels (`core/operators.ts`, `texts.ts`). The operator naming clean-up is not needed without DG2.
- [x] 3.5 React panel: condition rows, Add condition, combine control (editable on rule 2, disabled after), Apply and Clear all
- [x] 3.6 Wire the model to the Gallery filter pipeline as one more `CombinedFilter` input (only when enabled), so it combines with placeholder filters using AND
- [x] 3.7 Unit and integration tests: mapping, model, persistence round trip, unknown fields, the panel through the real filter pipeline
- [x] 3.8 Check the core imports no Gallery code (`core/__tests__/boundary.spec.ts`)

## 4. Phase 4: chips, accessibility, persistence

- [ ] 4.1 Chips row with Clear all, shown only while rules are active; chips as buttons with full accessible names; focus handling after removal
- [ ] 4.2 Count badge on the button
- [ ] 4.3 Result count in a debounced polite live region, behind the developer toggle
- [ ] 4.4 `fieldset` and `legend` for checkbox lists, labelled range inputs, disabled combine names and tooltips, target sizes
- [ ] 4.5 Personalization: store and restore rules through `features/settings-storage` with a version field; restored rules show as chips
- [ ] 4.6 Run the `pdes-accessibility-review` checks and a keyboard-only pass on desktop and phone width
- [ ] 4.7 Unit tests for chips, persistence and live region

## 5. Verification and release

- [ ] 5.1 `pnpm --filter @mendix/gallery-web run lint`, `test`, and build
- [ ] 5.2 Component tests in `component-tests/` for bar, panel and chips
- [ ] 5.3 Update the test project (`mendix:edit-test-project`) and add Playwright e2e specs in `e2e/` (`mendix:e2e-spec`)
- [ ] 5.4 Build the `.mpk` and test in Studio Pro: property tab, preview, errors, upgrade of an existing app
- [ ] 5.5 `CHANGELOG.md` entry under Unreleased and a minor version bump in `package.json`
- [ ] 5.6 Update the mx-docs page for Gallery (`audit-docs`) once released
- [ ] 5.7 Open the PR from the fork branch (never push to main)
