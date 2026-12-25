
/* 
ALLOWED_TRANSITIONS map, for example Draft → Submitted, Submitted → UnderVerification, UnderVerification → DeficiencyRaised | NeedsReview | Verified, DeficiencyRaised → Resubmitted, Resubmitted → UnderVerification, Verified → Shortlisted | Rejected, Shortlisted → Selected | Rejected | Waitlisted.
canTransition(from, to).
transition(application, to, actor, reason): validates, appends to statusHistory, saves, writes an audit log and triggers a notification. All status changes anywhere in the code must go through this function.*/

import { Application } from "../../models/application.js";

const ALLOWED_TRANSITIONS = {
  Draft: ["Submitted"],
  Submitted: ["UnderVerification"],
  UnderVerification: ["DeficiencyRaised", "NeedsReview", "Verified"],
  DeficiencyRaised: ["Resubmitted"],
  Resubmitted: ["UnderVerification"],
  Verified: ["Shortlisted", "Rejected"],
  Shortlisted: ["Selected", "Rejected", "Waitlisted"]
};

const canTransition = (from, to) => {
  return ALLOWED_TRANSITIONS[from]?.includes(to);
}

const transition = async (application, to, actor, reason) => {
  if (!canTransition(application.status, to)) {
    throw new Error(`Invalid transition from ${application.status} to ${to}`);
  }
    application.status = to;
    await application.save();

    // Append to statusHistory
    application.statusHistory.push({
      status: to,
      actor,
      reason,
      timestamp: new Date()
    });
    await application.save();
    // Write an audit log
    // Trigger a notification
}

export { canTransition, transition };
