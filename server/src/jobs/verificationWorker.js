import { Worker } from "bullmq";
import IORedis from "ioredis";

import env from "../config/env.js";

import { Application } from "../models/Application.js";
import { Document } from "../models/Document.js";
import { VerificationReport } from "../models/VerificationReport.js";
import { Deficiency } from "../models/Deficiency.js";

import { STATUS, SEVERITY } from "../config/constants.js";

import { checkEligibility } from "../services/verification/eligibilityService.js";
import { validateCrossDocuments } from "../services/verification/crossValidator.js";
import { detectFraudSignals } from "../services/verification/fraudService.js";

import { transition } from "../services/workflow/statusMachine.js";

const connection = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

const processVerification = async (job) => {
  const { applicationId, submissionVersion } = job.data;

if (!Number.isInteger(submissionVersion) || submissionVersion < 1) {
  throw new Error("Invalid submission version");
}
  console.log(`[worker] Processing application: ${applicationId}`);

  const application = await Application.findOneAndUpdate(
  {
    _id: applicationId,
    submissionVersion,
    status: STATUS.UNDER_VERIFICATION,

    $or: [
      { verificationClaimedVersion: { $ne: submissionVersion } },
      {
        verificationClaimedAt: {
          $lt: new Date(Date.now() - 15 * 60 * 1000),
        },
      },
      { verificationClaimedAt: null },
    ],
  },
  {
    $set: {
      verificationClaimedVersion: submissionVersion,
      verificationClaimedAt: new Date(),
    },
  },
  {
    new: true,
  }
);

if (!application) {
  console.log(
    `[worker] Job skipped: ${applicationId}, version ${submissionVersion}. ` +
    "Already claimed, stale, or not under verification."
  );

  return {
    skipped: true,
    reason: "Already claimed, stale, or invalid application state",
  };
}
try {
  const documents = await Document.find({
    applicationId,
    isCurrent: true,
  });

  // Run the three verification components.
  const eligibility = checkEligibility(application);

  const crossValidation = validateCrossDocuments(
    application,
    documents
  );

  const fraud = await detectFraudSignals(
    application,
    documents
  );

  const allFlags = [
    ...eligibility.flags,
    ...crossValidation.flags,
    ...fraud.flags,
  ];

  const blockingFlags = allFlags.filter(
    (flag) => flag.severity === SEVERITY.BLOCKING
  );

  const reviewFlags = allFlags.filter(
    (flag) => flag.severity === SEVERITY.REVIEW
  );

  let recommendation = "pass";

  if (blockingFlags.length > 0) {
    recommendation = "deficiency";
  } else if (reviewFlags.length > 0) {
    recommendation = "needs_review";
  }

  // Calculate average confidence from available document fields.
  const confidenceValues = documents.flatMap((document) => {
    const confidence = document.confidence;

    if (typeof confidence === "number") {
      return [confidence];
    }

    if (confidence && typeof confidence === "object") {
      return Object.values(confidence).filter(
        (value) =>
          typeof value === "number" &&
          Number.isFinite(value)
      );
    }

    return [];
  });

  const overallConfidence = confidenceValues.length
    ? confidenceValues.reduce((sum, value) => sum + value, 0) /
      confidenceValues.length
    : null;

  // Save or update the report. One report exists per application.
  await VerificationReport.findOneAndUpdate(
    { applicationId, submissionVersion },
    {
      $set: {
        submissionVersion,
        flags: allFlags,
        eligibilityResult: eligibility.eligible,
        eligibilityChecks: eligibility.checks,
        overallConfidence,
        recommendation,
        generatedAt: new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  // Replace previous unresolved AI deficiencies.
  await Deficiency.deleteMany({
    applicationId,
    submissionVersion,
    source: "ai",
    status: "open",
  });

  if (blockingFlags.length > 0) {
    await Deficiency.insertMany(
      blockingFlags.map((flag) => ({
        applicationId,
        submissionVersion,
        type: flag.code,
        documentType: flag.documentType ?? null,
        message: flag.message,
        source: "ai",
        status: "open",
      }))
    );

    await transition(
      application,
      STATUS.DEFICIENCY_RAISED,
      null,
      "Automated verification identified blocking issues."
    );
  } else if (reviewFlags.length > 0) {
    await transition(
      application,
      STATUS.NEEDS_REVIEW,
      null,
      "Automated verification identified issues requiring officer review."
    );
  } else {
    await transition(
      application,
      STATUS.VERIFIED,
      null,
      "Automated verification checks passed."
    );
  }

  await Application.updateOne(
  {
    _id: applicationId,
    submissionVersion,
    verificationClaimedVersion: submissionVersion,
  },
  {
    $set: {
      verificationClaimedVersion: 0,
      verificationClaimedAt: null,
    },
  }
  );

  console.log(
    `[worker] Completed ${applicationId}: ${recommendation}`
  );

  return {
    applicationId,
    recommendation,
    flagCount: allFlags.length,
  };
} catch (error) {
  await Application.updateOne(
    {
      _id: applicationId,
      submissionVersion,
      verificationClaimedVersion: submissionVersion,
    },
    {
      $set: {
        verificationClaimedVersion: 0,
        verificationClaimedAt: null,
      },
    }
  );

  console.error(
    `[worker] Verification failed for ${applicationId}:`,
    error
  );

  throw error;
}
};

const verificationWorker = new Worker(
  "application-verification",
  processVerification,
  {
    connection,
    concurrency: 5,
  }
);

verificationWorker.on("completed", (job, result) => {
  console.log(`[worker] Job ${job.id} completed`, result);
});

verificationWorker.on("failed", (job, error) => {
  console.error(
    `[worker] Job ${job?.id} failed:`,
    error.message
  );
});

verificationWorker.on("error", (error) => {
  console.error("[worker] Worker error:", error);
});

export { verificationWorker };
