import mongoose from "mongoose";
import { STATUS } from "../../config/constants.js";
import ApiError from "../../utils/ApiError.js";
import { auditLog } from "../auditService.js";
import { notify } from "../notificationService.js";

const S = STATUS;

const ALLOWED_TRANSITIONS = {
  [S.DRAFT]: [S.SUBMITTED],
  [S.SUBMITTED]: [S.UNDER_VERIFICATION],

  [S.UNDER_VERIFICATION]: [
    S.DEFICIENCY_RAISED,
    S.NEEDS_REVIEW,
    S.VERIFIED,
  ],

  [S.DEFICIENCY_RAISED]: [
    S.RESUBMITTED,
    S.REJECTED,
  ],

  [S.RESUBMITTED]: [S.UNDER_VERIFICATION],

  [S.NEEDS_REVIEW]: [
    S.VERIFIED,
    S.DEFICIENCY_RAISED,
    S.REJECTED,
    S.UNDER_VERIFICATION,
  ],

  [S.VERIFIED]: [
    S.SHORTLISTED,
    S.WAITLISTED,
    S.REJECTED,
  ],

  [S.SHORTLISTED]: [
    S.SELECTED,
    S.WAITLISTED,
    S.VERIFIED,
    S.REJECTED,
  ],

  [S.WAITLISTED]: [
    S.SELECTED,
    S.SHORTLISTED,
    S.VERIFIED,
    S.REJECTED,
  ],

  [S.SELECTED]: [],
  [S.REJECTED]: [],
};

const canTransition = (from, to) =>
  ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;

const NOTICES = {
  [S.DEFICIENCY_RAISED]: [
    "Action required",
    "Some details or documents in your application need correction.",
  ],

  [S.VERIFIED]: [
    "Application verified",
    "Your application passed verification.",
  ],

  [S.SELECTED]: [
    "Congratulations",
    "You have been selected.",
  ],

  [S.REJECTED]: [
    "Application not successful",
    "Your application could not be taken forward.",
  ],
};

const transition = async (
  application,
  to,
  actor = null,
  reason = "",
  { silent = false } = {}
) => {
  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  const from = application.status;

  if (!canTransition(from, to)) {
    throw new ApiError(
      409,
      `Invalid transition from ${from} to ${to}`
    );
  }

  const actorId = actor?._id ?? actor ?? null;

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      application.status = to;

      application.statusHistory.push({
        from,
        to,
        by: actorId,
        reason,
        at: new Date(),
      });

      await application.save({ session });

      await auditLog(
        {
          actorId,
          action: "STATUS_CHANGE",
          entity: "Application",
          entityId: application._id,
          before: { status: from },
          after: { status: to },
          reason,
        },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  // Notifications happen after the transaction commits.
  if (!silent && NOTICES[to]) {
    const [title, body] = NOTICES[to];

    const message =
      to === S.REJECTED && reason
        ? `${body} Reason: ${reason}`
        : body;

    await notify(application.applicantId, title, message);
  }

  return application;
};

export {
  ALLOWED_TRANSITIONS,
  canTransition,
  transition,
};
