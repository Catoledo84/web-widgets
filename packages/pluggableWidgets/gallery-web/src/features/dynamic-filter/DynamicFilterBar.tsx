import classNames from "classnames";
import { observer } from "mobx-react-lite";
import { ReactElement, useId } from "react";
import { DynamicFilterPanel } from "./DynamicFilterPanel";
import { DynamicFilterPills } from "./DynamicFilterPills";
import { FilterIcon } from "./FilterIcon";
import { useDynamicFilterVM } from "../../model/hooks/injection-hooks";

/**
 * Slim row above the items that holds the Filters button and its panel.
 *
 * The bar also renders when the trigger is "None", so the "Open dynamic filter" action has a place to open the panel.
 */
export const DynamicFilterBar = observer(function DynamicFilterBar(): ReactElement | null {
    const vm = useDynamicFilterVM();
    const panelId = useId();

    if (!vm.isEnabled) {
        return null;
    }

    return (
        <div
            className={classNames("widget-gallery-dynamic-filter-bar", {
                "widget-gallery-dynamic-filter-bar-end": vm.buttonPosition === "end"
            })}
        >
            {vm.showButton ? (
                <button
                    type="button"
                    className="widget-gallery-dynamic-filter-button"
                    aria-haspopup="dialog"
                    aria-expanded={vm.isOpen}
                    aria-controls={vm.isOpen ? panelId : undefined}
                    onClick={vm.toggle}
                >
                    <FilterIcon />
                    {vm.buttonCaption}
                </button>
            ) : null}
            <DynamicFilterPills />
            {vm.isOpen ? <DynamicFilterPanel id={panelId} /> : null}
        </div>
    );
});
