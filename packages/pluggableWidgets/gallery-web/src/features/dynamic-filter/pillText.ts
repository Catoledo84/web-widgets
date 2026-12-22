import { Combine, valueCount } from "./core";
import { ActiveRule } from "./core/DynamicFilterModel";
import { operatorLabel, texts } from "./texts";

/** Text of a pill, for example label `AND · Name` and value `contains “blue”`. */
export function pillText({ rule, field }: ActiveRule, combine?: Combine): { label: string; value: string } {
    const format = (raw: string): string => {
        if (field.kind === "boolean" || field.kind === "enum") {
            return field.options?.find(option => option.value === raw)?.caption ?? raw;
        }
        if (field.kind === "date") {
            // A date input gives yyyy-mm-dd. Build a local date, so the day does not shift with the time zone.
            const [year, month, day] = raw.split("-").map(Number);
            return new Date(year, month - 1, day).toLocaleDateString();
        }
        return field.kind === "string" ? `“${raw}”` : raw;
    };

    const count = valueCount(rule.operator);
    const values = [rule.value, rule.valueTo].slice(0, count).map(format).join(" – ");
    const prefix = combine ? `${combine === "or" ? texts.or : texts.and} · `.toUpperCase() : "";

    return {
        label: prefix + field.label,
        value: [operatorLabel(field.kind, rule.operator), values].filter(Boolean).join(" ")
    };
}
