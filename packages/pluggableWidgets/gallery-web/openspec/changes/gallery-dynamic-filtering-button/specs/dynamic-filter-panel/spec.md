## ADDED Requirements

### Requirement: Widget-agnostic panel

The panel SHALL live in `@mendix/widget-plugin-filtering`, take plain field descriptors (id, label, type, allowed operators, default operator) and SHALL NOT import from `gallery-web` or `datagrid-web`.

#### Scenario: Reuse

- **WHEN** another widget supplies field descriptors and a way to apply a condition
- **THEN** it SHALL be able to render the panel without Gallery code

### Requirement: Condition rows

The panel SHALL show one row per rule with a field, an operator and a value. Users SHALL be able to add and remove rows.

#### Scenario: Add a rule

- **WHEN** the user activates "Add condition"
- **THEN** a new row SHALL be added with the default field and operator, and no value

#### Scenario: Operators follow the field type

- **WHEN** the user picks a field
- **THEN** the operator list SHALL contain only operators valid for its type
- **AND** the field descriptor MAY carry a restricted operator list, which the panel SHALL honour when present

### Requirement: One combine choice

The panel SHALL use one AND-or-OR choice for all rules. It SHALL be editable on rule 2 and disabled, with the same value, on later rules. When the developer allows only AND, it SHALL be disabled on every rule.

#### Scenario: Change rule 2

- **WHEN** the user changes the combine choice on rule 2
- **THEN** all rules SHALL use the new value, including rules added later

### Requirement: Single condition output

The panel SHALL expose the active rules as one `FilterCondition`, built with `@mendix/filter-commons`, as `and(...)` or `or(...)` of rule conditions, and `undefined` when no rule is active.

#### Scenario: No active rule

- **WHEN** all rules lack a value
- **THEN** the output SHALL be `undefined`

#### Scenario: Two rules combined with OR

- **WHEN** two rules have values and the choice is OR
- **THEN** the output SHALL be an `or` condition of the two rule conditions

### Requirement: Serializable state

The panel state SHALL serialize to and restore from a versioned plain object.

#### Scenario: Round trip

- **WHEN** state is serialized and restored
- **THEN** the resulting condition SHALL equal the original

#### Scenario: Unknown field

- **WHEN** restored state references an unknown field
- **THEN** that rule SHALL be dropped

### Requirement: Keyboard and screen reader support

All controls SHALL be reachable by keyboard in a logical order. Each rule row SHALL be a labelled group. Disabled combine controls SHALL expose a name that says the value is shared by all rules.

#### Scenario: Tab order

- **WHEN** the user tabs through a row
- **THEN** focus SHALL move field, operator, value, remove, in that order
