import fs from "node:fs/promises";
import path from "node:path";
import { createWorker } from "tesseract.js";

import { UPLOAD_ROOT } from "../../middleware/upload.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const normalizeText = (text) =>
  text
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const extractFields = (text, documentType) => {
  const extracted = {};

  // Extract applicant name where a labelled field exists.
  const nameMatch = text.match(
    /(?:applicant\s*name|student\s*name|name)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,80})/i
  );

  if (nameMatch) {
    extracted.name = nameMatch[1].trim();
  }

  // Extract income.
  if (documentType === "income_certificate") {
    const incomeMatch = text.match(
      /(?:annual\s+income|family\s+income|total\s+income|income)\s*[:\-]?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+)/i
    );

    if (incomeMatch) {
      extracted.income = Number(
        incomeMatch[1].replace(/,/g, "")
      );
    }
  }

  // Extract marks.
  if (documentType === "marksheet") {
    const marksMatch = text.match(
      /(?:percentage|aggregate|total\s+percentage|marks\s*percentage)\s*[:\-]?\s*([\d.]+)\s*%?/i
    );

    if (marksMatch) {
      extracted.marks = Number(marksMatch[1]);
    }
  }

  return extracted;
};

const extractDocumentData = async (document) => {
  const safeFileName = path.basename(document.filePath);

  const filePath = path.join(
    UPLOAD_ROOT,
    safeFileName
  );

  await fs.access(filePath);

  let text = "";
  let ocrConfidence = null;
  const warnings = [];

  if (document.mimeType === "application/pdf") {
    const buffer = await fs.readFile(filePath);
    const result = await pdfParse(buffer);

    text = normalizeText(result.text);

    if (!text) {
      warnings.push(
        "PDF contains no extractable text. Scanned PDF OCR is not implemented yet."
      );
    }
  } else if (
    document.mimeType === "image/jpeg" ||
    document.mimeType === "image/png"
  ) {
    const worker = await createWorker("eng");

    try {
      const result = await worker.recognize(filePath);

      text = normalizeText(result.data.text);

      ocrConfidence =
        typeof result.data.confidence === "number"
          ? result.data.confidence / 100
          : null;
    } finally {
      await worker.terminate();
    }
  } else {
    throw new Error("Unsupported document format");
  }

  const extracted = extractFields(text, document.type);

  const requiredFields = {
    income_certificate: ["income"],
    marksheet: ["name", "marks"],
    caste_certificate: ["name"],
    admission_letter: ["name"],
    id_proof: ["name"],
  };

  const missingFields = (
    requiredFields[document.type] ?? []
  ).filter((field) => extracted[field] === undefined);

  if (missingFields.length) {
    warnings.push(
      `Could not extract: ${missingFields.join(", ")}`
    );
  }

  const confidence = {};

  if (ocrConfidence !== null) {
    for (const field of Object.keys(extracted)) {
      confidence[field] = ocrConfidence;
    }
  }

  return {
    success: text.length > 0,
    documentType: document.type,
    extracted,
    confidence,
    legible: text.length > 0,
    warnings,
  };
};

export { extractDocumentData };
