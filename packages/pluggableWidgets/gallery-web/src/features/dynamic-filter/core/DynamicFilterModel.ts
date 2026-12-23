import { FilterCondition } from "mendix/filters";
import { makeAutoObservable } from "mobx";
import { PlainJs } from "@mendix/filter-commons/typings/settings";
import { combineConditions, ruleCondition } from "./conditions";
import { defaultOperator, isOperatorOf, valueCount } from "./operators";
import { Combine, CombineMode, FilterField, PersistedState, Rule, STATE_VERSION } from "./types";

export interface DynamicFilterModelOptions {
    getFields(): FilterField[];
    getCombineMode(): CombineMode;
    /** Live: edits apply as they are made. Otherwise they wait for `apply()`. */
    isLive(): boolean;
    /** How long to wait after typing before a live edit applies. Default 300 ms. */
    debounceMs?: number;
}

interface Snapshot {
    combine: Combine;
    rules: Rule[];
}

export interface ActiveRule {
    rule: Rule;
    field: FilterField;
}

const DEFAULT_DEBOUNCE_MS = 300;
const EMPTY: Snapshot = Object.freeze({ combine: "and", rules: [] }) as Snapshot;

/**
 * Rules the end user builds, and the one filter condition they produce.
 *
 * The model keeps two copies of the rules. The edited copy is what the panel shows. The applied copy is what
 * filters the data. In live mode they are kept equal, otherwise `apply()` copies one to the other.
 * It knows nothing about the widget around it.
 */
export class DynamicFilterModel {
    readonly metaKey = "DynamicFilter";
    readonly options: DynamicFilterModelOptions;

    rules: Rule[] = [];
    private chosenCombine: Combine = "and";
    private applied: Snapshot = EMPTY;
    private sequence = 0;
    /** Pending live edit. Not observable. */
    timer: ReturnType<typeof setTimeout> | undefined;

    constructor(options: DynamicFilterModelOptions) {
        this.options = options;
        makeAutoObservable(this, { options: false, metaKey: false, timer: false }, { autoBind: true });
    }

    get fields(): FilterField[] {
        return this.options.getFields();
    }

    fieldOf(rule: Pick<Rule, "fieldId">): FilterField | undefined {
        return this.fields.find(field => field.id === rule.fieldId);
    }

    /** The AND or OR shared by all rules. Always AND when the developer allows only AND. */
    get combine(): Combine {
        return this.options.getCombineMode() === "and" ? "and" : this.chosenCombine;
    }

    get canChooseCombine(): boolean {
        return this.options.getCombineMode() === "andOr";
    }

    // --- applied state -------------------------------------------------------------------------------------------

    /** Applied rules that filter something. These are the chips. */
    get activeRules(): ActiveRule[] {
        return this.applied.rules.flatMap(rule => {
            const field = this.fieldOf(rule);
            return field && ruleCondition(field, rule) ? [{ rule, field }] : [];
        });
    }

    get activeCount(): number {
        return this.activeRules.length;
    }

    /** The one condition that filters the data, or `undefined` when no rule filters anything. */
    get condition(): FilterCondition | undefined {
        const conditions = this.applied.rules.map(rule => {
            const field = this.fieldOf(rule);
            return field ? ruleCondition(field, rule) : undefined;
        });

        return combineConditions(conditions, this.appliedCombine);
    }

    get appliedCombine(): Combine {
        return this.options.getCombineMode() === "and" ? "and" : this.applied.combine;
    }

    // --- filter input contract (CombinedFilter) -------------------------------------------------------------------

    get condWithMeta(): { cond: FilterCondition | undefined; meta: string } {
        return { cond: this.condition, meta: JSON.stringify(this.toJSON()) };
    }

    hydrate({ meta }: { cond: FilterCondition | undefined; meta: string }): void {
        try {
            this.fromJSON(JSON.parse(meta) as PlainJs);
        } catch {
            // Meta from an older or foreign source: start empty.
        }
    }

    // --- editing -------------------------------------------------------------------------------------------------

    /** Makes sure the panel has a row to start with. Does not change what is applied. */
    ensureRule(): void {
        if (this.rules.length === 0) {
            this.addRule(false);
        }
    }

    addRule(applyNow = true): void {
        const field = this.fields[0];
        if (!field) {
            return;
        }

        this.rules.push({
            id: this.nextId(),
            fieldId: field.id,
            operator: defaultOperator(field.kind),
            value: "",
            valueTo: ""
        });
        if (applyNow) {
            this.afterEdit(false);
        }
    }

    removeRule(id: string): void {
        this.rules = this.rules.filter(rule => rule.id !== id);
        this.afterEdit(false);
    }

    setField(id: string, fieldId: string): void {
        const rule = this.rules.find(r => r.id === id);
        const field = this.fields.find(f => f.id === fieldId);
        if (!rule || !field || rule.fieldId === fieldId) {
            return;
        }

        rule.fieldId = fieldId;
        rule.value = "";
        rule.valueTo = "";
        if (!isOperatorOf(field.kind, rule.operator)) {
            rule.operator = defaultOperator(field.kind);
        }
        this.afterEdit(false);
    }

    setOperator(id: string, operator: Rule["operator"]): void {
        const rule = this.rules.find(r => r.id === id);
        const field = rule && this.fieldOf(rule);
        if (!rule || !field || !isOperatorOf(field.kind, operator)) {
            return;
        }

        rule.operator = operator;
        const count = valueCount(operator);
        if (count < 2) {
            rule.valueTo = "";
        }
        if (count < 1) {
            rule.value = "";
        }
        this.afterEdit(false);
    }

    /** `typing` is true for free text, which waits for a pause in live mode. A pick from a list applies at once. */
    setValue(id: string, value: string, typing = true): void {
        this.setText(id, "value", value, typing);
    }

    setValueTo(id: string, value: string, typing = true): void {
        this.setText(id, "valueTo", value, typing);
    }

    /** Sets the AND or OR for all rules. Ignored when the developer allows only AND. */
    setCombine(combine: Combine): void {
        if (!this.canChooseCombine) {
            return;
        }

        this.chosenCombine = combine;
        this.afterEdit(false);
    }

    /** Removes all rules and applies at once, also when changes normally wait for Apply. */
    clear(): void {
        this.rules = [];
        this.chosenCombine = "and";
        this.commit();
    }

    /**
     * Removes one rule from the data at once, also when changes normally wait for Apply.
     * Other edits that wait for Apply stay waiting.
     */
    removeApplied(id: string): void {
        this.rules = this.rules.filter(rule => rule.id !== id);
        if (this.options.isLive()) {
            this.commit();
        } else {
            this.applied = { ...this.applied, rules: this.applied.rules.filter(rule => rule.id !== id) };
        }
    }

    /** Applies the edited rules. */
    apply(): void {
        this.commit();
    }

    // --- persistence ---------------------------------------------------------------------------------------------

    toJSON(): PersistedState {
        return {
            v: STATE_VERSION,
            combine: this.applied.combine,
            rules: this.applied.rules.map(({ fieldId, operator, value, valueTo }) => ({
                field: fieldId,
                operator,
                value,
                valueTo
            }))
        };
    }

    /** Restores applied rules. Rules for unknown fields or operators that do not fit the field are dropped. */
    fromJSON(data: PlainJs): void {
        const state = data as Partial<PersistedState> | null;
        if (!state || typeof state !== "object" || state.v !== STATE_VERSION || !Array.isArray(state.rules)) {
            return;
        }

        const fields = this.fields;
        const rules: Rule[] = [];
        for (const raw of state.rules) {
            const field = fields.find(f => f.id === raw?.field);
            if (!field || !isOperatorOf(field.kind, raw.operator)) {
                continue;
            }
            rules.push({
                id: this.nextId(),
                fieldId: field.id,
                operator: raw.operator,
                value: typeof raw.value === "string" ? raw.value : "",
                valueTo: typeof raw.valueTo === "string" ? raw.valueTo : ""
            });
        }

        this.chosenCombine = state.combine === "or" ? "or" : "and";
        this.rules = rules;
        this.commit();
    }

    // --- internals -----------------------------------------------------------------------------------------------

    private setText(id: string, key: "value" | "valueTo", value: string, typing: boolean): void {
        const rule = this.rules.find(r => r.id === id);
        if (!rule || rule[key] === value) {
            return;
        }

        rule[key] = value;
        this.afterEdit(typing);
    }

    private afterEdit(typing: boolean): void {
        if (!this.options.isLive()) {
            return;
        }

        if (!typing) {
            this.commit();
            return;
        }

        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.commit(), this.options.debounceMs ?? DEFAULT_DEBOUNCE_MS);
    }

    private commit(): void {
        clearTimeout(this.timer);
        this.timer = undefined;
        this.applied = { combine: this.chosenCombine, rules: this.rules.map(rule => ({ ...rule })) };
    }

    private nextId(): string {
        this.sequence += 1;
        return `rule-${this.sequence}`;
    }
}
