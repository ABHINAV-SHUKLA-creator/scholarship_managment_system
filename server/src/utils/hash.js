import crypto from "node:crypto";
import { createReadStream } from "node:fs";

export const sha256String = (value) => crypto.createHash("sha256").update(value).digest("hex");

// Streams the file, so a 5 MB upload never blocks the server like readFileSync does
export function sha256File(filePath) {
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash("sha256");
        createReadStream(filePath)
            .on("data", (chunk) => hash.update(chunk))
            .on("end", () => resolve(hash.digest("hex")))
            .on("error", reject);
    });
}
