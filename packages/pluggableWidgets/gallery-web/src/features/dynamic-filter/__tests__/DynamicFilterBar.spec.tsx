import { act, render, RenderResult, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ContainerProvider } from "brandi-react";
import { ReactElement } from "react";
import { requirePlugin } from "@mendix/widget-plugin-external-events/plugin";
import { dynamic } from "@mendix/widget-plugin-test-utils";
import { nameField } from "./fixtures";
import { GalleryContainerProps } from "../../../../typings/GalleryProps";
import { useGalleryJSActions } from "../../../helpers/useGalleryJSActions";
import { createGalleryContainer } from "../../../model/containers/createGalleryContainer";
import { mockContainerProps } from "../../../utils/mock-container-props";
import { DynamicFilterBar } from "../DynamicFilterBar";

// `nanoevents` ships as untransformed ESM, which this Jest setup cannot load. A minimal emitter with the same shape
// is enough for the external events plugin.
jest.mock("nanoevents", () => ({
    createNanoEvents: () => {
        const events: Record<string, Array<(...args: unknown[]) => void>> = {};
        return {
            events,
            on(name: string, cb: (...args: unknown[]) => void) {
                (events[name] ??= []).push(cb);
                return () => {
                    events[name] = events[name].filter(fn => fn !== cb);
                };
            },
            emit(name: string, ...args: unknown[]) {
                (events[name] ?? []).forEach(cb => cb(...args));
            }
        };
    }
}));

const FIELDS = [nameField];

function JSActions(): null {
    useGalleryJSActions();
    return null;
}

function renderBar(props: Partial<GalleryContainerProps> = {}): RenderResult {
    const [container] = createGalleryContainer({
        ...mockContainerProps(),
        dynamicFilterEnabled: true,
        dynamicFilterFields: FIELDS,
        ...props
    });
    const ui: ReactElement = (
        <ContainerProvider container={container} isolated>
            <JSActions />
            <button>outside</button>
            <DynamicFilterBar />
        </ContainerProvider>
    );

    return render(ui);
}

const filtersButton = (): HTMLElement => screen.getByRole("button", { name: "Filters" });

describe("DynamicFilterBar", () => {
    const originalWidth = window.innerWidth;

    afterEach(() => {
        window.innerWidth = originalWidth;
    });

    describe("when dynamic filtering is off", () => {
        it("renders nothing", () => {
            const { container } = renderBar({ dynamicFilterEnabled: false });

            expect(container.querySelector(".widget-gallery-dynamic-filter-bar")).toBeNull();
            expect(screen.queryByRole("button", { name: "Filters" })).toBeNull();
        });

        it("ignores the open action", () => {
            renderBar({ dynamicFilterEnabled: false, name: "gallery_1" });

            act(() => requirePlugin().emit("gallery_1", "dynamicFilter.open"));

            expect(screen.queryByRole("group")).toBeNull();
        });
    });

    describe("button", () => {
        it("renders even though the Filters placeholder is empty", () => {
            renderBar({ filtersPlaceholder: undefined });

            expect(filtersButton()).toBeTruthy();
        });

        it("uses the configured caption", () => {
            renderBar({ dynamicFilterButtonCaption: dynamic.available("Refine") });

            expect(screen.getByRole("button", { name: "Refine" })).toBeTruthy();
        });

        it("is a collapsed disclosure until it is pressed", async () => {
            const user = userEvent.setup();
            renderBar();

            expect(filtersButton().getAttribute("aria-expanded")).toBe("false");
            expect(filtersButton().hasAttribute("aria-controls")).toBe(false);

            await user.click(filtersButton());

            const panel = screen.getByRole("group", { name: "Filters" });
            expect(filtersButton().getAttribute("aria-expanded")).toBe("true");
            expect(filtersButton().getAttribute("aria-controls")).toBe(panel.id);
        });

        it("closes the panel when pressed again", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());
            await user.click(filtersButton());

            expect(screen.queryByRole("group")).toBeNull();
            expect(filtersButton().getAttribute("aria-expanded")).toBe("false");
        });

        it("shows the filter icon before the caption", () => {
            renderBar({});

            const button = screen.getByRole("button", { name: "Filters" });
            expect(button.firstElementChild?.tagName.toLowerCase()).toBe("svg");
        });

        it("is placed at the end when configured", () => {
            const { container } = renderBar({ dynamicFilterButtonPosition: "end" });

            expect(
                container
                    .querySelector(".widget-gallery-dynamic-filter-bar")
                    ?.classList.contains("widget-gallery-dynamic-filter-bar-end")
            ).toBe(true);
        });

        it("is not rendered for the none trigger", () => {
            renderBar({ dynamicFilterTrigger: "none" });

            expect(screen.queryByRole("button", { name: "Filters" })).toBeNull();
        });
    });

    describe("popover (desktop)", () => {
        it("uses the panel title as its accessible name", async () => {
            const user = userEvent.setup();
            renderBar({ dynamicFilterPanelTitle: dynamic.available("Filter products") });

            await user.click(filtersButton());

            expect(screen.getByRole("group", { name: "Filter products" })).toBeTruthy();
        });

        it("is not modal and keeps focus on the button", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());

            expect(screen.getByRole("group", { name: "Filters" }).hasAttribute("aria-modal")).toBe(false);
            expect(document.activeElement).toBe(filtersButton());
        });

        it("closes on Escape and keeps focus on the button", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());
            await user.keyboard("{Escape}");

            expect(screen.queryByRole("group")).toBeNull();
            expect(document.activeElement).toBe(filtersButton());
        });

        it("closes when pressing outside the bar", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());
            await user.click(screen.getByRole("button", { name: "outside" }));

            expect(screen.queryByRole("group")).toBeNull();
        });

        it("stays open when pressing inside the panel", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());
            await user.click(screen.getByRole("group", { name: "Filters" }));

            expect(screen.getByRole("group", { name: "Filters" })).toBeTruthy();
        });
    });

    describe("Open dynamic filter action", () => {
        it("opens the panel when the action targets the gallery name", () => {
            renderBar({ name: "gallery_1", dynamicFilterTrigger: "none" });

            act(() => requirePlugin().emit("gallery_1", "dynamicFilter.open"));

            expect(screen.getByRole("group", { name: "Filters" })).toBeTruthy();
        });

        it("does nothing and does not throw for an unknown name", () => {
            renderBar({ name: "gallery_1" });

            expect(() => act(() => requirePlugin().emit("other_gallery", "dynamicFilter.open"))).not.toThrow();
            expect(screen.queryByRole("group")).toBeNull();
        });

        it("returns focus to the previously focused element on Escape", async () => {
            const user = userEvent.setup();
            renderBar({ name: "gallery_1", dynamicFilterTrigger: "none" });
            const outside = screen.getByRole("button", { name: "outside" });
            outside.focus();

            act(() => requirePlugin().emit("gallery_1", "dynamicFilter.open"));
            await user.keyboard("{Escape}");

            expect(screen.queryByRole("group")).toBeNull();
            expect(document.activeElement).toBe(outside);
        });
    });

    describe("bottom sheet (phone)", () => {
        beforeEach(() => {
            window.innerWidth = 500;
        });

        it("is a modal dialog that takes focus", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());

            const dialog = screen.getByRole("dialog", { name: "Filters" });
            expect(dialog.getAttribute("aria-modal")).toBe("true");
            expect(document.activeElement).toBe(dialog);
        });

        it("closes on Escape and returns focus to the button", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());
            await user.keyboard("{Escape}");

            expect(screen.queryByRole("dialog")).toBeNull();
            expect(document.activeElement).toBe(filtersButton());
        });

        it("closes when the backdrop is pressed", async () => {
            const user = userEvent.setup();
            const { container } = renderBar();

            await user.click(filtersButton());
            await user.click(container.querySelector(".widget-gallery-dynamic-filter-backdrop")!);

            expect(screen.queryByRole("dialog")).toBeNull();
        });

        it("keeps focus inside the dialog when tabbing forwards and backwards", async () => {
            const user = userEvent.setup();
            renderBar();

            await user.click(filtersButton());
            const dialog = screen.getByRole("dialog");

            // More tabs than there are controls: focus must wrap, never leave the dialog.
            for (let i = 0; i < 12; i++) {
                await user.tab();
                expect(dialog.contains(document.activeElement)).toBe(true);
            }

            for (let i = 0; i < 12; i++) {
                await user.tab({ shift: true });
                expect(dialog.contains(document.activeElement)).toBe(true);
            }
        });
    });
});
