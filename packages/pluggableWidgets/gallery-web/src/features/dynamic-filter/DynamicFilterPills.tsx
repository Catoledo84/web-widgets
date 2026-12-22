import { observer } from "mobx-react-lite";
import { ReactElement, useRef } from "react";
import { ActiveRule } from "./core/DynamicFilterModel";
import { pillText } from "./pillText";
import { texts } from "./texts";
import { useDynamicFilterModel, useDynamicFilterVM } from "../../model/hooks/injection-hooks";

/** One pill per condition that filters the data, and Clear all. Renders nothing while nothing is filtered. */
export const DynamicFilterPills = observer(function DynamicFilterPills(): ReactElement | null {
    const vm = useDynamicFilterVM();
    const model = useDynamicFilterModel();
    const listRef = useRef<HTMLDivElement>(null);
    const active = model.activeRules;

    if (active.length === 0) {
        return null;
    }

    // Keeps keyboard users in place: the next pill, the previous one, or the Filters button.
    const focusAfterRemoval = (index: number): void => {
        const bar = listRef.current?.parentElement;
        setTimeout(() => {
            const removeButtons = bar?.querySelectorAll<HTMLElement>(".widget-gallery-dynamic-filter-pill-remove");
            const next = removeButtons?.[index] ?? removeButtons?.[index - 1];
            (next ?? bar?.querySelector<HTMLElement>(".widget-gallery-dynamic-filter-button"))?.focus();
        });
    };

    const remove = (item: ActiveRule, index: number): void => {
        focusAfterRemoval(index);
        model.removeApplied(item.rule.id);
        ensureRowInOpenPanel();
    };

    const clearAll = (): void => {
        focusAfterRemoval(0);
        model.clear();
        ensureRowInOpenPanel();
    };

    const ensureRowInOpenPanel = (): void => {
        if (vm.isOpen) {
            model.ensureRule();
        }
    };

    return (
        <div
            ref={listRef}
            role="group"
            aria-label={texts.activeFilters}
            className="widget-gallery-dynamic-filter-pills"
        >
            {active.map((item, index) => {
                const { label, value } = pillText(item, index === 0 ? undefined : model.appliedCombine);
                const full = `${label}: ${value}`;

                return (
                    <span key={item.rule.id} className="widget-gallery-dynamic-filter-pill">
                        <button
                            type="button"
                            className="widget-gallery-dynamic-filter-pill-text"
                            aria-label={texts.editFilter(full)}
                            title={full}
                            onClick={() => vm.edit(item.rule.id)}
                        >
                            <strong>{label}:</strong> {value}
                        </button>
                        <button
                            type="button"
                            className="widget-gallery-dynamic-filter-pill-remove"
                            aria-label={texts.removeFilter(full)}
                            onClick={() => remove(item, index)}
                        >
                            <span aria-hidden="true">×</span>
                        </button>
                    </span>
                );
            })}
            <button type="button" className="widget-gallery-dynamic-filter-pills-clear" onClick={clearAll}>
                {texts.clearAll}
            </button>
        </div>
    );
});
