## ADDED Requirements

### Requirement: Dynamic filtering is opt-in

The Gallery SHALL expose a "Dynamic filtering" property group with an "Enable" property that defaults to No. When disabled, the Gallery SHALL render and behave exactly as before this change.

#### Scenario: Disabled by default

- **WHEN** an existing Gallery is opened after upgrading
- **THEN** no dynamic filtering UI SHALL render
- **AND** the Filters placeholder SHALL behave as before

#### Scenario: Properties hidden when disabled

- **WHEN** "Enable" is No in Studio Pro
- **THEN** all other dynamic filtering properties SHALL be hidden

#### Scenario: Missing attributes

- **WHEN** "Enable" is Yes and no filterable attribute is listed
- **THEN** Studio Pro SHALL report an error on the attribute list

### Requirement: Built-in bar with a Filters button

When enabled and the trigger is "Button above items", the Gallery SHALL render a bar above the items that contains a Filters button, even when the Filters placeholder is empty.

#### Scenario: Bar renders without placeholder content

- **WHEN** dynamic filtering is enabled and the Filters placeholder is empty
- **THEN** the bar with the Filters button SHALL render above the items

#### Scenario: Button state

- **WHEN** the panel is open
- **THEN** the button SHALL have `aria-expanded="true"` and `aria-controls` pointing at the panel
- **AND** WHEN rules are active the button SHALL show the number of active rules

### Requirement: Panel opens as popover or bottom sheet

The button SHALL open the filter panel as a non-modal popover on desktop and as a modal bottom sheet on phone width.

#### Scenario: Close and focus return

- **WHEN** the user presses Esc or closes the panel
- **THEN** focus SHALL return to the Filters button

#### Scenario: Phone sheet

- **WHEN** the container is phone width
- **THEN** focus SHALL be trapped in the sheet while it is open

### Requirement: Apply modes

The Gallery SHALL support "Apply changes" values Auto, Always Apply and Always live. In Auto, changes SHALL apply live on desktop and through an Apply button on phone.

#### Scenario: Rule without a value

- **WHEN** a rule has no value
- **THEN** it SHALL NOT change the result

#### Scenario: Apply button

- **WHEN** the mode requires Apply and the user edits rules
- **THEN** the items SHALL NOT change until the user activates Apply

### Requirement: Active filters as chips

While at least one rule is active the Gallery SHALL show one chip per rule and a "Clear all" control. When no rule is active neither SHALL render.

#### Scenario: Remove a chip

- **WHEN** the user activates a chip
- **THEN** that rule SHALL be removed and the items SHALL update
- **AND** focus SHALL move to the next chip, or to the Filters button if none remain

#### Scenario: Clear all

- **WHEN** the user activates "Clear all"
- **THEN** all dynamic rules SHALL be removed
- **AND** filter widgets in the Filters placeholder SHALL NOT be changed

### Requirement: Combines with existing filters

The dynamic filter SHALL be combined with filter widgets in the Filters placeholder using AND.

#### Scenario: Both active

- **WHEN** a placeholder filter and a dynamic rule are both active
- **THEN** only items matching both SHALL show

### Requirement: Open dynamic filter action

The Data Widgets module SHALL provide a JS action "Open dynamic filter" taking the target widget name. A Gallery with dynamic filtering enabled SHALL open its panel when the action targets its name.

#### Scenario: Developer button

- **WHEN** the trigger is "None" and the action runs with the Gallery's name
- **THEN** the panel SHALL open

#### Scenario: Unknown name

- **WHEN** the action runs with a name that matches no Gallery
- **THEN** nothing SHALL happen and no error SHALL be thrown

### Requirement: Personalization

When "Store filters" is enabled, the dynamic rules SHALL be stored and restored with the existing Personalization settings.

#### Scenario: Restore

- **WHEN** the Gallery loads with stored rules
- **THEN** the items SHALL be filtered and the chips and badge SHALL show those rules

#### Scenario: Removed attribute

- **WHEN** a stored rule references an attribute no longer listed
- **THEN** that rule SHALL be ignored

### Requirement: Header label

The Gallery header section SHALL render the configured "Filter section" text as its accessible name.

#### Scenario: Label present

- **WHEN** the header renders
- **WHEN** a "Filter section" text is configured
- **THEN** the `section` SHALL have it as `aria-label`

#### Scenario: No label configured

- **WHEN** no "Filter section" text is configured
- **THEN** the `section` SHALL have no `aria-label`
