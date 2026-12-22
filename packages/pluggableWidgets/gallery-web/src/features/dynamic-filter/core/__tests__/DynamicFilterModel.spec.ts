import { Big } from "big.js";
import { and, attribute, contains, equals, greaterThan, literal, or } from "mendix/filters/builders";
import { DynamicFilterModel } from "../DynamicFilterModel";
import { CombineMode, FieldKind, FilterField } from "../types";

jest.mock("mendix/filters/builders", () => jest.requireActual("../../__tests__/filter-builders.mock"));

function field(id: string, kind: FieldKind, extra: Partial<FilterField> = {}): FilterField {
    return {
        id,
        label: id,
        kind,
        attribute: { id: id as never, type: "String", filterable: true },
        parseNumber: text => (Number.isNaN(Number(text)) ? undefined : new Big(text)),
        ...extra
    };
}

const name = field("name", "string");
const age = field("age", "number");
const active = field("active", "boolean", {
    options: [
        { value: "true", caption: "Yes" },
        { value: "false", caption: "No" }
    ]
});

interface Setup {
    model: DynamicFilterModel;
    mode: { live: boolean; combine: CombineMode };
}

function setup(fields: FilterField[] = [name, age, active], initial: Partial<Setup["mode"]> = {}): Setup {
    const mode = { live: true, combine: "andOr" as CombineMode, ...initial };
    const model = new DynamicFilterModel({
        getFields: () => fields,
        getCombineMode: () => mode.combine,
        isLive: () => mode.live
    });

    return { model, mode };
}

const nameAttr = attribute("name" as never);
const ageAttr = attribute("age" as never);

/** Adds a rule and returns its id. */
function addRule(model: DynamicFilterModel, fieldId?: string): string {
    model.addRule();
    const rule = model.rules[model.rules.length - 1];
    if (fieldId) {
        model.setField(rule.id, fieldId);
    }
    return rule.id;
}

describe("DynamicFilterModel", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe("rules", () => {
        it("adds a rule for the first field with its default operator", () => {
            const { model } = setup();

            model.addRule();

            expect(model.rules).toHaveLength(1);
            expect(model.rules[0]).toMatchObject({ fieldId: "name", operator: "contains", value: "", valueTo: "" });
        });

        it("adds nothing when there are no fields", () => {
            const { model } = setup([]);

            model.addRule();
            model.ensureRule();

            expect(model.rules).toEqual([]);
        });

        it("gives every rule its own id", () => {
            const { model } = setup();

            model.addRule();
            model.addRule();

            expect(new Set(model.rules.map(r => r.id)).size).toBe(2);
        });

        it("removes a rule", () => {
            const { model } = setup();
            const first = addRule(model);
            const second = addRule(model);

            model.removeRule(first);

            expect(model.rules.map(r => r.id)).toEqual([second]);
        });

        it("ensureRule adds one row only when there are none, and filters nothing", () => {
            const { model } = setup();

            model.ensureRule();
            model.ensureRule();

            expect(model.rules).toHaveLength(1);
            expect(model.condition).toBeUndefined();
        });

        it("resets the value and keeps a fitting operator when the field changes", () => {
            const { model } = setup();
            const id = addRule(model);
            model.setOperator(id, "equal");
            model.setValue(id, "ann");

            model.setField(id, "age");

            expect(model.rules[0]).toMatchObject({ fieldId: "age", operator: "equal", value: "" });
        });

        it("switches to the default operator when the old one does not fit the new field", () => {
            const { model } = setup();
            const id = addRule(model);
            model.setOperator(id, "startsWith");

            model.setField(id, "age");

            expect(model.rules[0].operator).toBe("equal");
        });

        it("ignores an unknown field, a same field and an operator that does not fit", () => {
            const { model } = setup();
            const id = addRule(model);

            model.setField(id, "nope");
            model.setOperator(id, "between");

            expect(model.rules[0]).toMatchObject({ fieldId: "name", operator: "contains" });
        });

        it("clears values that the new operator does not use", () => {
            const { model } = setup();
            const id = addRule(model, "age");
            model.setOperator(id, "between");
            model.setValue(id, "1");
            model.setValueTo(id, "5");

            model.setOperator(id, "greater");
            expect(model.rules[0]).toMatchObject({ value: "1", valueTo: "" });

            model.setOperator(id, "empty");
            expect(model.rules[0]).toMatchObject({ value: "", valueTo: "" });
        });
    });

    describe("condition", () => {
        it("is undefined with no rules and for rules without a value", () => {
            const { model } = setup();
            expect(model.condition).toBeUndefined();

            addRule(model);
            expect(model.condition).toBeUndefined();
            expect(model.activeCount).toBe(0);
        });

        it("is the condition of a single rule", () => {
            const { model } = setup();
            const id = addRule(model);

            model.setValue(id, "ann");
            jest.runAllTimers();

            expect(model.condition).toEqual(contains(nameAttr, literal("ann")));
            expect(model.activeCount).toBe(1);
        });

        it("combines rules with AND by default", () => {
            const { model } = setup();
            const a = addRule(model);
            const b = addRule(model, "age");
            model.setValue(a, "ann");
            model.setValue(b, "30");
            jest.runAllTimers();

            expect(model.condition).toEqual(
                and(contains(nameAttr, literal("ann")), equals(ageAttr, literal(new Big("30"))))
            );
        });

        it("combines rules with OR when chosen, and ignores rules without a value", () => {
            const { model } = setup();
            const a = addRule(model);
            const b = addRule(model, "age");
            addRule(model);
            model.setValue(a, "ann");
            model.setValue(b, "30");
            model.setCombine("or");
            jest.runAllTimers();

            expect(model.condition).toEqual(
                or(contains(nameAttr, literal("ann")), equals(ageAttr, literal(new Big("30"))))
            );
            expect(model.activeCount).toBe(2);
        });

        it("lists the active rules with their field", () => {
            const { model } = setup();
            const a = addRule(model);
            addRule(model, "age");
            model.setValue(a, "ann");
            jest.runAllTimers();

            expect(model.activeRules.map(r => [r.rule.fieldId, r.field.label])).toEqual([["name", "name"]]);
        });

        it("ignores rules whose field is gone", () => {
            const fields = [name, age];
            const { model } = setup(fields);
            const id = addRule(model);
            model.setValue(id, "ann");
            jest.runAllTimers();

            fields.shift();

            expect(model.condition).toBeUndefined();
            expect(model.activeCount).toBe(0);
        });
    });

    describe("combine", () => {
        it("is AND until changed, and applies to all rules", () => {
            const { model } = setup();
            const a = addRule(model);
            const b = addRule(model, "age");
            addRule(model);
            model.setValue(a, "ann");
            model.setValue(b, "1");

            expect(model.combine).toBe("and");
            model.setCombine("or");
            expect(model.combine).toBe("or");
            jest.runAllTimers();

            expect(model.condition).toMatchObject({ name: "or" });
        });

        it("keeps the choice for rules added later", () => {
            const { model } = setup();
            addRule(model);
            model.setCombine("or");

            addRule(model);

            expect(model.combine).toBe("or");
        });

        it("is always AND when the developer allows only AND", () => {
            const { model } = setup([name, age], { combine: "and" });
            const a = addRule(model);
            const b = addRule(model, "age");
            model.setValue(a, "ann");
            model.setValue(b, "1");

            model.setCombine("or");
            jest.runAllTimers();

            expect(model.canChooseCombine).toBe(false);
            expect(model.combine).toBe("and");
            expect(model.condition).toMatchObject({ name: "and" });
        });
    });

    describe("live mode", () => {
        it("waits for typing to pause before it applies", () => {
            const { model } = setup();
            const id = addRule(model);

            model.setValue(id, "a");
            model.setValue(id, "an");
            jest.advanceTimersByTime(299);
            expect(model.condition).toBeUndefined();

            jest.advanceTimersByTime(1);
            expect(model.condition).toEqual(contains(nameAttr, literal("an")));
        });

        it("applies a value picked from a list at once", () => {
            const { model } = setup();
            const id = addRule(model, "active");

            model.setValue(id, "true", false);

            expect(model.condition).toEqual(equals(attribute("active" as never), literal(true)));
        });

        it("applies structural changes at once", () => {
            const { model } = setup();
            const id = addRule(model, "age");
            model.setOperator(id, "greater");
            model.setValue(id, "5");
            jest.runAllTimers();
            expect(model.condition).toEqual(greaterThan(ageAttr, literal(new Big("5"))));

            model.removeRule(id);

            expect(model.condition).toBeUndefined();
        });
    });

    describe("apply mode", () => {
        it("keeps edits waiting until apply", () => {
            const { model } = setup([name, age, active], { live: false });
            const id = addRule(model);

            model.setValue(id, "ann");
            jest.runAllTimers();
            expect(model.condition).toBeUndefined();
            expect(model.activeCount).toBe(0);

            model.apply();
            expect(model.condition).toEqual(contains(nameAttr, literal("ann")));
        });

        it("applies clear at once", () => {
            const { model } = setup([name, age, active], { live: false });
            const id = addRule(model);
            model.setValue(id, "ann");
            model.apply();

            model.clear();

            expect(model.condition).toBeUndefined();
            expect(model.rules).toEqual([]);
        });

        it("keeps the applied rules while the edited ones change", () => {
            const { model } = setup([name, age, active], { live: false });
            const id = addRule(model);
            model.setValue(id, "ann");
            model.apply();

            model.setValue(id, "bob");

            expect(model.condition).toEqual(contains(nameAttr, literal("ann")));
            expect(model.rules[0].value).toBe("bob");
        });
    });

    describe("clear", () => {
        it("removes all rules and resets the combine choice", () => {
            const { model } = setup();
            const id = addRule(model);
            model.setValue(id, "ann");
            model.setCombine("or");

            model.clear();

            expect(model.rules).toEqual([]);
            expect(model.combine).toBe("and");
            expect(model.condition).toBeUndefined();
        });
    });

    describe("persistence", () => {
        function filled(): DynamicFilterModel {
            const { model } = setup();
            const a = addRule(model);
            const b = addRule(model, "age");
            model.setValue(a, "ann");
            model.setValue(b, "30");
            model.setCombine("or");
            jest.runAllTimers();
            return model;
        }

        it("restores the same condition from JSON", () => {
            const original = filled();
            const restored = setup().model;

            restored.fromJSON(JSON.parse(JSON.stringify(original.toJSON())));

            expect(restored.condition).toEqual(original.condition);
            expect(restored.combine).toBe("or");
            expect(restored.rules.map(r => [r.fieldId, r.operator, r.value])).toEqual([
                ["name", "contains", "ann"],
                ["age", "equal", "30"]
            ]);
        });

        it("stores the applied rules, not the edited ones", () => {
            const { model } = setup([name, age, active], { live: false });
            const id = addRule(model);
            model.setValue(id, "ann");

            expect(model.toJSON().rules).toEqual([]);
            model.apply();
            expect(model.toJSON().rules).toEqual([{ field: "name", operator: "contains", value: "ann", valueTo: "" }]);
        });

        it("drops rules for unknown fields and operators that do not fit", () => {
            const { model } = setup();

            model.fromJSON({
                v: 1,
                combine: "and",
                rules: [
                    { field: "gone", operator: "equal", value: "x", valueTo: "" },
                    { field: "age", operator: "contains", value: "x", valueTo: "" },
                    { field: "name", operator: "contains", value: "ann", valueTo: "" }
                ]
            });

            expect(model.rules.map(r => r.fieldId)).toEqual(["name"]);
            expect(model.condition).toEqual(contains(nameAttr, literal("ann")));
        });

        it.each([null, "text", 5, [], { v: 2, combine: "and", rules: [] }, { v: 1, rules: "no" }])(
            "ignores data it does not understand: %j",
            data => {
                const { model } = setup();
                addRule(model);

                model.fromJSON(data as never);

                expect(model.rules).toHaveLength(1);
            }
        );

        it("travels through the filter input contract", () => {
            const original = filled();
            const restored = setup().model;

            restored.hydrate(original.condWithMeta);

            expect(restored.condition).toEqual(original.condition);
            expect(original.condWithMeta.cond).toEqual(original.condition);
        });

        it("starts empty when the meta cannot be read", () => {
            const { model } = setup();
            addRule(model);

            model.hydrate({ cond: undefined, meta: "not json" });

            expect(model.rules).toHaveLength(1);
        });
    });
});
