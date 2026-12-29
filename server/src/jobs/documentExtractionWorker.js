import { Worker } from "bullmq";

import { connection } from "./documentExtractionQueue.js";
import { Document } from "../models/Document.js";
import { extractDocumentData } from "../services/ai/extractionService.js";
import { Application } from "../models/Application.js";
import { STATUS } from "../config/constants.js";
import { enqueueVerification } from "./queue.js";

const triggerVerificationIfReady = async (applicationId) => {
  const application = await Application.findById(applicationId);

  if (!application) {
    console.warn(`Application ${applicationId} not found.`);
    return;
  }

  // Only submitted applications should enter verification.
  const eligibleStatuses = [
    STATUS.SUBMITTED,
    STATUS.RESUBMITTED,
    STATUS.UNDER_VERIFICATION,
  ];

  if (!eligibleStatuses.includes(application.status)) {
    return;
  }

  // Check whether any current document is still being processed.
  const pendingDocument = await Document.exists({
    applicationId,
    isCurrent: true,
    status: { $ne: "completed" },
  });

  if (pendingDocument) {
    return;
  }

  await enqueueVerification(
  application._id,
  application.submissionVersion
  );

  console.log(
    `All current documents extracted. Verification queued for ${applicationId}`
  );
};

const processDocumentExtraction = async (job) => {
  const { documentId } = job.data;

  const document = await Document.findById(documentId);

  if (!document) {
    console.warn(`Document ${documentId} not found. Skipping job.`);
    return;
  }

  // Mark document as processing
  document.status = "processing";
  await document.save();

  // Extract document information
  const result = await extractDocumentData(document);

  // Save extraction results
  document.extracted = result.extracted;
  document.confidence = result.confidence;
  document.legible = result.legible;
  document.aiNotes = result.warnings.join("; ");

  document.status = result.success ? "completed" : "failed";

  await document.save();
  if (result.success) {
    await triggerVerificationIfReady(document.applicationId);
  }

  console.log(
    `Document extraction ${document.status}: ${documentId}`
  );

  return {
    documentId,
    status: document.status,
    extractedFields: Object.keys(result.extracted),
  };
};

const documentExtractionWorker = new Worker(
  "document-extraction",
  processDocumentExtraction,
  {
    connection,
    concurrency: 3,
  }
);

// Log successful jobs
documentExtractionWorker.on("completed", (job, result) => {
  console.log("Document extraction completed:", result);
});

// Only mark the document failed after all retries are exhausted
documentExtractionWorker.on("failed", async (job, error) => {
  if (!job) return;

  const maxAttempts = job.opts.attempts ?? 1;

  if (job.attemptsMade >= maxAttempts) {
    try {
      await Document.updateOne(
        { _id: job.data.documentId },
        { $set: { status: "failed" } }
      );
    } catch (dbError) {
      console.error("Could not update document status:", dbError);
    }
  }

  console.error(
    `Document job ${job.id} failed (attempt ${job.attemptsMade}):`,
    error.message
  );
});

documentExtractionWorker.on("error", (error) => {
  console.error("Document worker error:", error);
});

export { documentExtractionWorker };
