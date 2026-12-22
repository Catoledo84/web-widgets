import { render, screen } from "@testing-library/react";
import { dynamic, list, listWidget, setupIntersectionObserverStub } from "@mendix/widget-plugin-test-utils";
import { nameField } from "../features/dynamic-filter/__tests__/fixtures";
import { Gallery } from "../Gallery";
import { mockContainerProps } from "../utils/mock-container-props";

// `nanoevents` ships as untransformed ESM, which this Jest setup cannot load.
jest.mock("nanoevents", () => ({
    createNanoEvents: () => ({ events: {}, on: () => () => {}, emit: () => {} })
}));

describe("Gallery with dynamic filtering", () => {
    beforeAll(() => setupIntersectionObserverStub());

    const base = (): ReturnType<typeof mockContainerProps> => ({
        ...mockContainerProps(),
        datasource: list(3),
        content: listWidget(() => <span>item</span>)
    });

    it("shows the Filters button above the items when enabled", () => {
        const { container } = render(<Gallery {...base()} dynamicFilterEnabled dynamicFilterFields={[nameField]} />);

        const button = screen.getByRole("button", { name: "Filters" });
        const items = container.querySelector(".widget-gallery-content")!;
        expect(comesBefore(button, items)).toBe(true);
    });

    it("shows the configured caption", () => {
        render(
            <Gallery
                {...base()}
                dynamicFilterEnabled
                dynamicFilterFields={[nameField]}
                dynamicFilterButtonCaption={dynamic.available("Refine")}
            />
        );

        expect(screen.getByRole("button", { name: "Refine" })).toBeTruthy();
    });

    it("shows no button when not enabled", () => {
        render(<Gallery {...base()} />);

        expect(screen.queryByRole("button", { name: "Filters" })).toBeNull();
    });
});

function comesBefore(first: Element, second: Element): boolean {
    const all = Array.from(document.querySelectorAll("*"));
    return all.indexOf(first) < all.indexOf(second);
}
