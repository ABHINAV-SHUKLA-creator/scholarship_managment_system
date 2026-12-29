import { Document } from "../../models/Document.js";
import { SEVERITY } from "../../config/constants.js";

const detectFraudSignals = async (application, documents = []) => {
  const flags = [];
  const checks = [];

  const addFlag = (code, message, documentType = null) => {
    flags.push({
      code,
      severity: SEVERITY.REVIEW,
      message,
      documentType,
    });
  };

  const addCheck = (code, passed, detail) => {
    checks.push({
      code,
      passed,
      detail,
    });
  };

  const currentDocuments = documents.filter(
    (document) => document.isCurrent !== false
  );

  // 1. Detect suspected document tampering.
  for (const document of currentDocuments) {
    if (document.tamperingSuspected === true) {
      addFlag(
        "DOCUMENT_TAMPERING_SIGNAL",
        `Potential document tampering was detected in ${document.type}. Manual examination is required.`,
        document.type
      );

      addCheck(
        `TAMPERING_${document.type}`,
        false,
        "Document has a tampering indicator."
      );
    }
  }

  // 2. Detect document type inconsistencies.
  for (const document of currentDocuments) {
    if (
      document.detectedType &&
      document.detectedType !== document.type
    ) {
      addFlag(
        "DOCUMENT_TYPE_MISMATCH",
        `Uploaded document is labelled ${document.type}, but the detected type is ${document.detectedType}.`,
        document.type
      );

      addCheck(
        `DOCUMENT_TYPE_${document.type}`,
        false,
        "Uploaded and detected document types differ."
      );
    }
  }

  // 3. Detect identical files across different applications.
  const hashes = [
    ...new Set(
      currentDocuments
        .map((document) => document.fileHash)
        .filter(Boolean)
    ),
  ];

  if (hashes.length > 0) {
    const reusedDocuments = await Document.find({
      fileHash: { $in: hashes },
      applicationId: { $ne: application._id },
      isCurrent: true,
    })
      .select("applicationId type fileHash")
      .lean();

    const reusedHashes = new Set(
      reusedDocuments.map((document) => document.fileHash)
    );

    for (const document of currentDocuments) {
      if (reusedHashes.has(document.fileHash)) {
        addFlag(
          "DOCUMENT_REUSE_ACROSS_APPLICATIONS",
          `An identical file hash was found in another application. Verify whether the document was legitimately shared or reused.`,
          document.type
        );

        addCheck(
          `DOCUMENT_REUSE_${document.type}`,
          false,
          "Identical file content exists in another application."
        );
      }
    }
  }

  // 4. Detect missing file integrity information.
  for (const document of currentDocuments) {
    if (!document.fileHash) {
      addFlag(
        "MISSING_FILE_HASH",
        `File integrity information is missing for ${document.type}.`,
        document.type
      );

      addCheck(
        `FILE_HASH_${document.type}`,
        false,
        "Document hash is missing."
      );
    }
  }

  return {
    riskDetected: flags.length > 0,
    riskCount: flags.length,
    checks,
    flags,
  };
};

export { detectFraudSignals };
