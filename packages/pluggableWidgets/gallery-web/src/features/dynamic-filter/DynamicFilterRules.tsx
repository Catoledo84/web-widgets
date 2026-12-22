import { observer } from "mobx-react-lite";
import { ReactElement, useEffect, useRef } from "react";
import { Rule } from "./core";
import { DynamicFilterRuleRow } from "./DynamicFilterRuleRow";
import { useDynamicFilterModel, useDynamicFilterVM } from "../../model/hooks/injection-hooks";

/** The rule rows with Add filter and Remove all. Apply only shows when changes wait for it. */
export const DynamicFilterRules = observer(function DynamicFilterRules(): ReactElement {
    const vm = useDynamicFilterVM();
    const model = useDynamicFilterModel();
    const addButtonRef = useRef<HTMLButtonElement>(null);
    const isLive = model.options.isLive();

    useEffect(() => model.ensureRule(), [model]);

    const remove = (rule: Rule): void => {
        model.removeRule(rule.id);
        addButtonRef.current?.focus();
    };

    const apply = (): void => {
        model.apply();
        vm.close();
    };

    const removeAll = (): void => {
        model.clear();
        model.ensureRule();
        addButtonRef.current?.focus();
    };

    return (
        <>
            <div className="widget-gallery-dynamic-filter-body">
                <div className="widget-gallery-dynamic-filter-rules">
                    {model.rules.map((rule, index) => (
                        <DynamicFilterRuleRow key={rule.id} rule={rule} index={index} onRemove={remove} />
                    ))}
                </div>
            </div>
            <div className="widget-gallery-dynamic-filter-actions">
                <button
                    ref={addButtonRef}
                    type="button"
                    className="widget-gallery-dynamic-filter-add"
                    onClick={() => model.addRule()}
                >
                    <span aria-hidden="true">+</span> {vm.addConditionCaption}
                </button>
                <div className="widget-gallery-dynamic-filter-actions-end">
                    <button type="button" className="widget-gallery-dynamic-filter-remove-all" onClick={removeAll}>
                        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                            <path
                                d="M5.5 2h5l.5 1.5H14V5H2V3.5h3zM3.5 6h9l-.7 8H4.2zM6 7.5v5M8 7.5v5M10 7.5v5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                        {vm.clearAllCaption}
                    </button>
                    {isLive ? null : (
                        <button type="button" className="widget-gallery-dynamic-filter-apply" onClick={apply}>
                            {vm.applyCaption}
                        </button>
                    )}
                </div>
            </div>
        </>
    );
});
