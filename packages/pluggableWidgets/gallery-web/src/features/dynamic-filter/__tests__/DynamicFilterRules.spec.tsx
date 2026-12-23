import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { ContainerProvider } from "brandi-react";
import { FilterCondition } from "mendix/filters";
import { and, attribute, contains, equals, literal, or } from "./filter-builders.mock";
import { activeField, ageField, birthField, nameField, statusField } from "./fixtures";
import { GalleryContainerProps } from "../../../../typings/GalleryProps";
import { createGalleryContainer } from "../../../model/containers/createGalleryContainer";
import { GY_TOKENS as GY } from "../../../model/tokens";
import { mockContainerProps } from "../../../utils/mock-container-props";
import { DynamicFilterBar } from "../DynamicFilterBar";

// Real condition shapes instead of the tools' mock, which returns undefined for every builder.
jest.mock("mendix/filters/builders", () => jest.requireActual("./filter-builders.mock"));

const FIELDS = [nameField, ageField, birthField, activeField, statusField];

interface Rendered {
    user: UserEvent;
    filter: () => FilterCondition | undefined;
    addPlaceholderFilter: (condition: FilterCondition) => void;
}

async function renderOpen(props: Partial<GalleryContainerProps> = {}): Promise<Rendered> {
    const [container] = createGalleryContainer({
        ...mockContainerProps(),
        dynamicFilterEnabled: true,
        dynamicFilterFields: FIELDS,
        ...props
    });
    const user = userEvent.setup();

    render(
        <ContainerProvider container={container} isolated>
            <DynamicFilterBar />
        </ContainerProvider>
    );
    await user.click(screen.getByRole("button", { name: "Filters" }));

    return {
        user,
        filter: () => container.get(GY.combinedFilter).filter,
        addPlaceholderFilter: condition =>
            container.get(GY.filterHost).observe("placeholder-filter", {
                condition,
                toJSON: () => undefined,
                fromJSON: () => {},
                fromViewState: () => {}
            })
    };
}

const row = (n: number): HTMLElement => screen.getByRole("group", { name: `Condition ${n}` });
const inRow = (n: number, role: "combobox" | "textbox", name: string): HTMLElement =>
    within(row(n)).getByRole(role, { name });

describe("DynamicFilterRules", () => {
    describe("panel", () => {
        it("opens with one empty condition for the first attribute", async () => {
            await renderOpen();

            expect(within(row(1)).getByText("Where")).toBeTruthy();
            expect((inRow(1, "combobox", "Field") as HTMLSelectElement).value).toBe("name");
            expect((inRow(1, "combobox", "Operator") as HTMLSelectElement).value).toBe("contains");
            expect((inRow(1, "textbox", "Value") as HTMLInputElement).value).toBe("");
            expect(screen.queryByRole("group", { name: "Condition 2" })).toBeNull();
        });

        it("lists the configured attributes by their label", async () => {
            await renderOpen();

            const options = within(inRow(1, "combobox", "Field")).getAllByRole("option");

            expect(options.map(o => o.textContent)).toEqual(["Name", "Age", "Birthday", "Active", "Status"]);
        });

        it("filters nothing until a value is entered", async () => {
            const { filter } = await renderOpen();

            expect(filter()).toBeUndefined();
        });
    });

    describe("live filtering on desktop", () => {
        it("applies a typed value to the data after typing pauses", async () => {
            const { user, filter } = await renderOpen();

            await user.type(inRow(1, "textbox", "Value"), "ann");

            await waitFor(() => expect(filter()).toEqual(contains(attribute("name"), literal("ann"))));
        });

        it("has no Apply button", async () => {
            await renderOpen();

            expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
        });

        it("shows only the title, with no hint texts, Clear all or Done", async () => {
            await renderOpen();

            expect(screen.getByRole("heading", { name: "Filters" })).toBeTruthy();
            expect(screen.queryByText(/Results update|Each rule/)).toBeNull();
            expect(screen.queryByRole("button", { name: /Clear all|Done/ })).toBeNull();
        });

        it("closes the panel with the close button", async () => {
            const { user } = await renderOpen();

            await user.click(screen.getByRole("button", { name: "Close" }));

            expect(screen.queryByRole("group", { name: "Filters" })).toBeNull();
        });

        it("deletes every condition with Remove all and leaves one empty condition", async () => {
            const { user, filter } = await renderOpen();
            await user.type(inRow(1, "textbox", "Value"), "ann");
            await user.click(screen.getByRole("button", { name: /Add filter/ }));
            await waitFor(() => expect(filter()).toBeDefined());

            await user.click(screen.getByRole("button", { name: /Remove all/ }));

            expect(screen.queryByRole("group", { name: "Condition 2" })).toBeNull();
            expect((inRow(1, "textbox", "Value") as HTMLInputElement).value).toBe("");
            await waitFor(() => expect(filter()).toBeUndefined());
        });

        it("applies an operator or field change at once", async () => {
            const { user, filter } = await renderOpen();
            await user.type(inRow(1, "textbox", "Value"), "ann");
            await waitFor(() => expect(filter()).toBeDefined());

            await user.selectOptions(inRow(1, "combobox", "Operator"), "equals");

            expect(filter()).toEqual(equals(attribute("name"), literal("ann")));
        });
    });

    describe("with an Apply button", () => {
        it("keeps the data as it is until Apply, then applies and closes the panel", async () => {
            const { user, filter } = await renderOpen({ dynamicFilterApplyMode: "button" });

            await user.type(inRow(1, "textbox", "Value"), "ann");
            await new Promise(resolve => setTimeout(resolve, 400));
            expect(filter()).toBeUndefined();

            await user.click(screen.getByRole("button", { name: "Apply" }));

            expect(filter()).toEqual(contains(attribute("name"), literal("ann")));
            expect(screen.queryByRole("group", { name: "Filters" })).toBeNull();
        });

        it("is also used on phone width in Auto mode", async () => {
            const width = window.innerWidth;
            window.innerWidth = 500;

            try {
                await renderOpen();

                expect(screen.getByRole("button", { name: "Apply" })).toBeTruthy();
            } finally {
                window.innerWidth = width;
            }
        });

        it("uses the configured captions", async () => {
            const { dynamic } = await import("@mendix/widget-plugin-test-utils");
            await renderOpen({
                dynamicFilterApplyMode: "button",
                dynamicFilterApplyCaption: dynamic.available("Show results"),
                dynamicFilterAddConditionCaption: dynamic.available("More"),
                dynamicFilterClearAllCaption: dynamic.available("Reset")
            });

            expect(screen.getByRole("button", { name: "Show results" })).toBeTruthy();
            expect(screen.getByRole("button", { name: "More" })).toBeTruthy();
            expect(screen.getByRole("button", { name: "Reset" })).toBeTruthy();
        });
    });

    describe("conditions", () => {
        it("adds and removes conditions", async () => {
            const { user } = await renderOpen();

            await user.click(screen.getByRole("button", { name: /Add filter/ }));
            expect(row(2)).toBeTruthy();

            await user.click(screen.getByRole("button", { name: "Remove condition 2" }));
            expect(screen.queryByRole("group", { name: "Condition 2" })).toBeNull();
        });

        it("moves focus to Add condition after a removal", async () => {
            const { user } = await renderOpen();
            await user.click(screen.getByRole("button", { name: /Add filter/ }));

            await user.click(screen.getByRole("button", { name: "Remove condition 1" }));

            expect(document.activeElement).toBe(screen.getByRole("button", { name: /Add filter/ }));
        });

        it("shows the operators that fit the attribute type", async () => {
            const { user } = await renderOpen();

            await user.selectOptions(inRow(1, "combobox", "Field"), "age");

            const labels = within(inRow(1, "combobox", "Operator"))
                .getAllByRole("option")
                .map(o => o.textContent);
            expect(labels).toContain("between");
            expect(labels).not.toContain("contains");
        });

        it("asks for two values for between and none for is empty", async () => {
            const { user } = await renderOpen();
            await user.selectOptions(inRow(1, "combobox", "Field"), "age");

            await user.selectOptions(inRow(1, "combobox", "Operator"), "between");
            expect(inRow(1, "textbox", "From")).toBeTruthy();
            expect(inRow(1, "textbox", "To")).toBeTruthy();

            await user.selectOptions(inRow(1, "combobox", "Operator"), "is empty");
            expect(within(row(1)).queryByRole("textbox")).toBeNull();
        });

        it("offers the values of a choice attribute", async () => {
            const { user, filter } = await renderOpen();
            await user.selectOptions(inRow(1, "combobox", "Field"), "status");

            await user.selectOptions(inRow(1, "combobox", "Value"), "open");

            expect(filter()).toEqual(equals(attribute("status"), literal("open")));
        });

        it("filters on a date by its day", async () => {
            const { user, filter } = await renderOpen();
            await user.selectOptions(inRow(1, "combobox", "Field"), "birth");

            await user.type(within(row(1)).getByLabelText("Value"), "2026-03-10");

            await waitFor(() => expect(filter()).toBeDefined());
            expect(filter()).toMatchObject({ name: "and" });
        });
    });

    describe("combining conditions", () => {
        async function twoConditions(props: Partial<GalleryContainerProps> = {}): Promise<Rendered> {
            const rendered = await renderOpen(props);
            await rendered.user.type(inRow(1, "textbox", "Value"), "ann");
            await rendered.user.click(screen.getByRole("button", { name: /Add filter/ }));
            await rendered.user.selectOptions(inRow(2, "combobox", "Field"), "age");
            await rendered.user.type(inRow(2, "textbox", "Value"), "30");
            return rendered;
        }

        it("joins conditions with AND until the user chooses OR", async () => {
            const { user, filter } = await twoConditions();
            await waitFor(() => expect(filter()).toMatchObject({ name: "and" }));

            await user.selectOptions(within(row(2)).getByRole("combobox", { name: /Combine/ }), "or");

            expect(filter()).toMatchObject({ name: "or" });
        });

        it("lets the user choose on condition 2 only, and shows the choice locked from condition 3", async () => {
            const { user } = await twoConditions();
            await user.click(screen.getByRole("button", { name: /Add filter/ }));

            const second = within(row(2)).getByRole("combobox", { name: "Combine with previous conditions" });
            const third = within(row(3)).getByRole("combobox", {
                name: "Combined with AND, same for all conditions"
            }) as HTMLSelectElement;
            expect((second as HTMLSelectElement).disabled).toBe(false);
            expect(third.disabled).toBe(true);

            await user.selectOptions(second, "or");

            expect(third.value).toBe("or");
            expect(third.getAttribute("aria-label")).toBe("Combined with OR, same for all conditions");
            expect(third.title).toBe("Combined with OR, same for all conditions");
        });

        it("locks the choice to AND when the developer allows only AND", async () => {
            const { filter } = await twoConditions({ dynamicFilterCombineRules: "and" });

            const combine = within(row(2)).getByRole("combobox", {
                name: "Combined with AND, same for all conditions"
            }) as HTMLSelectElement;
            expect(combine.disabled).toBe(true);
            expect(combine.value).toBe("and");
            await waitFor(() => expect(filter()).toMatchObject({ name: "and" }));
        });

        it("ignores a condition that has no value yet", async () => {
            const { user, filter } = await renderOpen();
            await user.type(inRow(1, "textbox", "Value"), "ann");
            await user.click(screen.getByRole("button", { name: /Add filter/ }));

            await waitFor(() => expect(filter()).toEqual(contains(attribute("name"), literal("ann"))));
        });
    });

    describe("Remove all", () => {
        it("removes the conditions and the filter", async () => {
            const { user, filter } = await renderOpen();
            await user.type(inRow(1, "textbox", "Value"), "ann");
            await waitFor(() => expect(filter()).toBeDefined());

            await user.click(screen.getByRole("button", { name: "Remove all" }));

            expect(filter()).toBeUndefined();
            expect((inRow(1, "textbox", "Value") as HTMLInputElement).value).toBe("");
        });
    });

    describe("with filter widgets in the Filters placeholder", () => {
        it("applies both, joined with AND", async () => {
            const { user, filter, addPlaceholderFilter } = await renderOpen();
            const placeholder = equals(attribute("age"), literal(7)) as unknown as FilterCondition;
            addPlaceholderFilter(placeholder);

            await user.type(inRow(1, "textbox", "Value"), "ann");

            await waitFor(() =>
                expect(filter()).toEqual(and(placeholder, contains(attribute("name"), literal("ann"))))
            );
        });

        it("leaves the placeholder filter alone when the dynamic filter is cleared", async () => {
            const { user, filter, addPlaceholderFilter } = await renderOpen();
            const placeholder = equals(attribute("age"), literal(7)) as unknown as FilterCondition;
            addPlaceholderFilter(placeholder);
            await user.type(inRow(1, "textbox", "Value"), "ann");
            await waitFor(() => expect(filter()).toMatchObject({ name: "and" }));

            await user.click(screen.getByRole("button", { name: "Remove all" }));

            expect(filter()).toEqual(placeholder);
        });
    });

    describe("when dynamic filtering is off", () => {
        it("adds no filter of its own", () => {
            const [container] = createGalleryContainer({
                ...mockContainerProps(),
                dynamicFilterEnabled: false,
                dynamicFilterFields: FIELDS
            });

            expect(container.get(GY.combinedFilter).filter).toBeUndefined();
        });

        it("still combines with the placeholder filters as before", () => {
            const [container] = createGalleryContainer({ ...mockContainerProps(), dynamicFilterEnabled: false });
            const condition = or(equals(attribute("a"), literal(1))) as unknown as FilterCondition;
            container.get(GY.filterHost).observe("x", {
                condition,
                toJSON: () => undefined,
                fromJSON: () => {},
                fromViewState: () => {}
            });

            expect(container.get(GY.combinedFilter).filter).toEqual(condition);
        });
    });
});
