import { ReactElement } from "react";

/** Funnel icon of the Filters button. Decorative: the button text names the control. */
export function FilterIcon(): ReactElement {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path
                d="M2 3h12L9.5 8.5V13l-3-1.5v-3z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
