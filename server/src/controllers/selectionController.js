import { asyncHandler } from "../utils/asyncHandler.js";
import {
    runRankingService,
    getShortlistService,
    overrideApplicationService,
    publishResultsService,
} from "../services/selection/rankingService.js";
import ApiError from "../utils/ApiError.js";

// There is only ONE scheme, so there is no scholarshipId anywhere.

/**
    * @desc    Score and rank all verified applications (dryRun = preview only)
    * @route   POST /api/selection/rank
    * @access  Private (Admin)
    */
const runRanking = asyncHandler(async (req, res) => {
    const { dryRun = false } = req.body ?? {};

if (typeof dryRun !== 'boolean') {
    throw new ApiError(400, 'dryRun must be a boolean');
}
    const result = await runRankingService({ actor: req.user, dryRun: dryRun });
    res.status(200).json({ success: true, data: result });
});

/**
 * @desc    Get the shortlist / waiting list / selected list, ordered by rank
 * @route   GET /api/selection/shortlist
 * @access  Private (Officer, Admin)
 */
const getShortlist = asyncHandler(async (req, res) => {
    const shortlist = await getShortlistService(req.validated?.query ?? {});
    res.status(200).json({ success: true, data: shortlist });
});

/**
 * @desc    Override one application's status (reason is mandatory and audit-logged)
 * @route   PATCH /api/selection/:applicationId/override
 * @access  Private (Admin)
 */
const overrideApplication = asyncHandler(async (req, res) => {
    const { applicationId } = req.params;
    const { status, reason } = req.body;
    const overriddenApplication = await overrideApplicationService({ applicationId, status, reason, actor: req.user });
    res.status(200).json({ success: true, data: overriddenApplication });
});

/**
 * @desc    Publish results: shortlisted -> selected, the rest of the verified -> rejected
 * @route   POST /api/selection/publish
 * @access  Private (Admin)
 */
const publishResults = asyncHandler(async (req, res) => {
    const { force = false } = req.body ?? {};

if (typeof force !== 'boolean') {
    throw new ApiError(400, 'force must be a boolean');
}
    const publishedResults = await publishResultsService({ actor: req.user, force: force });
    res.status(200).json({ success: true, data: publishedResults });
});

export { runRanking, getShortlist, overrideApplication, publishResults };
