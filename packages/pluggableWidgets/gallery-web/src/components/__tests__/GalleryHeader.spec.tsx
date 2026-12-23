import { render, screen } from "@testing-library/react";
import { ContainerProvider } from "brandi-react";
import { dynamic } from "@mendix/widget-plugin-test-utils";
import { GalleryContainerProps } from "../../../typings/GalleryProps";
import { createGalleryContainer } from "../../model/containers/createGalleryContainer";
import { mockContainerProps } from "../../utils/mock-container-props";
import { GalleryHeader } from "../GalleryHeader";

function renderHeader(props: Partial<GalleryContainerProps>): ReturnType<typeof render> {
    const [container] = createGalleryContainer({ ...mockContainerProps(), ...props });
    return render(
        <ContainerProvider container={container} isolated>
            <GalleryHeader />
        </ContainerProvider>
    );
}

describe("GalleryHeader", () => {
    it("renders nothing without a Filters placeholder", () => {
        const { container } = renderHeader({ filtersPlaceholder: undefined });

        expect(container.innerHTML).toBe("");
    });

    it("renders the configured section title as the accessible name", () => {
        renderHeader({
            filtersPlaceholder: <span>filters</span>,
            filterSectionTitle: dynamic.available("Filter products")
        });

        expect(screen.getByRole("region", { name: "Filter products" })).toBeTruthy();
    });

    it("renders no aria-label when no title is configured", () => {
        renderHeader({ filtersPlaceholder: <span>filters</span> });

        expect(screen.getByText("filters").parentElement?.hasAttribute("aria-label")).toBe(false);
    });
});

describe("GalleryHeader with dynamic filtering", () => {
    const enabled = { dynamicFilterEnabled: true, dynamicFilterFields: [] };

    it("renders the Filters button inside the section even without a Filters placeholder", () => {
        renderHeader({ ...enabled, filtersPlaceholder: undefined });

        const section = document.querySelector(".widget-gallery-filter")!;
        expect(section.querySelector(".widget-gallery-dynamic-filter-button")).not.toBeNull();
    });

    it("renders the button before the developer filter widgets", () => {
        renderHeader({ ...enabled, filtersPlaceholder: <span>dev filter</span> });

        const button = screen.getByRole("button", { name: "Filters" });
        const dev = screen.getByText("dev filter");
        expect(comesBefore(button, dev)).toBe(true);
    });
});

function comesBefore(first: Element, second: Element): boolean {
    const all = Array.from(document.querySelectorAll("*"));
    return all.indexOf(first) < all.indexOf(second);
}
