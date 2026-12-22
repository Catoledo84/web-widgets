import { Combine, FieldKind, OperatorId } from "./core";

/**
 * Fixed English texts of the filter panel.
 * The developer can change the button, panel, Add filter, Apply and Remove all texts in Studio Pro.
 * The rest wait for the translations API, so they live in one place.
 */
export const texts = {
    close: "Close",
    activeFilters: "Active filters",
    editFilter: (filter: string): string => `Edit filter: ${filter}`,
    removeFilter: (filter: string): string => `Remove filter: ${filter}`,
    clearAll: "Clear all",
    condition: (n: number): string => `Condition ${n}`,
    where: "Where",
    field: "Field",
    operator: "Operator",
    value: "Value",
    from: "From",
    to: "To",
    select: "Select…",
    removeCondition: (n: number): string => `Remove condition ${n}`,
    combine: "Combine with previous conditions",
    combineLocked: (combine: Combine): string =>
        `Combined with ${combine === "or" ? "OR" : "AND"}, same for all conditions`,
    and: "And",
    or: "Or"
};

const OPERATOR_LABELS: Record<OperatorId, string> = {
    contains: "contains",
    startsWith: "starts with",
    endsWith: "ends with",
    equal: "equals",
    notEqual: "does not equal",
    greater: "greater than",
    greaterEqual: "greater than or equal to",
    smaller: "smaller than",
    smallerEqual: "smaller than or equal to",
    between: "between",
    empty: "is empty",
    notEmpty: "is not empty"
};

const OPERATOR_LABELS_BY_KIND: Partial<Record<FieldKind, Partial<Record<OperatorId, string>>>> = {
    date: {
        equal: "is",
        notEqual: "is not",
        greater: "is after",
        greaterEqual: "is on or after",
        smaller: "is before",
        smallerEqual: "is on or before"
    },
    boolean: { equal: "is" },
    enum: { equal: "is", notEqual: "is not" }
};

export function operatorLabel(kind: FieldKind, operator: OperatorId): string {
    return OPERATOR_LABELS_BY_KIND[kind]?.[operator] ?? OPERATOR_LABELS[operator];
}
