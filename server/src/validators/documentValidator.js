import { z } from "zod";
import { DOC_TYPES } from "../config/constants.js";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const uploadBodySchema = z.object({
  applicationId: objectId,
  type: z.enum(DOC_TYPES),
});
