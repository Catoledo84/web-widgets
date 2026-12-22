import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { ContainerProvider } from "brandi-react";
import { FilterCondition } from "mendix/filters";
import { nameField } from "./fixtures";
import { GalleryContainerProps } from "../../../../typings/GalleryProps";
import { createGalleryContainer } from "../../../model/containers/createGalleryContainer";
import { GY_TOKENS as GY } from "../../../model/tokens";
import { mockContainerProps } from "../../../utils/mock-container-props";
import { DynamicFilterBar } from "../DynamicFilterBar";

jest.mock("mendix/filters/builders", () => jest.requireActual("./filter-builders.mock"));

async function renderFiltered(
    props: Partial<GalleryContainerProps> = {},
    values = ["black", "blue"]
): Promise<{ user: UserEvent; filter: () => FilterCondition | undefined }> {
    const [container] = createGalleryContainer({
        ...mockContainerProps(),
        dynamicFilterEnabled: true,
        dynamicFilterFields: [nameField],
        ...props
    });
    const user = userEvent.setup();

    render(
        <ContainerProvider container={container} isolated>
            <DynamicFilterBar />
        </ContainerProvider>
    );
    await user.click(screen.getByRole("button", { name: "Filters" }));
    for (const [index, value] of values.entries()) {
        if (index > 0) {
            await user.click(screen.getByRole("button", { name: /Add filter/ }));
        }
        const row = screen.getByRole("group", { name: `Condition ${index + 1}` });
        await user.type(within(row).getByRole("textbox"), value);
    }
    const apply = screen.queryByRole("button", { name: "Apply" });
    if (apply) {
        await user.click(apply);
    } else {
        await user.click(screen.getByRole("button", { name: "Close" }));
    }
    await screen.findByRole("group", { name: "Active filters" });

    return { user, filter: () => container.get(GY.combinedFilter).filter };
}

const pill = (name: string): HTMLElement => screen.getByRole("button", { name });

describe("DynamicFilterPills", () => {
    it("shows nothing while nothing is filtered", () => {
        const [container] = createGalleryContainer({
            ...mockContainerProps(),
            dynamicFilterEnabled: true,
            dynamicFilterFields: [nameField]
        });
        render(
            <ContainerProvider container={container} isolated>
                <DynamicFilterBar />
            </ContainerProvider>
        );

        expect(screen.queryByRole("group", { name: "Active filters" })).toBeNull();
    });

    it("shows a pill per condition, with AND from the second one", async () => {
        await renderFiltered();

        await waitFor(() => expect(pill("Edit filter: AND · Name: contains “blue”")).toBeTruthy());
        expect(pill("Edit filter: Name: contains “black”")).toBeTruthy();
    });

    it("removes one condition from the data and moves focus to the next pill", async () => {
        const { user, filter } = await renderFiltered();
        await screen.findByRole("button", { name: "Remove filter: AND · Name: contains “blue”" });

        await user.click(pill("Remove filter: Name: contains “black”"));

        expect(JSON.stringify(filter())).not.toContain("black");
        expect(JSON.stringify(filter())).toContain("blue");
        await waitFor(() => expect(document.activeElement).toBe(pill("Remove filter: Name: contains “blue”")));
    });

    it("clears everything with Clear all and moves focus to the Filters button", async () => {
        const { user, filter } = await renderFiltered();

        await user.click(pill("Clear all"));

        expect(filter()).toBeUndefined();
        expect(screen.queryByRole("group", { name: "Active filters" })).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(pill("Filters")));
    });

    it("opens the panel on the condition of the pill that was clicked", async () => {
        const { user } = await renderFiltered();

        await user.click(await screen.findByRole("button", { name: "Edit filter: AND · Name: contains “blue”" }));

        const row = screen.getByRole("group", { name: "Condition 2" });
        expect(document.activeElement).toBe(within(row).getByRole("textbox"));
    });

    it("removes a condition at once when changes wait for Apply", async () => {
        const { user, filter } = await renderFiltered({ dynamicFilterApplyMode: "button" }, ["black"]);

        await user.click(pill("Remove filter: Name: contains “black”"));

        expect(filter()).toBeUndefined();
    });
});
