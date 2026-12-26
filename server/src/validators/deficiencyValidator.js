import { z } from "zod";
import { DOC_TYPES } from "../config/constants.js";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const raiseDeficiencySchema = z.object({
  applicationId: objectId,
  message: z.string().trim().min(5).max(500),
  documentType: z.enum(DOC_TYPES).optional(),
});
