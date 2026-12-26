import fs from "node:fs/promises";

// The mimetype sent by the browser can be faked, so look at the first bytes of the file.
export async function sniffMime(filePath) {
    const handle = await fs.open(filePath, "r");
    try {
        const { buffer, bytesRead } = await handle.read(Buffer.alloc(8), 0, 8, 0);
        const b = buffer.subarray(0, bytesRead);
        if (b.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
        if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
        if (b[0] === 0x89 && b.subarray(1, 4).toString("latin1") === "PNG") return "image/png";
        return null;
    } finally {
        await handle.close();
    }
}
