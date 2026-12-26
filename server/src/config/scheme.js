import { readFileSync } from "node:fs";

// Read with fs so it works on every Node version (JSON imports need extra syntax)
export const schemeConfig = JSON.parse(readFileSync(new URL("./scheme.config.json", import.meta.url), "utf8"));
