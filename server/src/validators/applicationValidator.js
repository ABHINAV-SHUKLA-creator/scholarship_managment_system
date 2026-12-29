import { z } from "zod";
import { STATUS } from "../config/constants.js";

const personalDetails = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  dob: z.coerce.date(),
  gender: z.enum(["male", "female", "other"]),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"),
  address: z.string().trim().min(5).max(300),
});

// NOTE: no .default() on the booleans, a default inside .partial() would reset them on every draft update
const categoryDetails = z.object({
  category: z.enum(["general", "OBC", "SC", "ST"]),
  isPwD: z.boolean(),
  isPVTG: z.boolean(),
});

const income = z.coerce.number()
  .min(0)
  .max(100000000);

const academicDetails = z.object({
  marks: z.coerce.number().min(0).max(100),
  university: z.string().trim().min(2).max(150),
  programme: z.enum(["MPhil", "PhD"]),
  institution: z.string().trim().min(2).max(150),
});

// A draft may be partial. Unknown keys (status, score, rank, applicantId...) are stripped,
// which is what stops an applicant from writing them.
export const draftSchema = z.object({
  personalDetails: personalDetails.partial().optional(),
  categoryDetails: categoryDetails.partial().optional(),
  income: income.optional(),
  academicDetails: academicDetails.partial().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

// Everything must be present to submit
export const completeSchema = z.object({ personalDetails, categoryDetails, income, academicDetails });

export const listApplicationsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(Object.values(STATUS)).optional(),
  search: z.string().trim().max(60).optional(),
});
