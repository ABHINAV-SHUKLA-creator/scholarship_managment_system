// ONE source of truth for names used by models, controllers and the status machine.
export const ROLES = Object.freeze({ APPLICANT: "applicant", OFFICER: "officer", ADMIN: "admin" });

export const STATUS = Object.freeze({
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_VERIFICATION: "UnderVerification",
  DEFICIENCY_RAISED: "DeficiencyRaised",
  RESUBMITTED: "Resubmitted",
  NEEDS_REVIEW: "NeedsReview",
  VERIFIED: "Verified",
  SHORTLISTED: "Shortlisted",
  WAITLISTED: "Waitlisted",
  SELECTED: "Selected",
  REJECTED: "Rejected",
});

// The applicant may only edit data / documents in these statuses
export const EDITABLE_STATUSES = [STATUS.DRAFT, STATUS.DEFICIENCY_RAISED];

export const DOC_TYPES = ["caste_certificate", "income_certificate", "marksheet", "admission_letter", "id_proof"];

export const SEVERITY = Object.freeze({
  BLOCKING: "blocking", // applicant must fix it -> becomes a Deficiency
  REVIEW: "review",     // an officer must look at it -> NeedsReview
  INFO: "info",
});
