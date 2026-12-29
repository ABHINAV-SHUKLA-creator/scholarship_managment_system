import { Document } from "../models/Document.js";
import { schemeConfig } from "../config/scheme.js";
import { completeSchema } from "../validators/applicationValidator.js";
import ApiError from "../utils/ApiError.js";

const validateApplicationForSubmission = async (application) => {
  // 1. Validate application fields using the existing Zod schema
  const result = completeSchema.safeParse(application.toObject());

  if (!result.success) {
    throw new ApiError(
      400,
      "Application is incomplete",
      result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  // 2. Fetch currently active documents
  const documents = await Document.find({
    applicationId: application._id,
    isCurrent: true,
  }).select("type");

  // 3. Identify missing required documents
  const uploadedTypes = new Set(
    documents.map((document) => document.type)
  );

  const missing = schemeConfig.requiredDocuments.filter(
    (type) => !uploadedTypes.has(type)
  );

  if (missing.length > 0) {
    throw new ApiError(
      400,
      "Required documents are missing",
      { missing }
    );
  }

  return true;
};

export { validateApplicationForSubmission };
