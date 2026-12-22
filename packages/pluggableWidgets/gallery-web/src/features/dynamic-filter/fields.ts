import { Big } from "big.js";
import { FieldKind, FieldOption, FilterField } from "./core";
import { DynamicFilterFieldsType } from "../../../typings/GalleryProps";

const KIND_BY_TYPE: Record<string, FieldKind | undefined> = {
    String: "string",
    Integer: "number",
    Long: "number",
    Decimal: "number",
    AutoNumber: "number",
    DateTime: "date",
    Boolean: "boolean",
    Enum: "enum"
};

/** Turns the attributes the developer listed into fields the filter can use. Unsupported types are skipped. */
export function toFilterFields(items: DynamicFilterFieldsType[]): FilterField[] {
    return items.flatMap(item => {
        const { attribute } = item;
        const kind = KIND_BY_TYPE[attribute.type];
        if (!kind) {
            return [];
        }

        const id = String(attribute.id);
        const field: FilterField = {
            id,
            label: item.label?.value || id,
            kind,
            attribute
        };

        if (kind === "boolean" || kind === "enum") {
            field.options = optionsOf(item);
        }

        if (kind === "number") {
            field.parseNumber = text => {
                const result = attribute.formatter.parse(text);
                return result.valid ? (result.value as Big | undefined) : undefined;
            };
        }

        return [field];
    });
}

function optionsOf({ attribute }: DynamicFilterFieldsType): FieldOption[] {
    const universe = (attribute.universe ?? []) as Array<string | boolean>;
    const format = attribute.formatter.format as (value?: string | boolean) => string;

    return universe.map(value => ({ value: String(value), caption: format(value) || String(value) }));
}
