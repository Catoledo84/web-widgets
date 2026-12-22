import { Big } from "big.js";
import { dynamic } from "@mendix/widget-plugin-test-utils";
import { DynamicFilterFieldsType } from "../../../../typings/GalleryProps";

type AttrType = "String" | "Integer" | "Decimal" | "DateTime" | "Boolean" | "Enum";

interface AttrOptions {
    id?: string;
    type: AttrType;
    label?: string;
    filterable?: boolean;
    universe?: Array<string | boolean>;
}

/** A configured "Filterable attributes" entry with just enough attribute metadata for the filter. */
export function fieldProp({ id, type, label, filterable = true, universe }: AttrOptions): DynamicFilterFieldsType {
    const attrId = id ?? `${type.toLowerCase()}Attr`;
    const attribute = {
        id: attrId,
        type,
        filterable,
        sortable: false,
        isList: false,
        universe,
        formatter: {
            format: (value?: unknown) => (value === undefined ? "" : String(value)),
            parse: (text: string) => {
                try {
                    return { valid: true, value: new Big(text) };
                } catch {
                    return { valid: false };
                }
            }
        },
        get: () => {
            throw new Error("not needed in tests");
        }
    };

    return {
        attribute: attribute as unknown as DynamicFilterFieldsType["attribute"],
        label: dynamic.available(label ?? attrId)
    };
}

export const nameField = fieldProp({ id: "name", type: "String", label: "Name" });
export const ageField = fieldProp({ id: "age", type: "Integer", label: "Age" });
export const birthField = fieldProp({ id: "birth", type: "DateTime", label: "Birthday" });
export const activeField = fieldProp({ id: "active", type: "Boolean", label: "Active", universe: [true, false] });
export const statusField = fieldProp({
    id: "status",
    type: "Enum",
    label: "Status",
    universe: ["open", "closed"]
});
