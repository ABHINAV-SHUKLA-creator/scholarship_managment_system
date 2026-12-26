import { STATUS } from "../../config/constants.js";
import ApiError from "../../utils/ApiError.js";
import { auditLog } from "../auditService.js";
import { notify } from "../notificationService.js";

const S = STATUS;

const ALLOWED_TRANSITIONS = {
  [S.DRAFT]: [S.SUBMITTED],
  [S.SUBMITTED]: [S.UNDER_VERIFICATION],
  [S.UNDER_VERIFICATION]: [S.DEFICIENCY_RAISED, S.NEEDS_REVIEW, S.VERIFIED],
  [S.DEFICIENCY_RAISED]: [S.RESUBMITTED, S.REJECTED],
  [S.RESUBMITTED]: [S.UNDER_VERIFICATION],
  [S.NEEDS_REVIEW]: [S.VERIFIED, S.DEFICIENCY_RAISED, S.REJECTED, S.UNDER_VERIFICATION],
  // ranking can be re-run until results are published, so these can move between each other
  [S.VERIFIED]: [S.SHORTLISTED, S.WAITLISTED, S.REJECTED],
  [S.SHORTLISTED]: [S.SELECTED, S.WAITLISTED, S.VERIFIED, S.REJECTED],
  [S.WAITLISTED]: [S.SELECTED, S.SHORTLISTED, S.VERIFIED, S.REJECTED],
  [S.SELECTED]: [],
  [S.REJECTED]: [],
};

const canTransition = (from, to) => {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

// message shown to the applicant when the application reaches these statuses
const NOTICES = {
  [S.DEFICIENCY_RAISED]: ["Action required", "Some details or documents in your application need correction."],
  [S.VERIFIED]: ["Application verified", "Your application passed verification."],
  [S.SELECTED]: ["Congratulations", "You have been selected."],
  [S.REJECTED]: ["Application not successful", "Your application could not be taken forward."],
};

/**
 * The ONLY place that may change application.status.
 * actor = the User (or id) who did it, null when the system did it.
 */
const transition = async (application, to, actor = null, reason = "", { silent = false } = {}) => {
  const from = application.status;
  if (!canTransition(from, to)) {
    throw new ApiError(409, `Invalid transition from ${from} to ${to}`);
  }
  const actorId = actor?._id ?? actor ?? null;

  // change the status and its history together, then save ONCE
  application.status = to;
  application.statusHistory.push({ from, to, by: actorId, reason, at: new Date() });
  await application.save();

  await auditLog({
    actorId,
    action: "STATUS_CHANGE",
    entity: "Application",
    entityId: application._id,
    before: { status: from },
    after: { status: to },
    reason,
  });

  if (!silent && NOTICES[to]) {
    const [title, body] = NOTICES[to];
    await notify(application.applicantId, title, to === S.REJECTED && reason ? `${body} Reason: ${reason}` : body);
  }
  return application;
}

export { ALLOWED_TRANSITIONS, canTransition, transition };
