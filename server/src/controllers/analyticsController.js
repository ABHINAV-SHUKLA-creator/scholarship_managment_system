import analyticsService from '../services/analyticsService.js';

/**
 * @desc    Get analytics report based on query parameters
 * @route   GET /api/analytics/report
 * @access  Private
 */
const analyticsController = {
  getReportController: asyncHandler(async (req, res) => {
    const report = await analyticsService.getReportService(req.query);
    res.status(200).json(report);
  }),
};

export { analyticsController };
