import { createDraft, updateDraft, submitApplication } from '../services/applicationService.js';
import asyncHandler from "express-async-handler";
import Application from "../models/applicationModel.js";
import ApiError from "../utils/ApiError.js";    

/**
 * @desc    Create a new draft application
 * @route   POST /api/applications/draft
 * @access  Private (Applicant)
 */
const createDraft = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const application = await Application.create({
    user: userId,
    status: "Draft",
  });
  res.status(201).json({ success: true, data: application });
});

/**
 * @desc    Update a draft application
 * @route   PUT /api/applications/draft/:applicationId
 * @access  Private (Applicant)
 */
const updateDraft = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { applicationId } = req.params;
  const application = await Application.findOne({ _id: applicationId, user: userId });  
  if (!application) {
    throw new ApiError(404, "Application not found");
  }
  if (application.status !== "Draft" && application.status !== "DeficiencyRaised") {
    throw new ApiError(400, "Cannot update application in current status");
  }
  // Update the application with the new data
  const updatedApplication = await Application.findByIdAndUpdate(
    applicationId,
    req.body,
    { new: true }
  );
  res.status(200).json({ success: true, data: updatedApplication });
});

/**
 * @desc    Submit an application
 * @route   POST /api/applications/submit/:applicationId
 * @access  Private (Applicant)
 */
const submitApplication = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { applicationId } = req.params;
  const application = await Application.findOne({ _id: applicationId, user: userId });
    if (!application) {
    throw new ApiError(404, "Application not found");
  }
  if (application.status !== "Draft" && application.status !== "DeficiencyRaised") {
    throw new ApiError(400, "Cannot submit application in current status");
  }
  // Update the application status to Submitted
  const updatedApplication = await Application.findByIdAndUpdate(
    applicationId,
    { status: "Submitted" },
    { new: true }
  );
  res.status(200).json({ success: true, data: updatedApplication });
});

/**
 * @desc    Get all applications for the current user
 * @route   GET /api/applications/mine
 * @access  Private (Applicant)
 */
const getMyApplications = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const applications = await Application.find({ user: userId });
  res.status(200).json({ success: true, data: applications });
});

/**
 * @desc    Get an application by ID
 * @route   GET /api/applications/:applicationId
 * @access  Private (Applicant)
 */
const getApplicationById = asyncHandler(async (req, res) => {
  const { userId } = req.user;
  const { applicationId } = req.params;
  const application = await Application.findOne({ _id: applicationId, user: userId });
  if (!application) {
    throw new ApiError(404, "Application not found");
  }
  res.status(200).json({ success: true, data: application });
}); 

/**
 * @desc    List all applications
 * @route   GET /api/applications
 * @access  Private (Officer, Admin)
 */
const listApplications = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 10 } = req.query;
  const query = {};
    if (status) {
      query.status = status;
    }
    if (search) {
      query.$text = { $search: search };
    }
    const applications = await Application.find(query)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();
    res.status(200).json({ success: true, data: applications });
});

export {
  createDraft,
  updateDraft,
  submitApplication,
  getMyApplications,
  getApplicationById,
  listApplications
};
