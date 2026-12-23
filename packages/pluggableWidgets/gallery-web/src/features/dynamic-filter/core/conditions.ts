import type { Big } from "big.js";
import { FilterCondition } from "mendix/filters";
import {
    and,
    attribute as attributeExp,
    contains,
    empty,
    endsWith,
    equals,
    greaterThan,
    greaterThanOrEqual,
    lessThan,
    lessThanOrEqual,
    literal,
    notEqual,
    or,
    startsWith
} from "mendix/filters/builders";
import { isOperatorOf } from "./operators";
import { Combine, FilterField, Rule } from "./types";

type AttrExp = ReturnType<typeof attributeExp>;
type Literal = Parameters<typeof literal>[0];

const COMPARE = {
    equal: equals,
    notEqual,
    greater: greaterThan,
    greaterEqual: greaterThanOrEqual,
    smaller: lessThan,
    smallerEqual: lessThanOrEqual
} as const;

const TEXT = { contains, startsWith, endsWith } as const;

/** Turns one rule into a filter condition, or `undefined` when the rule does not filter anything (yet). */
export function ruleCondition(field: FilterField, rule: Rule): FilterCondition | undefined {
    if (!field.attribute.filterable || !isOperatorOf(field.kind, rule.operator)) {
        return undefined;
    }

    const attr = attributeExp(field.attribute.id);

    if (rule.operator === "empty") {
        return field.kind === "string" ? or(equals(attr, empty()), equals(attr, literal(""))) : equals(attr, empty());
    }

    if (rule.operator === "notEmpty") {
        return field.kind === "string"
            ? and(notEqual(attr, empty()), notEqual(attr, literal("")))
            : notEqual(attr, empty());
    }

    switch (field.kind) {
        case "string":
            return stringCondition(attr, rule);
        case "number":
            return numberCondition(attr, field, rule);
        case "date":
            return dateCondition(attr, rule);
        case "boolean":
            return booleanCondition(attr, rule);
        case "enum":
            return enumCondition(attr, field, rule);
    }
}

/** Combines rule conditions with one AND or OR. Rules that do not filter are ignored. */
export function combineConditions(
    conditions: Array<FilterCondition | undefined>,
    combine: Combine
): FilterCondition | undefined {
    const active = conditions.filter((cond): cond is FilterCondition => cond !== undefined);

    if (active.length === 0) {
        return undefined;
    }

    if (active.length === 1) {
        return active[0];
    }

    return combine === "or" ? or(...active) : and(...active);
}

function stringCondition(attr: AttrExp, rule: Rule): FilterCondition | undefined {
    if (!rule.value) {
        return undefined;
    }

    const arg = literal(rule.value);

    switch (rule.operator) {
        case "contains":
        case "startsWith":
        case "endsWith":
            return TEXT[rule.operator](attr, arg);
        case "equal":
        case "notEqual":
            return COMPARE[rule.operator](attr, arg);
        default:
            return undefined;
    }
}

function numberCondition(attr: AttrExp, field: FilterField, rule: Rule): FilterCondition | undefined {
    const from = parseNumber(field, rule.value);
    if (from === undefined) {
        return undefined;
    }

    if (rule.operator === "between") {
        const to = parseNumber(field, rule.valueTo);
        return to === undefined
            ? undefined
            : and(greaterThanOrEqual(attr, literal(from as Literal)), lessThanOrEqual(attr, literal(to as Literal)));
    }

    return isCompare(rule.operator) ? COMPARE[rule.operator](attr, literal(from as Literal)) : undefined;
}

function parseNumber(field: FilterField, text: string): Big | undefined {
    return text.trim() && field.parseNumber ? field.parseNumber(text) : undefined;
}

/**
 * Date rules work on whole days. "Is" matches the whole day, "after" starts on the next day,
 * "on or before" ends with the day, and "between" includes both days.
 */
function dateCondition(attr: AttrExp, rule: Rule): FilterCondition | undefined {
    const day = parseDay(rule.value);
    if (!day) {
        return undefined;
    }

    const start = literal(day.start);
    const next = literal(day.next);

    switch (rule.operator) {
        case "equal":
            return and(greaterThanOrEqual(attr, start), lessThan(attr, next));
        case "notEqual":
            return or(lessThan(attr, start), greaterThanOrEqual(attr, next));
        case "greater":
            return greaterThanOrEqual(attr, next);
        case "greaterEqual":
            return greaterThanOrEqual(attr, start);
        case "smaller":
            return lessThan(attr, start);
        case "smallerEqual":
            return lessThan(attr, next);
        case "between": {
            const end = parseDay(rule.valueTo);
            return end ? and(greaterThanOrEqual(attr, start), lessThan(attr, literal(end.next))) : undefined;
        }
        default:
            return undefined;
    }
}

/** Reads `YYYY-MM-DD` as a local day. */
export function parseDay(text: string): { start: Date; next: Date } | undefined {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) {
        return undefined;
    }

    const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const start = new Date(year, month - 1, date);
    const isRealDay = start.getFullYear() === year && start.getMonth() === month - 1 && start.getDate() === date;

    return isRealDay ? { start, next: new Date(year, month - 1, date + 1) } : undefined;
}

function booleanCondition(attr: AttrExp, rule: Rule): FilterCondition | undefined {
    if (rule.value !== "true" && rule.value !== "false") {
        return undefined;
    }

    return equals(attr, literal(rule.value === "true"));
}

function enumCondition(attr: AttrExp, field: FilterField, rule: Rule): FilterCondition | undefined {
    const known = !field.options || field.options.some(option => option.value === rule.value);
    if (!rule.value || !known || !isCompare(rule.operator)) {
        return undefined;
    }

    return COMPARE[rule.operator](attr, literal(rule.value));
}

function isCompare(operator: Rule["operator"]): operator is keyof typeof COMPARE {
    return operator in COMPARE;
}
