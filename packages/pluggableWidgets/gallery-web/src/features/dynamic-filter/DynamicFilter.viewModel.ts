import { makeAutoObservable } from "mobx";
import { DerivedPropsGate } from "@mendix/widget-plugin-mobx-kit/main";
import { GalleryGateProps } from "../../typings/GalleryGateProps";

type DynamicFilterProps = Pick<
    GalleryGateProps,
    | "dynamicFilterEnabled"
    | "dynamicFilterTrigger"
    | "dynamicFilterButtonPosition"
    | "dynamicFilterButtonCaption"
    | "dynamicFilterPanelTitle"
    | "dynamicFilterAddConditionCaption"
    | "dynamicFilterApplyCaption"
    | "dynamicFilterClearAllCaption"
>;

const DEFAULT_CAPTION = "Filters";

/** State and texts of the built-in dynamic filter bar and its panel. */
export class DynamicFilterViewModel {
    private open_ = false;

    constructor(
        private gate: DerivedPropsGate<DynamicFilterProps>,
        private layout: { readonly breakpoint: "desktop" | "tablet" | "phone" }
    ) {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    get isEnabled(): boolean {
        return this.gate.props.dynamicFilterEnabled;
    }

    /** The built-in button is shown only for the "Button above items" trigger. */
    get showButton(): boolean {
        return this.isEnabled && this.gate.props.dynamicFilterTrigger === "button";
    }

    get buttonPosition(): "start" | "end" {
        return this.gate.props.dynamicFilterButtonPosition;
    }

    get buttonCaption(): string {
        return this.gate.props.dynamicFilterButtonCaption?.value || DEFAULT_CAPTION;
    }

    get panelLabel(): string {
        return this.gate.props.dynamicFilterPanelTitle?.value || this.buttonCaption;
    }

    get addConditionCaption(): string {
        return this.gate.props.dynamicFilterAddConditionCaption?.value || "Add filter";
    }

    get applyCaption(): string {
        return this.gate.props.dynamicFilterApplyCaption?.value || "Apply";
    }

    get clearAllCaption(): string {
        return this.gate.props.dynamicFilterClearAllCaption?.value || "Remove all";
    }

    /** On phone width the panel is a modal bottom sheet, otherwise a non-modal popover. */
    get isSheet(): boolean {
        return this.layout.breakpoint === "phone";
    }

    /** The panel can only be open while the feature is enabled. */
    get isOpen(): boolean {
        return this.isEnabled && this.open_;
    }

    open(): void {
        if (this.isEnabled) {
            this.open_ = true;
        }
    }

    close(): void {
        this.open_ = false;
    }

    toggle(): void {
        if (this.open_) {
            this.close();
        } else {
            this.open();
        }
    }
}
