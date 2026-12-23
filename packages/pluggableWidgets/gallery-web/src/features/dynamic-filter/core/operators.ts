import { FieldKind, OperatorId } from "./types";

const OPERATORS: Record<FieldKind, OperatorId[]> = {
    string: ["contains", "startsWith", "endsWith", "equal", "notEqual", "empty", "notEmpty"],
    number: ["equal", "notEqual", "greater", "greaterEqual", "smaller", "smallerEqual", "between", "empty", "notEmpty"],
    date: ["equal", "notEqual", "greater", "greaterEqual", "smaller", "smallerEqual", "between", "empty", "notEmpty"],
    boolean: ["equal"],
    enum: ["equal", "notEqual", "empty", "notEmpty"]
};

const DEFAULT_OPERATOR: Record<FieldKind, OperatorId> = {
    string: "contains",
    number: "equal",
    date: "equal",
    boolean: "equal",
    enum: "equal"
};

export function operatorsFor(kind: FieldKind): readonly OperatorId[] {
    return OPERATORS[kind];
}

export function defaultOperator(kind: FieldKind): OperatorId {
    return DEFAULT_OPERATOR[kind];
}

export function isOperatorOf(kind: FieldKind, operator: string): operator is OperatorId {
    return (OPERATORS[kind] as readonly string[]).includes(operator);
}

/** How many values the operator needs: none, one, or two (between). */
export function valueCount(operator: OperatorId): 0 | 1 | 2 {
    if (operator === "empty" || operator === "notEmpty") {
        return 0;
    }

    return operator === "between" ? 2 : 1;
}
