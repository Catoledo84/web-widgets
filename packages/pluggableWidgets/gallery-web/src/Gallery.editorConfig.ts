import { hidePropertiesIn, hidePropertyIn, Problem, Properties } from "@mendix/pluggable-widgets-tools";
import {
    ContainerProps,
    datasource,
    DropZoneProps,
    RowLayoutProps,
    structurePreviewPalette,
    StructurePreviewProps
} from "@mendix/widget-plugin-platform/preview/structure-preview-api";
import { GalleryPreviewProps } from "../typings/GalleryProps";

export function getProperties(values: GalleryPreviewProps, defaultProperties: Properties): Properties {
    if (values.showEmptyPlaceholder === "none") {
        hidePropertyIn(defaultProperties, values, "emptyPlaceholder");
    }

    if (values.itemSelection === "None") {
        hidePropertiesIn(defaultProperties, values, ["onSelectionChange", "itemSelectionMode"]);
        hidePropertyIn(defaultProperties, values, "autoSelect");
    }

    if (values.itemSelection !== "Multi") {
        hidePropertiesIn(defaultProperties, values, [
            "keepSelection",
            "selectionCountPosition",
            "clearSelectionButtonLabel"
        ]);
    }

    const usePersonalization = values.storeFilters || values.storeSort;
    if (!usePersonalization) {
        hidePropertiesIn(defaultProperties, values, ["stateStorageType", "stateStorageAttr", "onConfigurationChange"]);
    } else if (values.stateStorageType === "localStorage") {
        hidePropertyIn(defaultProperties, values, "stateStorageAttr");
        hidePropertyIn(defaultProperties, values, "onConfigurationChange");
    }

    if (values.pagination === "buttons") {
        hidePropertyIn(defaultProperties, values, "showTotalCount");
        hidePropertyIn(defaultProperties, values, "dynamicItemCount");
    } else {
        hidePropertyIn(defaultProperties, values, "showPagingButtons");

        if (values.showTotalCount === false) {
            hidePropertyIn(defaultProperties, values, "pagingPosition");
        }

        hidePropertiesIn(defaultProperties, values, ["useCustomPagination", "customPagination"]);
    }

    if (values.pagination !== "loadMore") {
        hidePropertyIn(defaultProperties, values, "loadMoreButtonCaption");
    }

    if (!values.dynamicFilterEnabled) {
        hidePropertiesIn(defaultProperties, values, [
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
        ]);
    } else if (values.dynamicFilterTrigger === "none") {
        hidePropertiesIn(defaultProperties, values, ["dynamicFilterButtonPosition", "dynamicFilterButtonCaption"]);
    }

    return defaultProperties;
}

export function check(values: GalleryPreviewProps): Problem[] {
    const errors: Problem[] = [];
    if (!values.desktopItems || values.desktopItems < 1 || values.desktopItems > 12) {
        errors.push({
            property: "desktopItems",
            message: "Desktop items must be a number between 1 and 12"
        });
    }
    if (!values.phoneItems || values.phoneItems < 1 || values.phoneItems > 12) {
        errors.push({
            property: "phoneItems",
            message: "Phone items must be a number between 1 and 12"
        });
    }
    if (!values.tabletItems || values.tabletItems < 1 || values.tabletItems > 12) {
        errors.push({
            property: "tabletItems",
            message: "Tablet items must be a number between 1 and 12"
        });
    }
    if (values.itemSelection !== "None" && values.onClick && values.onClickTrigger === "single") {
        errors.push({
            severity: "error",
            property: "onClick",
            message:
                "The item click action is ambiguous. " +
                'Change "On click trigger" to "Double click" or set "Selection" to "None".'
        });
    }
    if (values.useCustomPagination && values.pagingPosition === "both") {
        errors.push({
            severity: "warning",
            property: "pagingPosition",
            message:
                "Custom pagination cannot be shown in both positions and will render below the gallery. " +
                'Set "Position of pagination" to "Above grid" or "Below grid" to choose a single position.'
        });
    }
    errors.push(...checkDynamicFiltering(values));

    return errors;
}

function checkDynamicFiltering(values: GalleryPreviewProps): Problem[] {
    if (!values.dynamicFilterEnabled) {
        return [];
    }

    const problems: Problem[] = [];
    const fields = values.dynamicFilterFields ?? [];

    if (fields.length === 0) {
        problems.push({
            severity: "error",
            property: "dynamicFilterFields",
            message: "Add at least one filterable attribute, or disable dynamic filtering."
        });
    }

    const attributes = fields.map(field => field.attribute).filter(attribute => attribute);
    if (new Set(attributes).size !== attributes.length) {
        problems.push({
            severity: "error",
            property: "dynamicFilterFields",
            message: "Each attribute can be listed only once."
        });
    }

    if (fields.some(field => !field.attribute)) {
        problems.push({
            severity: "error",
            property: "dynamicFilterFields",
            message: "Select an attribute for every filterable attribute entry."
        });
    }

    return problems;
}

export function getPreview(values: GalleryPreviewProps, isDarkMode: boolean): StructurePreviewProps {
    const palette = structurePreviewPalette[isDarkMode ? "dark" : "light"];
    const titleHeader: RowLayoutProps = {
        type: "RowLayout",
        columnSize: "fixed",
        backgroundColor: palette.background.topbarData,
        borders: true,
        borderWidth: 1,
        children: [
            {
                type: "Container",
                padding: 4,
                children: [
                    {
                        type: "Text",
                        content: "Gallery",
                        fontColor: palette.text.data
                    }
                ]
            }
        ]
    };
    const filters = {
        type: "RowLayout",
        columnSize: "fixed",
        borders: true,
        children: [
            {
                type: "DropZone",
                property: values.filtersPlaceholder,
                placeholder: "Place widgets like filter widget(s) and action button(s) here"
            } as DropZoneProps
        ]
    } as RowLayoutProps;

    const content = {
        type: "Container",
        borders: true,
        children: [
            {
                type: "RowLayout",
                columnSize: "fixed",
                children: [
                    {
                        type: "DropZone",
                        property: values.content,
                        placeholder: "Gallery item: Place widgets here"
                    } as DropZoneProps
                ]
            } as RowLayoutProps,
            {
                type: "RowLayout",
                columnSize: "grow",
                children: [
                    {
                        type: "Container",
                        grow: 1,
                        children: []
                    },
                    {
                        type: "Container",
                        grow: 0,
                        children: [
                            {
                                type: "Text",
                                content: `Desktop ${values.desktopItems} ${getSingularPlural(
                                    "Column",
                                    values.desktopItems!
                                )}, Tablet ${values.tabletItems} ${getSingularPlural(
                                    "Column",
                                    values.tabletItems!
                                )}, Phone ${values.phoneItems} ${getSingularPlural("Column", values.phoneItems!)}`,
                                fontColor: palette.text.secondary
                            }
                        ]
                    }
                ]
            } as RowLayoutProps
        ]
    } as ContainerProps;

    const footer =
        values.showEmptyPlaceholder === "custom"
            ? [
                  {
                      type: "RowLayout",
                      columnSize: "fixed",
                      borders: true,
                      children: [
                          {
                              type: "DropZone",
                              property: values.emptyPlaceholder,
                              placeholder: "Empty gallery message: Place widgets here"
                          } as DropZoneProps
                      ]
                  } as RowLayoutProps
              ]
            : [];

    const filterBar =
        values.dynamicFilterEnabled && values.dynamicFilterTrigger === "button"
            ? [getDynamicFilterBarPreview(values)]
            : [];

    return {
        type: "Container",
        children: [titleHeader, ...filterBar, filters, content, ...footer]
    };
}

function getDynamicFilterBarPreview(values: GalleryPreviewProps): RowLayoutProps {
    const button: ContainerProps = {
        type: "Container",
        borders: true,
        borderRadius: 4,
        padding: 4,
        grow: 0,
        backgroundColor: "#264AE5",
        children: [
            {
                type: "Text",
                content: values.dynamicFilterButtonCaption || "Filters",
                fontColor: "#FFFFFF"
            }
        ]
    };
    const spacer: ContainerProps = { type: "Container", grow: 1, children: [] };

    return {
        type: "RowLayout",
        columnSize: "grow",
        padding: 4,
        children: values.dynamicFilterButtonPosition === "end" ? [spacer, button] : [button, spacer]
    };
}

function getSingularPlural(word: string, elements: number): string {
    return elements > 1 ? word + "s" : word;
}

export function getCustomCaption(values: GalleryPreviewProps): string {
    type DsProperty = { caption?: string };
    const dsProperty: DsProperty = datasource(values.datasource)().property ?? {};
    return dsProperty.caption || "Gallery";
}
