import { Big } from "big.js";
import {
    and,
    attribute,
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
import { combineConditions, parseDay, ruleCondition } from "../conditions";
import { FieldKind, FilterField, OperatorId, Rule } from "../types";

jest.mock("mendix/filters/builders", () => jest.requireActual("../../__tests__/filter-builders.mock"));

function field(kind: FieldKind, overrides: Partial<FilterField> = {}): FilterField {
    return {
        id: "attr",
        label: "Attr",
        kind,
        attribute: { id: "attr" as never, type: "String", filterable: true },
        parseNumber: text => (Number.isNaN(Number(text)) ? undefined : new Big(text)),
        ...overrides
    };
}

function rule(operator: OperatorId, value = "", valueTo = ""): Rule {
    return { id: "r1", fieldId: "attr", operator, value, valueTo };
}

const attr = attribute("attr" as never);
const day = (y: number, m: number, d: number): Date => new Date(y, m - 1, d);

describe("ruleCondition", () => {
    describe("string", () => {
        const f = field("string");

        it.each([
            ["contains", contains],
            ["startsWith", startsWith],
            ["endsWith", endsWith],
            ["equal", equals],
            ["notEqual", notEqual]
        ] as const)("maps %s", (operator, builder) => {
            expect(ruleCondition(f, rule(operator, "ann"))).toEqual(builder(attr, literal("ann")));
        });

        it("filters nothing without a value", () => {
            expect(ruleCondition(f, rule("contains", ""))).toBeUndefined();
        });

        it("treats empty as undefined or empty text", () => {
            expect(ruleCondition(f, rule("empty"))).toEqual(or(equals(attr, empty()), equals(attr, literal(""))));
        });

        it("treats not empty as neither undefined nor empty text", () => {
            expect(ruleCondition(f, rule("notEmpty"))).toEqual(
                and(notEqual(attr, empty()), notEqual(attr, literal("")))
            );
        });
    });

    describe("number", () => {
        const f = field("number");

        it.each([
            ["equal", equals],
            ["notEqual", notEqual],
            ["greater", greaterThan],
            ["greaterEqual", greaterThanOrEqual],
            ["smaller", lessThan],
            ["smallerEqual", lessThanOrEqual]
        ] as const)("maps %s", (operator, builder) => {
            expect(ruleCondition(f, rule(operator, "42"))).toEqual(builder(attr, literal(new Big("42"))));
        });

        it("includes both ends for between", () => {
            expect(ruleCondition(f, rule("between", "1", "5"))).toEqual(
                and(greaterThanOrEqual(attr, literal(new Big("1"))), lessThanOrEqual(attr, literal(new Big("5"))))
            );
        });

        it("filters nothing for text that is not a number", () => {
            expect(ruleCondition(f, rule("equal", "abc"))).toBeUndefined();
            expect(ruleCondition(f, rule("equal", "  "))).toBeUndefined();
        });

        it("filters nothing for between until both numbers are valid", () => {
            expect(ruleCondition(f, rule("between", "1", ""))).toBeUndefined();
            expect(ruleCondition(f, rule("between", "1", "x"))).toBeUndefined();
        });

        it("filters nothing without a number parser", () => {
            expect(ruleCondition(field("number", { parseNumber: undefined }), rule("equal", "1"))).toBeUndefined();
        });

        it("maps empty and not empty to a plain undefined check", () => {
            expect(ruleCondition(f, rule("empty"))).toEqual(equals(attr, empty()));
            expect(ruleCondition(f, rule("notEmpty"))).toEqual(notEqual(attr, empty()));
        });
    });

    describe("date", () => {
        const f = field("date");
        const start = day(2026, 3, 10);
        const next = day(2026, 3, 11);

        it("matches the whole day for equal", () => {
            expect(ruleCondition(f, rule("equal", "2026-03-10"))).toEqual(
                and(greaterThanOrEqual(attr, literal(start)), lessThan(attr, literal(next)))
            );
        });

        it("excludes the whole day for notEqual", () => {
            expect(ruleCondition(f, rule("notEqual", "2026-03-10"))).toEqual(
                or(lessThan(attr, literal(start)), greaterThanOrEqual(attr, literal(next)))
            );
        });

        it("starts after greater on the next day", () => {
            expect(ruleCondition(f, rule("greater", "2026-03-10"))).toEqual(greaterThanOrEqual(attr, literal(next)));
        });

        it("starts greaterEqual on the day itself", () => {
            expect(ruleCondition(f, rule("greaterEqual", "2026-03-10"))).toEqual(
                greaterThanOrEqual(attr, literal(start))
            );
        });

        it("ends smaller before the day", () => {
            expect(ruleCondition(f, rule("smaller", "2026-03-10"))).toEqual(lessThan(attr, literal(start)));
        });

        it("ends smallerEqual with the day", () => {
            expect(ruleCondition(f, rule("smallerEqual", "2026-03-10"))).toEqual(lessThan(attr, literal(next)));
        });

        it("includes both days for between", () => {
            expect(ruleCondition(f, rule("between", "2026-03-10", "2026-03-12"))).toEqual(
                and(greaterThanOrEqual(attr, literal(start)), lessThan(attr, literal(day(2026, 3, 13))))
            );
        });

        it("filters nothing for a missing or impossible date", () => {
            expect(ruleCondition(f, rule("equal", ""))).toBeUndefined();
            expect(ruleCondition(f, rule("equal", "2026-02-30"))).toBeUndefined();
            expect(ruleCondition(f, rule("equal", "10/03/2026"))).toBeUndefined();
            expect(ruleCondition(f, rule("between", "2026-03-10", ""))).toBeUndefined();
        });
    });

    describe("boolean", () => {
        const f = field("boolean");

        it("maps true and false", () => {
            expect(ruleCondition(f, rule("equal", "true"))).toEqual(equals(attr, literal(true)));
            expect(ruleCondition(f, rule("equal", "false"))).toEqual(equals(attr, literal(false)));
        });

        it("filters nothing until a choice is made", () => {
            expect(ruleCondition(f, rule("equal", ""))).toBeUndefined();
        });
    });

    describe("enum", () => {
        const f = field("enum", {
            options: [
                { value: "open", caption: "Open" },
                { value: "closed", caption: "Closed" }
            ]
        });

        it("maps is and is not", () => {
            expect(ruleCondition(f, rule("equal", "open"))).toEqual(equals(attr, literal("open")));
            expect(ruleCondition(f, rule("notEqual", "closed"))).toEqual(notEqual(attr, literal("closed")));
        });

        it("filters nothing for a value that is not an option", () => {
            expect(ruleCondition(f, rule("equal", "gone"))).toBeUndefined();
            expect(ruleCondition(f, rule("equal", ""))).toBeUndefined();
        });

        it("supports empty and not empty", () => {
            expect(ruleCondition(f, rule("empty"))).toEqual(equals(attr, empty()));
        });
    });

    describe("never filters when it cannot", () => {
        it("ignores attributes that are not filterable", () => {
            const f = field("string", { attribute: { id: "attr" as never, type: "String", filterable: false } });

            expect(ruleCondition(f, rule("contains", "a"))).toBeUndefined();
        });

        it("ignores operators that do not fit the field type", () => {
            expect(ruleCondition(field("number"), rule("contains", "1"))).toBeUndefined();
            expect(ruleCondition(field("boolean"), rule("notEqual", "true"))).toBeUndefined();
        });
    });
});

describe("combineConditions", () => {
    const a = equals(attr, literal("a"));
    const b = equals(attr, literal("b"));

    it("returns undefined when nothing filters", () => {
        expect(combineConditions([], "and")).toBeUndefined();
        expect(combineConditions([undefined, undefined], "or")).toBeUndefined();
    });

    it("returns a single condition as it is", () => {
        expect(combineConditions([undefined, a], "or")).toBe(a);
    });

    it("joins conditions with AND or OR", () => {
        expect(combineConditions([a, undefined, b], "and")).toEqual(and(a, b));
        expect(combineConditions([a, b], "or")).toEqual(or(a, b));
    });
});

describe("parseDay", () => {
    it("reads a local day and the day after", () => {
        expect(parseDay("2026-12-31")).toEqual({ start: day(2026, 12, 31), next: day(2027, 1, 1) });
    });

    it("rejects other formats and impossible days", () => {
        expect(parseDay("2026-13-01")).toBeUndefined();
        expect(parseDay("2026-2-3")).toBeUndefined();
        expect(parseDay("")).toBeUndefined();
    });
});
