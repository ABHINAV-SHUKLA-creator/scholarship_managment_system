import { getReport, rerun, overrideFlag } from '../services/analyticsService.js';

/**
 * @desc    Get analytics report for an application
 * @route   GET /api/analytics/report/:applicationId
 * @access  Private (Officer/Admin)
 */
const getReportController = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  const report = await getReport(applicationId);
  res.status(200).json({ success: true, data: report });
});

/**
 * @desc    Rerun analytics for an application
 * @route   POST /api/analytics/rerun/:applicationId
 * @access  Private (Officer/Admin)
 */
const rerunController = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  await rerun(applicationId);
  res.status(200).json({ success: true, message: 'Analytics job enqueued' });
});

/**
 * @desc    Override a flag for an application
 * @route   POST /api/analytics/override-flag/:applicationId
 * @access  Private (Officer/Admin)
 */
const overrideFlagController = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  const { flagId, reason } = req.body;
  await overrideFlag(applicationId, flagId, reason);
  res.status(200).json({ success: true, message: 'Flag overridden' });
});

export { getReportController, rerunController, overrideFlagController };
