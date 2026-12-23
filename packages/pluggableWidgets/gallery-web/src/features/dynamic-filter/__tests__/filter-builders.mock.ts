/**
 * Stand-in for `mendix/filters/builders` in tests.
 *
 * The tools' default mock returns `undefined` from every builder, so assertions on conditions would pass without
 * checking anything. This one returns plain objects shaped like the real conditions.
 */
type Arg = unknown;

const binary =
    (name: string) =>
    (arg1: Arg, arg2: Arg): object => ({ type: "function", name, arg1, arg2 });
const variadic =
    (name: string) =>
    (...args: Arg[]): object => ({ type: "function", name, args });

function valueType(value: unknown): string {
    if (value === undefined) {
        return "undefined";
    }

    switch ((value as object).constructor.name) {
        case "String":
            return "string";
        case "Number":
        case "Big":
            return "Numeric";
        case "Boolean":
            return "boolean";
        case "Date":
            return "DateTime";
        default:
            return "undefined";
    }
}

export const attribute = (attributeId: unknown): object => ({ type: "attribute", attributeId });
export const literal = (value: unknown): object => ({ type: "literal", value, valueType: valueType(value) });
export const empty = (): object => ({ type: "literal", value: undefined, valueType: "undefined" });
export const and = variadic("and");
export const or = variadic("or");
export const equals = binary("=");
export const notEqual = binary("!=");
export const greaterThan = binary(">");
export const greaterThanOrEqual = binary(">=");
export const lessThan = binary("<");
export const lessThanOrEqual = binary("<=");
export const contains = binary("contains");
export const startsWith = binary("starts-with");
export const endsWith = binary("ends-with");
