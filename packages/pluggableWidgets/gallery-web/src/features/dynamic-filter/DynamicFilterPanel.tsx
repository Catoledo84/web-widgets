import classNames from "classnames";
import { observer } from "mobx-react-lite";
import { KeyboardEvent, ReactElement, useEffect, useRef } from "react";
import { DynamicFilterRules } from "./DynamicFilterRules";
import { texts } from "./texts";
import { useDynamicFilterVM } from "../../model/hooks/injection-hooks";

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Panel shell. A non-modal popover on desktop and tablet, a modal bottom sheet on phone.
 * The rules inside the panel are added in a later phase.
 */
export const DynamicFilterPanel = observer(function DynamicFilterPanel({ id }: { id: string }): ReactElement {
    const vm = useDynamicFilterVM();
    const panelRef = useRef<HTMLDivElement>(null);
    const { isSheet } = vm;

    // Return focus to whatever opened the panel (the button, or the page for the "Open dynamic filter" action).
    useEffect(() => {
        const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        return () => {
            if (opener?.isConnected) {
                opener.focus();
            }
        };
    }, []);

    // The sheet is modal, so focus moves into it. The popover keeps focus on the button.
    useEffect(() => {
        if (isSheet) {
            panelRef.current?.focus();
        }
    }, [isSheet]);

    // A click on a pill moves focus to the value of its condition.
    const { editRuleId } = vm;
    useEffect(() => {
        if (!editRuleId) {
            return;
        }
        const row = panelRef.current?.querySelector(`[data-rule-id="${editRuleId}"]`);
        const controls = row?.querySelectorAll<HTMLElement>("input, select:not([disabled])");
        const value = row?.querySelector<HTMLElement>("input") ?? controls?.[controls.length - 1];
        value?.focus();
        vm.editDone();
    }, [editRuleId, vm]);

    // Non-modal popover closes on a press outside the bar (the button toggles by itself).
    useEffect(() => {
        if (isSheet) {
            return;
        }
        const onPointerDown = (event: PointerEvent): void => {
            const bar = panelRef.current?.parentElement;
            if (bar && event.target instanceof Node && !bar.contains(event.target)) {
                vm.close();
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [isSheet, vm]);

    // Escape closes the panel wherever focus is: on the button (popover), in the sheet, or on the page
    // when the panel was opened by the "Open dynamic filter" action.
    useEffect(() => {
        const onEscape = (event: globalThis.KeyboardEvent): void => {
            if (event.key === "Escape") {
                vm.close();
            }
        };
        document.addEventListener("keydown", onEscape);
        return () => document.removeEventListener("keydown", onEscape);
    }, [vm]);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        if (event.key === "Tab" && isSheet && panelRef.current) {
            trapFocus(event, panelRef.current);
        }
    };

    return (
        <>
            {isSheet ? <div className="widget-gallery-dynamic-filter-backdrop" onClick={vm.close} /> : null}
            <div
                ref={panelRef}
                id={id}
                role={isSheet ? "dialog" : "group"}
                aria-modal={isSheet ? true : undefined}
                aria-label={vm.panelLabel}
                tabIndex={-1}
                className={classNames("widget-gallery-dynamic-filter-panel", {
                    "widget-gallery-dynamic-filter-panel-sheet": isSheet
                })}
                onKeyDown={onKeyDown}
            >
                <div className="widget-gallery-dynamic-filter-head">
                    <h3 className="widget-gallery-dynamic-filter-title">{vm.panelLabel}</h3>
                    <button
                        type="button"
                        className="widget-gallery-dynamic-filter-close"
                        aria-label={texts.close}
                        onClick={vm.close}
                    >
                        <span aria-hidden="true">×</span>
                    </button>
                </div>
                <DynamicFilterRules />
            </div>
        </>
    );
});

/** Keeps Tab and Shift+Tab inside the panel. */
function trapFocus(event: KeyboardEvent<HTMLElement>, panel: HTMLElement): void {
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
    }
}
