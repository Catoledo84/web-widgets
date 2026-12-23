import type { Big } from "big.js";
import { AttributeMetaData } from "mendix";

/** What kind of control and operators a field gets. */
export type FieldKind = "string" | "number" | "date" | "boolean" | "enum";

export type OperatorId =
    | "contains"
    | "startsWith"
    | "endsWith"
    | "equal"
    | "notEqual"
    | "greater"
    | "greaterEqual"
    | "smaller"
    | "smallerEqual"
    | "between"
    | "empty"
    | "notEmpty";

export interface FieldOption {
    /** Raw value used in the filter condition. */
    value: string;
    /** Text shown to the end user. */
    caption: string;
}

/** An attribute the end user can filter on. */
export interface FilterField {
    /** Stable key, the attribute id. */
    id: string;
    label: string;
    kind: FieldKind;
    attribute: Pick<AttributeMetaData, "id" | "type" | "filterable">;
    /** Choices for boolean and enum fields. */
    options?: FieldOption[];
    /** Locale aware number parsing, required for number fields. Returns `undefined` for text that is not a number. */
    parseNumber?: (text: string) => Big | undefined;
}

/** One condition row. Values are kept as the text the user typed or picked. */
export interface Rule {
    id: string;
    fieldId: string;
    operator: OperatorId;
    value: string;
    /** Second value, used by "between" only. */
    valueTo: string;
}

export type Combine = "and" | "or";

/** Whether the end user may choose between AND and OR, or only AND is used. */
export type CombineMode = "andOr" | "and";

export const STATE_VERSION = 1;

/** Rule state as stored by Personalization and kept in the filter meta. */
export interface PersistedState {
    v: typeof STATE_VERSION;
    combine: Combine;
    rules: Array<{ field: string; operator: OperatorId; value: string; valueTo: string }>;
}
