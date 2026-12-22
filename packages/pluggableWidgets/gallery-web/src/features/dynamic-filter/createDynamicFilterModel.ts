import { DerivedPropsGate } from "@mendix/widget-plugin-mobx-kit/main";
import { DynamicFilterModel } from "./core";
import { toFilterFields } from "./fields";
import { GalleryGateProps } from "../../typings/GalleryGateProps";

type ModelProps = Pick<
    GalleryGateProps,
    "dynamicFilterFields" | "dynamicFilterApplyMode" | "dynamicFilterCombineRules"
>;

/** Creates the filter model and connects it to the Gallery properties and breakpoint. */
export function createDynamicFilterModel(
    gate: DerivedPropsGate<ModelProps>,
    layout: { readonly breakpoint: "desktop" | "tablet" | "phone" }
): DynamicFilterModel {
    return new DynamicFilterModel({
        getFields: () => toFilterFields(gate.props.dynamicFilterFields ?? []),
        getCombineMode: () => gate.props.dynamicFilterCombineRules,
        isLive: () => {
            const mode = gate.props.dynamicFilterApplyMode;
            return mode === "live" || (mode === "auto" && layout.breakpoint !== "phone");
        }
    });
}
