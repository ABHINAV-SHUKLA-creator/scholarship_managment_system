import { Queue } from "bullmq";
import IORedis from "ioredis";
import env from "../config/env.js";

const redisUrl = new URL(env.REDIS_URL);

const connection = new IORedis({
  host: redisUrl.hostname,
  port: Number(redisUrl.port || 6379),
  username: redisUrl.username || undefined,
  password: redisUrl.password || undefined,
  db: redisUrl.pathname.length > 1
    ? Number(redisUrl.pathname.slice(1))
    : 0,
  maxRetriesPerRequest: null,
});

const documentExtractionQueue = new Queue("document-extraction", {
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

const enqueueDocumentExtraction = async (documentId) => {
  return documentExtractionQueue.add(
    "extract-document",
    { documentId: documentId.toString() },
    {
      jobId: `document-${documentId}`,
    }
  );
};

export {
  documentExtractionQueue,
  enqueueDocumentExtraction,
  connection,
};
