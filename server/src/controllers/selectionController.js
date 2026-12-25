import asyncHandler from "express-async-handler";
import * as rankingService from "../services/rankingService.js";

/**
    * @desc    List applications for a scholarship 
    * @route   GET /api/selection/applications/:scholarshipId
    * @access  Private (Admin)
    */
const runRanking = asyncHandler(async (req, res) => {
    const { userId } = req.user;
    const { scholarshipId } = req.body;
    const ranking = await rankingService.runRankingService(scholarshipId, userId);
    res.status(200).json({ success: true, data: ranking });
});

/**
 * @desc    List applications for a scholarship
 * @route   GET /api/selection/applications/:scholarshipId
 * @access  Private (Admin)
 */
const listApplications = asyncHandler(async (req, res) => {
    const { scholarshipId } = req.params;
    const applications = await rankingService.listApplicationsService(scholarshipId);
    res.status(200).json({ success: true, data: applications });
});

/**
 * @desc    Shortlist applications for a scholarship
 * @route   POST /api/selection/applications/:scholarshipId/shortlist
 * @access  Private (Admin)
 */
const shortlistApplications = asyncHandler(async (req, res) => {
    const { scholarshipId } = req.params;
    const shortlistedApplications = await rankingService.shortlistApplicationsService(scholarshipId);
    res.status(200).json({ success: true, data: shortlistedApplications });
});

/**
 * @desc    Get the shortlist for a scholarship
 * @route   GET /api/selection/applications/:scholarshipId/shortlist
 * @access  Private (Admin)
 */
const getShortlist = asyncHandler(async (req, res) => {
    const { scholarshipId } = req.params;
    const shortlist = await rankingService.getShortlistService(scholarshipId);
    res.status(200).json({ success: true, data: shortlist });
});

/**
 * @desc    Approve applications for a scholarship
 * @route   POST /api/selection/applications/:scholarshipId/approve
 * @access  Private (Admin)
 */
const approveApplications = asyncHandler(async (req, res) => {
    const { applicationIds } = req.body;
    const approvedApplications = await rankingService.approveApplicationsService(applicationIds);
    res.status(200).json({ success: true, data: approvedApplications });
});

/**
 * @desc    Override an application's status or rank
 * @route   PATCH /api/selection/applications/:applicationId/override
 * @access  Private (Admin)
 */
const overrideApplication = asyncHandler(async (req, res) => {
    const { applicationId } = req.params;
    const { newStatus, newRank, reason } = req.body;
    const overriddenApplication = await rankingService.overrideApplicationService(applicationId, newStatus, newRank, reason);
    res.status(200).json({ success: true, data: overriddenApplication });
});

/**
 * @desc    Publish results for a scholarship
 * @route   POST /api/selection/scholarships/:scholarshipId/publish
 * @access  Private (Admin)
 */
const publishResults = asyncHandler(async (req, res) => {
    const { scholarshipId } = req.body;
    const publishedResults = await rankingService.publishResultsService(scholarshipId);
    res.status(200).json({ success: true, data: publishedResults });
});

export { listApplications, shortlistApplications, approveApplications, overrideApplication, publishResults, runRanking };   
