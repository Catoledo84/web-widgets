import { DerivedPropsGate } from "@mendix/widget-plugin-mobx-kit/main";
import { dynamic } from "@mendix/widget-plugin-test-utils";
import { GalleryGateProps } from "../../../typings/GalleryGateProps";
import { DynamicFilterViewModel } from "../DynamicFilter.viewModel";

type Props = Pick<
    GalleryGateProps,
    | "dynamicFilterEnabled"
    | "dynamicFilterTrigger"
    | "dynamicFilterButtonPosition"
    | "dynamicFilterButtonCaption"
    | "dynamicFilterPanelTitle"
>;

function setup(
    overrides: Partial<Props> = {},
    breakpoint: "desktop" | "tablet" | "phone" = "desktop"
): DynamicFilterViewModel {
    const props: Props = {
        dynamicFilterEnabled: true,
        dynamicFilterTrigger: "button",
        dynamicFilterButtonPosition: "start",
        ...overrides
    };
    const gate = { props } as DerivedPropsGate<Props>;
    return new DynamicFilterViewModel(gate, { breakpoint });
}

describe("DynamicFilterViewModel", () => {
    describe("visibility", () => {
        it("shows nothing when the feature is off", () => {
            const vm = setup({ dynamicFilterEnabled: false });

            expect(vm.isEnabled).toBe(false);
            expect(vm.showButton).toBe(false);
        });

        it("shows the button for the button trigger", () => {
            expect(setup().showButton).toBe(true);
        });

        it("shows no button for the none trigger, but stays enabled", () => {
            const vm = setup({ dynamicFilterTrigger: "none" });

            expect(vm.isEnabled).toBe(true);
            expect(vm.showButton).toBe(false);
        });
    });

    describe("texts", () => {
        it("uses the configured caption and panel title", () => {
            const vm = setup({
                dynamicFilterButtonCaption: dynamic.available("Refine"),
                dynamicFilterPanelTitle: dynamic.available("Refine the list")
            });

            expect(vm.buttonCaption).toBe("Refine");
            expect(vm.panelLabel).toBe("Refine the list");
        });

        it("falls back to Filters when the caption is empty", () => {
            expect(setup().buttonCaption).toBe("Filters");
            expect(setup({ dynamicFilterButtonCaption: dynamic.available("") }).buttonCaption).toBe("Filters");
        });

        it("falls back to the button caption for the panel label", () => {
            expect(setup({ dynamicFilterButtonCaption: dynamic.available("Refine") }).panelLabel).toBe("Refine");
        });
    });

    describe("open state", () => {
        it("opens, closes and toggles", () => {
            const vm = setup();

            vm.open();
            expect(vm.isOpen).toBe(true);
            vm.close();
            expect(vm.isOpen).toBe(false);
            vm.toggle();
            expect(vm.isOpen).toBe(true);
            vm.toggle();
            expect(vm.isOpen).toBe(false);
        });

        it("ignores open when the feature is disabled", () => {
            const vm = setup({ dynamicFilterEnabled: false });

            vm.open();
            vm.toggle();

            expect(vm.isOpen).toBe(false);
        });

        it("can be called unbound, like an event handler", () => {
            const vm = setup();
            const { toggle, close } = vm;

            toggle();
            expect(vm.isOpen).toBe(true);
            close();
            expect(vm.isOpen).toBe(false);
        });
    });

    describe("presentation", () => {
        it.each([
            ["phone", true],
            ["tablet", false],
            ["desktop", false]
        ] as const)("isSheet on %s is %s", (breakpoint, expected) => {
            expect(setup({}, breakpoint).isSheet).toBe(expected);
        });
    });
});
