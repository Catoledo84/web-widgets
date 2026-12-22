import { Properties } from "@mendix/pluggable-widgets-tools";
import { ContainerProps, RowLayoutProps } from "@mendix/widget-plugin-platform/preview/structure-preview-api";
import { DynamicFilterFieldsPreviewType, GalleryPreviewProps } from "../../typings/GalleryProps";
import { check, getPreview, getProperties } from "../Gallery.editorConfig";

const dynamicKeys = [
    "dynamicFilterFields",
    "dynamicFilterTrigger",
    "dynamicFilterButtonPosition",
    "dynamicFilterApplyMode",
    "dynamicFilterCombineRules",
    "dynamicFilterShowResultCount",
    "dynamicFilterButtonCaption",
    "dynamicFilterAddConditionCaption",
    "dynamicFilterApplyCaption",
    "dynamicFilterClearAllCaption",
    "dynamicFilterPanelTitle"
];

function defaultProperties(): Properties {
    return [
        {
            caption: "Dynamic filtering",
            properties: [
                { key: "dynamicFilterEnabled", caption: "Enable dynamic filtering" },
                ...dynamicKeys.map(key => ({ key, caption: key }))
            ]
        }
    ];
}

function visibleKeys(properties: Properties): string[] {
    return properties.flatMap(group => (group.properties ?? []).map(property => property.key));
}

function field(attribute: string): DynamicFilterFieldsPreviewType {
    return { attribute, label: attribute };
}

function values(overrides: Partial<GalleryPreviewProps> = {}): GalleryPreviewProps {
    return {
        desktopItems: 1,
        tabletItems: 1,
        phoneItems: 1,
        itemSelection: "None",
        onClickTrigger: "double",
        showEmptyPlaceholder: "none",
        pagination: "buttons",
        pagingPosition: "bottom",
        storeFilters: false,
        storeSort: false,
        useCustomPagination: false,
        filtersPlaceholder: { widgetCount: 0, renderer: () => null },
        content: { widgetCount: 0, renderer: () => null },
        emptyPlaceholder: { widgetCount: 0, renderer: () => null },
        dynamicFilterEnabled: false,
        dynamicFilterFields: [],
        dynamicFilterTrigger: "button",
        dynamicFilterButtonPosition: "start",
        dynamicFilterButtonCaption: "",
        ...overrides
    } as unknown as GalleryPreviewProps;
}

describe("Gallery.editorConfig dynamic filtering", () => {
    describe("getProperties", () => {
        test("hides every dynamic filtering property except the switch when disabled", () => {
            const props = values({ dynamicFilterEnabled: false });
            const result = getProperties(props, defaultProperties());

            expect(visibleKeys(result)).toEqual(["dynamicFilterEnabled"]);
        });

        test("shows all properties when enabled with the built-in button", () => {
            const props = values({ dynamicFilterEnabled: true, dynamicFilterTrigger: "button" });
            const result = getProperties(props, defaultProperties());

            expect(visibleKeys(result)).toEqual(["dynamicFilterEnabled", ...dynamicKeys]);
        });

        test("hides the button position and caption when the trigger is none", () => {
            const props = values({ dynamicFilterEnabled: true, dynamicFilterTrigger: "none" });
            const result = getProperties(props, defaultProperties());

            expect(visibleKeys(result)).not.toContain("dynamicFilterButtonPosition");
            expect(visibleKeys(result)).not.toContain("dynamicFilterButtonCaption");
            expect(visibleKeys(result)).toContain("dynamicFilterApplyMode");
        });
    });

    describe("check", () => {
        const dynamicProblems = (props: GalleryPreviewProps): ReturnType<typeof check> =>
            check(props).filter(problem => problem.property?.startsWith("dynamicFilter"));

        test("reports nothing when disabled, even with no attributes", () => {
            expect(dynamicProblems(values({ dynamicFilterEnabled: false }))).toEqual([]);
        });

        test("reports an error when enabled without attributes", () => {
            const problems = dynamicProblems(values({ dynamicFilterEnabled: true, dynamicFilterFields: [] }));

            expect(problems).toHaveLength(1);
            expect(problems[0]).toMatchObject({ severity: "error", property: "dynamicFilterFields" });
        });

        test("reports an error for duplicate attributes", () => {
            const problems = dynamicProblems(
                values({ dynamicFilterEnabled: true, dynamicFilterFields: [field("Name"), field("Name")] })
            );

            expect(problems).toHaveLength(1);
            expect(problems[0].message).toMatch(/only once/);
        });

        test("reports an error for an entry without an attribute", () => {
            const problems = dynamicProblems(
                values({ dynamicFilterEnabled: true, dynamicFilterFields: [field("Name"), field("")] })
            );

            expect(problems).toHaveLength(1);
            expect(problems[0].message).toMatch(/Select an attribute/);
        });

        test("reports nothing for a valid setup", () => {
            expect(
                dynamicProblems(values({ dynamicFilterEnabled: true, dynamicFilterFields: [field("Name")] }))
            ).toEqual([]);
        });
    });

    describe("getPreview", () => {
        const rows = (props: GalleryPreviewProps): ContainerProps["children"] =>
            (getPreview(props, false) as ContainerProps).children;

        test("has no filter bar row when disabled", () => {
            const enabled = rows(values({ dynamicFilterEnabled: true }))!.length;

            expect(rows(values({ dynamicFilterEnabled: false }))).toHaveLength(enabled - 1);
        });

        test("has no filter bar row when the trigger is none", () => {
            const enabled = rows(values({ dynamicFilterEnabled: true }))!.length;

            expect(rows(values({ dynamicFilterEnabled: true, dynamicFilterTrigger: "none" }))).toHaveLength(
                enabled - 1
            );
        });

        test("places the bar row after the title and before the Filters placeholder", () => {
            const children = rows(values({ dynamicFilterEnabled: true, dynamicFilterButtonCaption: "Refine" }))!;
            const bar = children[1] as RowLayoutProps;

            expect(bar.type).toBe("RowLayout");
            expect(JSON.stringify(bar)).toContain("Refine");
        });

        test("puts the button first for the left position and last for the right position", () => {
            const left = rows(values({ dynamicFilterEnabled: true, dynamicFilterButtonPosition: "start" }))![1];
            const right = rows(values({ dynamicFilterEnabled: true, dynamicFilterButtonPosition: "end" }))![1];

            expect((left as RowLayoutProps).children[0]).toMatchObject({ borders: true });
            expect((right as RowLayoutProps).children[1]).toMatchObject({ borders: true });
        });

        test("falls back to the default caption", () => {
            const bar = rows(values({ dynamicFilterEnabled: true, dynamicFilterButtonCaption: "" }))![1];

            expect(JSON.stringify(bar)).toContain("Filters");
        });
    });
});
