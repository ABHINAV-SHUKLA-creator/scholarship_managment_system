import {getSummary} from '../services/analyticsService.js';
import {asyncHandler} from "../utils/asyncHandler.js";

/**
 * @desc    Dashboard numbers: counts by status, deficiency reasons, turnaround, submissions per day
 * @route   GET /api/analytics/summary
 * @access  Private (Officer/Admin)
 */
const summary = asyncHandler(async (req, res) => {
  const data = await getSummary(req.validated?.query ?? {});
  res.status(200).json({ success: true, data });
});

export { summary };
