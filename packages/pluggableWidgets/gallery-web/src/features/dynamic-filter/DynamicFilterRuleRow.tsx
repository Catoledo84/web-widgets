import { observer } from "mobx-react-lite";
import { ChangeEvent, ReactElement } from "react";
import { operatorsFor, Rule, valueCount } from "./core";
import { operatorLabel, texts } from "./texts";
import { useDynamicFilterModel } from "../../model/hooks/injection-hooks";

interface RuleRowProps {
    rule: Rule;
    index: number;
    onRemove: (rule: Rule) => void;
}

/** One condition: field, operator and value, plus the AND or OR that joins it to the rules above. */
export const DynamicFilterRuleRow = observer(function DynamicFilterRuleRow({
    rule,
    index,
    onRemove
}: RuleRowProps): ReactElement {
    const model = useDynamicFilterModel();
    const field = model.fieldOf(rule);
    const count = valueCount(rule.operator);

    return (
        <div
            data-rule-id={rule.id}
            role="group"
            aria-label={texts.condition(index + 1)}
            className="widget-gallery-dynamic-filter-rule"
        >
            <div className="widget-gallery-dynamic-filter-rule-join">
                {index === 0 ? <span>{texts.where}</span> : <CombineSelect index={index} />}
            </div>
            <select
                aria-label={texts.field}
                value={rule.fieldId}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => model.setField(rule.id, e.target.value)}
            >
                {model.fields.map(f => (
                    <option key={f.id} value={f.id}>
                        {f.label}
                    </option>
                ))}
            </select>
            {field ? (
                <select
                    aria-label={texts.operator}
                    value={rule.operator}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        model.setOperator(rule.id, e.target.value as Rule["operator"])
                    }
                >
                    {operatorsFor(field.kind).map(op => (
                        <option key={op} value={op}>
                            {operatorLabel(field.kind, op)}
                        </option>
                    ))}
                </select>
            ) : null}
            {field && count >= 1 ? (
                <ValueInput rule={rule} which="value" label={count === 2 ? texts.from : texts.value} />
            ) : null}
            {field && count === 2 ? <ValueInput rule={rule} which="valueTo" label={texts.to} /> : null}
            <button
                type="button"
                className="widget-gallery-dynamic-filter-remove"
                aria-label={texts.removeCondition(index + 1)}
                onClick={() => onRemove(rule)}
            >
                <span aria-hidden="true">×</span>
            </button>
        </div>
    );
});

/** Editable on the second rule. Later rules show the same value, disabled, because one choice applies to all. */
const CombineSelect = observer(function CombineSelect({ index }: { index: number }): ReactElement {
    const model = useDynamicFilterModel();
    const editable = index === 1 && model.canChooseCombine;
    const label = editable ? texts.combine : texts.combineLocked(model.combine);

    return (
        <select
            aria-label={label}
            title={editable ? undefined : label}
            disabled={!editable}
            value={model.combine}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => model.setCombine(e.target.value === "or" ? "or" : "and")}
        >
            <option value="and">{texts.and}</option>
            <option value="or">{texts.or}</option>
        </select>
    );
});

interface ValueInputProps {
    rule: Rule;
    which: "value" | "valueTo";
    label: string;
}

const ValueInput = observer(function ValueInput({ rule, which, label }: ValueInputProps): ReactElement | null {
    const model = useDynamicFilterModel();
    const field = model.fieldOf(rule);
    if (!field) {
        return null;
    }

    const value = rule[which];
    const set = (next: string, typing: boolean): void =>
        which === "value" ? model.setValue(rule.id, next, typing) : model.setValueTo(rule.id, next, typing);

    if (field.kind === "boolean" || field.kind === "enum") {
        return (
            <select
                aria-label={label}
                value={value}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => set(e.target.value, false)}
            >
                <option value="">{texts.select}</option>
                {(field.options ?? []).map(option => (
                    <option key={option.value} value={option.value}>
                        {option.caption}
                    </option>
                ))}
            </select>
        );
    }

    return (
        <input
            aria-label={label}
            type={field.kind === "date" ? "date" : "text"}
            inputMode={field.kind === "number" ? "decimal" : undefined}
            value={value}
            onChange={(e: ChangeEvent<HTMLInputElement>) => set(e.target.value, true)}
        />
    );
});
