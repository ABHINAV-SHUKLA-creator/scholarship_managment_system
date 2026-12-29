import { Queue } from "bullmq";
import IORedis from "ioredis";
import env from "../config/env.js";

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

const enqueueVerification = async (applicationId) => {
  if (!applicationId) {
    throw new Error("Application ID is required for verification");
  }

  const job = await verificationQueue.add(
    "verify-application",
    {
      applicationId: applicationId.toString(),
    },
    {
      jobId: `verification-${applicationId}-${Date.now()}`,
    }
  );

  console.log(`[queue] Verification job added: ${job.id}`);

  return job;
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
