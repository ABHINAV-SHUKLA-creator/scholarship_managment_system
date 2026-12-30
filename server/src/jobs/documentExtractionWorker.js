import { Worker } from "bullmq";
import { Deficiency } from "../models/Deficiency.js";
import { connection } from "./documentExtractionQueue.js";
import { Document } from "../models/Document.js";
import { extractDocumentData } from "../services/ai/extractionService.js";
import { Application } from "../models/Application.js";
import { STATUS } from "../config/constants.js";
import { enqueueVerification } from "./queue.js";
import { transition } from "../services/workflow/statusMachine.js";

const triggerVerificationIfReady = async (applicationId) => {
  const application = await Application.findById(applicationId);

  if (!application) {
    console.warn(`Application ${applicationId} not found.`);
    return;
  }

  const eligibleStatuses = [
    STATUS.SUBMITTED,
    STATUS.RESUBMITTED,
    STATUS.UNDER_VERIFICATION,
  ];

  if (!eligibleStatuses.includes(application.status)) {
    return;
  }

  // Wait until every current document has reached a terminal state.
  const pendingDocument = await Document.exists({
    applicationId,
    isCurrent: true,
    status: { $in: ["pending", "processing"] },
  });

  if (pendingDocument) {
    return;
  }

  // Find current documents whose extraction permanently failed.
  const failedDocuments = await Document.find({
    applicationId,
    isCurrent: true,
    status: "failed",
  });

  // If extraction failed, raise document-specific deficiencies.
  if (failedDocuments.length > 0) {
    const submissionVersion = application.submissionVersion;

    for (const document of failedDocuments) {
      try {
        await Deficiency.findOneAndUpdate(
          {
            applicationId: application._id,
            submissionVersion,
            documentId: document._id,
            source: "ai",
            status: "open",
          },
          {
            $setOnInsert: {
              applicationId: application._id,
              submissionVersion,
              documentId: document._id,
              documentType: document.type,
              type: "DOCUMENT_EXTRACTION_FAILED",
              message:
                document.aiNotes ||
                `Unable to extract information from ${document.type}. Please upload a clearer document.`,
              source: "ai",
              status: "open",
              raisedAt: new Date(),
            },
          },
          { upsert: true, new: true }
        );
      } catch (error) {
        // A concurrent worker may already have created this deficiency.
        if (error.code !== 11000) {
          throw error;
        }
      }
    }

    // The workflow requires UnderVerification before DeficiencyRaised.
    if (
      application.status === STATUS.SUBMITTED ||
      application.status === STATUS.RESUBMITTED
    ) {
      await transition(
        application,
        STATUS.UNDER_VERIFICATION,
        null,
        "Document extraction finished with failures"
      );
    }

    const latestApplication = await Application.findById(applicationId);

    if (latestApplication?.status === STATUS.UNDER_VERIFICATION) {
      await transition(
        latestApplication,
        STATUS.DEFICIENCY_RAISED,
        null,
        "One or more current documents could not be processed. Applicant correction required."
      );
    }

    console.warn(
      `Extraction deficiencies raised for application ${applicationId}`
    );

    return;
  }

  // All current documents extracted successfully.
  if (
    application.status === STATUS.SUBMITTED ||
    application.status === STATUS.RESUBMITTED
  ) {
    await transition(
      application,
      STATUS.UNDER_VERIFICATION,
      null,
      "All current documents extracted; automated verification started"
    );
  }

  await enqueueVerification(
    application._id,
    application.submissionVersion
  );

  console.log(
    `Verification queued for application ${applicationId}, version ${application.submissionVersion}`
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
  // throw an error if extraction failed to ensure the job is retried
  if (!result.success) {
    throw new Error(
    `Document extraction unsuccessful: ${documentId}. ` +
    `${document.aiNotes || "No additional information."}`
  );
  }
// Trigger verification if all current documents are extracted
  await triggerVerificationIfReady(document.applicationId);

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
      const document = await Document.findById(job.data.documentId);

      if (document) {
        document.status = "failed";
        await document.save();

        console.error(
          `Document extraction permanently failed: ${document._id}`
        );

        // Check whether all current documents have finished processing.
        await triggerVerificationIfReady(document.applicationId);
      }
    } catch (dbError) {
      console.error(
        "Could not handle permanent extraction failure:",
        dbError
      );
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

export { documentExtractionWorker,triggerVerificationIfReady };
