import { Queue } from "bullmq";
import IORedis from "ioredis";
import env from "../config/env.js";
import { Application } from "../models/Application.js";

const connection = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

const verificationQueue = new Queue("application-verification", {
  connection,

  defaultJobOptions: {
    attempts: 3,

    backoff: {
      type: "exponential",
      delay: 2000,
    },

    removeOnComplete: {
      age: 24 * 60 * 60,
      count: 1000,
    },

    removeOnFail: {
      age: 7 * 24 * 60 * 60,
    },
  },
});

const enqueueVerification = async (
  applicationId,
  submissionVersion
) => {
  if (!applicationId) {
    throw new Error("Application ID is required");
  }

  if (!Number.isInteger(submissionVersion) || submissionVersion < 1) {
    throw new Error("Valid submission version is required");
  }

  // Atomically claim this submission version.
  const claimed = await Application.findOneAndUpdate(
    {
      _id: applicationId,
      submissionVersion,
      verificationQueuedVersion: { $lt: submissionVersion },
    },
    {
      $set: {
        verificationQueuedVersion: submissionVersion,
      },
    },
    { new: true }
  );

  if (!claimed) {
    console.log(
      `[queue] Verification already claimed for ${applicationId}, version ${submissionVersion}`
    );

    return null;
  }

  try {
    const job = await verificationQueue.add(
      "verify-application",
      {
        applicationId: applicationId.toString(),
        submissionVersion,
      },
      {
        jobId: `verification-${applicationId}-${submissionVersion}`,
      }
    );

    console.log(`[queue] Verification job added: ${job.id}`);

    return job;
  } catch (error) {
    // Release the claim if Redis enqueueing fails.
    await Application.updateOne(
      {
        _id: applicationId,
        verificationQueuedVersion: submissionVersion,
      },
      {
        $set: { verificationQueuedVersion: submissionVersion - 1 },
      }
    );

    throw error;
  }
};

const closeQueue = async () => {
  await verificationQueue.close();
  await connection.quit();
};

export {
  verificationQueue,
  enqueueVerification,
  closeQueue,
};
