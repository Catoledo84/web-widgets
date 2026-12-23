## Context

- `GalleryHeader.tsx` returns `null` when the Filters placeholder is empty, so a Gallery has no UI of its own. Filter widgets connect through `FilterAPI.Provider`, which exists only inside that header.
- `GalleryWidget.tsx` renders `TopBar` (pagination, selection counter), `Header`, `RefreshStatus`, `Content`, `EmptyPlaceholder`, `Footer`.
- Data Grid 2 has no condition-row UI in the repo today. The only implementation is the design prototype (`Catoledo84/Inline-dynamic-filtering`) and the WC-3152 spike. Reusable pieces that do exist: `@mendix/filter-commons` (`condition-utils.ts`), `@mendix/widget-plugin-filtering` (context, input stores, `filter-selector` operator dropdown) and `@mendix/widget-plugin-dropdown-filter` stores.
- `Reset_All_Filters` reaches a widget through a global event bus (`window["com.mendix.widgets.web.plugin.externalEvents"]`) keyed by the widget's Mendix name. The Gallery subscribes in `useGalleryJSActions.ts`.
- Design source: `Projects/Gallery/Dynamic filtering/ideas` and `notes` (kept outside the repo).

## Goals / Non-Goals

**Goals:**

- Opt-in dynamic filtering on Gallery with a built-in button above the items.
- A condition-row panel that is not tied to Gallery, so Data Grid 2 can reuse it.
- Zero behaviour change when the feature is off.
- Four independently mergeable phases.

**Non-Goals:**

- A filter panel elsewhere on the page (sidebar). It needs a new cross-widget connection and is parked.
- Mixed AND/OR with brackets or nested groups.
- Facet value counts, saved presets, token search and "filter by this" from an item.
- Migrating Data Grid 2 to the shared component (follow-up under WC-3644).
- Replacing the existing filter widgets or the sort dropdown.

## Decisions

### 1. Built-in bar above the items, off by default

`GalleryHeader` keeps rendering the Filters placeholder as today. A new `DynamicFilterBar` renders above the items only when enabled. The bar is separate from the placeholder, so it works when the placeholder is empty and does not move developer content.

**Why:** a Gallery has no other predictable place, and the bar is chrome the widget owns.
**Alternatives:** floating button (can cover content, kept as a later trigger option); developer button plus action only (kept as trigger "None"); a "Dynamic filter" widget in the placeholder (works today but is hard to discover, and a sidebar placement is impossible because of the context limit).

### 2. Declared filterable attributes

The developer lists attributes in a new property list (attribute and label). **Why:** with no columns, the widget cannot infer what is filterable or how to label it.

**Decided in phase 1:** v1 does not let the developer restrict operators per attribute. End users get every operator that is valid for the attribute's type. **Why:** the valid operators depend on the type (text, number, date, enum), so a single XML enumeration cannot express them, and DG2's "Available operators" checkboxes are still being designed (see the DG2 properties page). Add it later together with DG2 so both use the same properties. Attribute types in v1: String, AutoNumber, Boolean, DateTime, Decimal, Enum, Integer, Long. Associations are not offered.

### 3. One shared component in `@mendix/widget-plugin-filtering`

Put a MobX store (`DynamicFilterStore`), a controller and the React panel under `packages/shared/widget-plugin-filtering/src/dynamic-filter/`. The store takes a list of field descriptors and produces one `FilterCondition` using `filter-commons`. Gallery wires it to its datasource through its existing filter API.

**Why:** the panel is the part DG2 will reuse. The entry point (button vs column icon) stays in each widget.
**Alternative:** a new package. Rejected for now to avoid adding a workspace package. We can extract later if DG2 needs it.
**Alternative:** build inside `gallery-web` first and extract later. Rejected, since extraction later is costly and the prototype and DG2 POC already show the shape.

**Alignment with WC-3152 / WC-2875 (checked 2026-12-21, task 0.1):** the spike's POC code is not in this repo, so the comparison is against the DG2 design page "Inline filtering, with dynamic filter, in DG2" (Confluence FD, child page "Properties and developer experience") and the WC-3152 comments. Findings:

- **DG2 filters per column.** Each column has its own list of condition rows (operator and value, no field picker), its own AND/OR choice, and a "max filter rows per column" setting. Gallery has one list of rows where each row also picks a field.
- **Consequence for the shared API:** the reusable unit is the **rule list for a given set of fields**. Gallery passes all declared fields and shows the field picker. DG2 passes a single field and hides the picker. So the field picker is optional (a single-field list has no picker), and the store takes a `maxRules` limit (Gallery: unlimited).
- **The one-AND-or-OR decision matches DG2**, which also has one logic choice per list. No conflict.
- **Shared with DG2 properties:** "Available operators" (checkboxes) and "Apply filter on" (typing vs button, with button style and label). Phase 1 uses the same wording where it can (Apply changes: Auto / Always Apply / Always live).
- **Open points from WC-3152 that still apply:** live vs Apply, popup vs header rows (we chose popover and sheet), translatable labels (all texts are properties), keyboard navigation and aria-labels.
- **Not verified:** the POC's code. Whoever owns WC-3644 should confirm the field descriptor and condition output shapes before phase 3 (task 0.2).

**Decided in phase 3:** the builder is built inside `gallery-web` (`features/dynamic-filter/core/`), not in the shared package. **Why:** DG2 alignment is out of scope for now, and a shared package would add a build step for every change. The core imports no Gallery code (a test enforces it), so moving it later is a file move.

**How it connects:** the model is one more input of the Gallery's `CombinedFilter`, added only when dynamic filtering is enabled. The combined filter joins all inputs with AND, which gives "dynamic filter AND placeholder filters" without extra code. Its rule state travels in the filter `meta` string, so rules come back when the page is revisited without parsing conditions back into rules.

**Edited and applied copies:** the panel edits one copy of the rules, and the applied copy filters the data. Live mode keeps them equal, and Apply copies one to the other. Free text waits 300 ms after typing stops. Choices from a list, operators, fields, adding and removing apply at once. Clear all always applies at once.

**Value rules:** a rule filters nothing until its value is valid. Number text is read with the attribute's own formatter (so a decimal comma works). Dates are whole days: "is" matches the day, "after" starts the next day, "between" includes both days. Boolean and choice attributes offer their values. Text operators are case as the database defines them.

**Decided after phase 3:** the styles of the bar, panel and rule rows live in the widget (`src/ui/DynamicFilter.scss`, imported by `Gallery.tsx`), not in the Data Widgets module theme source. **Why:** the build extracts them into the widget `.mpk`, so a developer needs no theme change, and the module does not have to be updated alongside the widget. They only use CSS variables with fallbacks. **Cost:** the other Gallery styles stay in the module, so the Gallery's CSS is now in two places. To be confirmed with the team, together with whether the module's design properties should reach these styles.

### 4. One AND-or-OR choice for all rules

The combine control is editable on rule 2 and shown disabled, with the same value, from rule 3 on. Developer property **Combine rules**: "AND or OR" / "AND only". The output is `and(...)` or `or(...)` of the rules. **Why:** mixed AND/OR needs brackets and users cannot predict the result. This is the 2026-11-16 decision.

### 5. Apply modes

**Apply changes**: Auto (live on desktop, Apply on phone) / Always Apply / Always live. Rules with no value filter nothing. **Why:** live is fast to use on desktop, and phones need a stable sheet with a "Show N results" button.

### 6. Panel presentation

Non-modal popover on desktop (disclosure button with `aria-expanded` and `aria-controls`). Modal bottom sheet on phone (focus trap, Esc closes, focus returns to the button). **Decided in phase 2:** phone mode uses the Gallery's own breakpoint (`LayoutService.breakpoint`, viewport under 768px), the same one that sets the number of columns. **Why:** it is already observable and tested, and it keeps the panel consistent with the card layout. The cost is that a Gallery in a narrow sidebar on a wide screen still gets the popover. Container-width detection (`ResizeObserver` on the bar) is a possible follow-up.

The bar also renders when the trigger is None, without a button, so the Open action has somewhere to open the panel. Escape is handled at document level while the panel is open, because on desktop focus stays on the button, and with the action focus can be anywhere. When the panel closes, focus returns to the element that was focused when it opened.

### 7. Open dynamic filter action

Add `Open_Dynamic_Filter(targetName)` to the Data Widgets module. It emits `"open.filter"` on the target's channel, and the Gallery subscribes next to its existing handlers in `useGalleryJSActions.ts`. A wrong name does nothing, because `emit` ignores channels with no listener. We document that.

### 8. Combining with existing filters

The new filter is one more condition combined with filter widgets already in the placeholder using AND. **Clear all** clears only the dynamic filter. **Reset All Filters** clears everything. This is a proposed default for the open question and is easy to change.

### 9. Personalization

Stored through `features/settings-storage` with a versioned payload for the rules. On load, restored rules must produce chips and the badge count, so the user always sees why the list is filtered. Stored attributes that no longer exist are dropped silently.

### 10. Accessibility checklist

- Fix the missing `aria-label` on the header section.
- Filters button is a disclosure. Chips are real buttons named "Remove filter: Category is Shoes or Bags". After removal, focus moves to the next chip, else to the Filters button.
- Result count in a debounced polite live region (behind a developer toggle because it can need a count query).
- Checkbox lists use `fieldset` and `legend`. Range inputs are two labelled inputs.
- Disabled combine dropdowns are named "Combined with OR, same for all rules" and explain why.
- Targets at least 24×24 (aim for 44 on touch). All texts are developer-editable.

## Risks / Trade-offs

- **Shared API may not match the DG2 POC** → phase 3 begins with an alignment check against WC-3152, and the store takes plain field descriptors so DG2 can adapt.
- **Scope is large** → four phases, with the feature off by default so each can ship without behaviour change.
- **Extra count query for the result count** → behind a developer toggle.
- **Association and enum attributes need option lists** → v1 supports string, number, date/time, boolean and enum. Associations are deferred unless the POC already covers them.
- **Studio Pro property list needs generated typings and `editorConfig` changes** → handled in phase 1.
- **Name collisions for the Open action** → documented; mirrors the existing action.
- **Translations API for button labels** → all texts are editable properties now, so the later API change is small.

## Open Questions

- Does DG2 want this exact component, and who owns the shared API (WC-3644)?
- Should "Clear all" also clear placeholder filter widgets? (Proposed: no.)
- Is the result count worth the query cost as a toggle, and should it default to off?
- Should sorting move into the same bar later?
- Is the "Add filter" action from inside an item feasible? (Not in this change.)
