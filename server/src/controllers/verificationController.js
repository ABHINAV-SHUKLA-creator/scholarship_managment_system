import { asyncHandler } from '../utils/asyncHandler.js';
import { VerificationReport } from '../models/VerificationReport.js';
import ApiError from '../utils/ApiError.js';
import { STATUS } from '../config/constants.js';
import { loadApplicationForView } from '../services/applicationAccess.js';
import { transition } from '../services/workflow/statusMachine.js';
import { auditLog } from '../services/auditService.js';
import { enqueueVerification } from '../jobs/queue.js';

/**
 * @desc    Get the verification report of an application
 * @route   GET /api/verification/:applicationId/report
 * @access  Private (Officer/Admin)
 */
const getReportController = asyncHandler(async (req, res) => {
  const application = await loadApplicationForView(req.user, req.params.applicationId);
  const report = await VerificationReport.findOne({ applicationId: application._id });
  if (!report) {
    throw new ApiError(404, 'No verification report yet');
  }
  
  res.status(200).json({ success: true, data: report });
});

/**
 * @desc    Re-run the automated verification of an application
 * @route   POST /api/verification/:applicationId/rerun
 * @access  Private (Officer/Admin)
 */
const rerunController = asyncHandler(async (req, res) => {
  const application = await loadApplicationForView(req.user, req.params.applicationId);
  if (application.status !== STATUS.NEEDS_REVIEW) {
    throw new ApiError(409, 'Only applications waiting for review can be re-run');
  }
  await transition(application, STATUS.UNDER_VERIFICATION, req.user, 'Re-run requested by officer');
  await enqueueVerification(application._id);
  res.status(200).json({ success: true, message: 'Verification job enqueued' });
});

/**
 * @desc    Officer's decision on an application the AI could not clear
 * @route   POST /api/verification/:applicationId/decision
 * @access  Private (Officer/Admin)
 */
const decideController = asyncHandler(async (req, res) => {
  const application = await loadApplicationForView(req.user, req.params.applicationId);
  const { decision, reason } = req.body;

if (!['verify', 'reject'].includes(decision)) {
    throw new ApiError(400, 'Invalid verification decision');
}

if (!reason || !reason.trim()) {
    throw new ApiError(400, 'A decision reason is required');
}

if (application.status !== STATUS.NEEDS_REVIEW) {
  throw new ApiError(
    409,
    "Officer decisions are only allowed for applications awaiting review"
  );
}
  await transition(application, decision === 'verify' ? STATUS.VERIFIED : STATUS.REJECTED, req.user, reason);
  res.status(200).json({ success: true, data: application });
});

/**
 * @desc    Dismiss one AI flag as a false alarm
 * @route   POST /api/verification/:applicationId/flags/:flagId/dismiss
* @access  Private (Officer/Admin)
 */
const overrideFlagController = asyncHandler(async (req, res) => {
  const application = await loadApplicationForView(req.user, req.params.applicationId);
  const report = await VerificationReport.findOne({ applicationId: application._id });
  const flag = report?.flags.id(req.params.flagId);
  if (!flag) {
    throw new ApiError(404, 'Flag not found');
  }
  if (flag.dismissed?.at) {
    throw new ApiError(409, 'Flag is already dismissed');
  }
  const { reason } = req.body;
  flag.dismissed = { by: req.user._id, reason, at: new Date() };
  await report.save();
  await auditLog({ actorId: req.user._id, action: 'FLAG_DISMISSED', entity: 'VerificationReport', entityId: report._id, before: { code: flag.code }, reason });
  res.status(200).json({ success: true, message: 'Flag overridden' });
});

export { getReportController, rerunController, decideController, overrideFlagController };
