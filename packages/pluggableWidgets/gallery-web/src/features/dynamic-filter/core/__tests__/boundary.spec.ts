import { readdirSync, readFileSync } from "fs";
import { join } from "path";

/**
 * The filter core must not depend on the Gallery, so it can be moved to a shared package later.
 * Inside the core only `./` imports are allowed. Anything else must be a package.
 */
describe("dynamic filter core", () => {
    const dir = join(__dirname, "..");
    const files = readdirSync(dir).filter(file => /\.tsx?$/.test(file));

    it("has files to check", () => {
        expect(files.length).toBeGreaterThan(0);
    });

    it.each(files)("%s imports no Gallery code", file => {
        const source = readFileSync(join(dir, file), "utf8");
        const imports = [...source.matchAll(/from\s+"([^"]+)"/g)].map(match => match[1]);
        const outside = imports.filter(path => path.startsWith("../"));

        expect(outside).toEqual([]);
    });
});
