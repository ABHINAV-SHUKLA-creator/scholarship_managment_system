import { asyncHandler } from "../utils/asyncHandler.js";
import { Application } from "../models/Application.js";
//import { Document } from "../models/Document.js";
import ApiError from "../utils/ApiError.js";
import { STATUS, EDITABLE_STATUSES } from "../config/constants.js";
import { schemeConfig } from "../config/scheme.js";
//import { completeSchema } from "../validators/applicationValidator.js";
import { loadApplicationForView, loadOwnedApplication } from "../services/applicationAccess.js";
import { transition } from "../services/workflow/statusMachine.js";
//import { enqueueVerification } from "../jobs/queue.js";
import {
  validateApplicationForSubmission
} from "../services/applicationSubmissionService.js";
import {
  triggerVerificationIfReady,
} from "../jobs/documentExtractionWorker.js";


const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * @desc    Create a new draft application
 * @route   POST /api/applications/draft
 * @access  Private (Applicant)
 */
const createDraft = asyncHandler(async (req, res) => {
  const cycleYear = schemeConfig.cycleYear;

  const existing = await Application.findOne({
    applicantId: req.user._id,
    cycleYear,
  });

  if (existing) {
    throw new ApiError(
      409,
      "You already have an application for this cycle",
      { applicationId: existing._id }
    );
  }

  let application;

  try {
    application = await Application.create({
      applicantId: req.user._id,
      cycleYear,
      status: STATUS.DRAFT,
      statusHistory: [
        {
          from: null,
          to: STATUS.DRAFT,
          by: req.user._id,
        },
      ],
    });
  } catch (error) {
    // Handle simultaneous duplicate requests
    if (error.code === 11000) {
      const duplicate = await Application.findOne({
        applicantId: req.user._id,
        cycleYear,
      }).select("_id");

      if (duplicate) {
        throw new ApiError(
          409,
          "You already have an application for this cycle",
          { applicationId: duplicate._id }
        );
      }
    }

    throw error;
  }

  res.status(201).json({
    success: true,
    data: application,
  });
});

/**
 * @desc    Update a draft application
 * @route   PUT /api/applications/draft/:applicationId
 * @access  Private (Applicant)
 */
const updateDraft = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  const application = await loadOwnedApplication(req.user, applicationId);
  if (!EDITABLE_STATUSES.includes(application.status)) {
    throw new ApiError(409, `Cannot update application while ${application.status}`);
  }
  // req.body was cleaned by validate(draftSchema): only the allowed sections are left.
  // Merge section by section so a partial update does not wipe the other fields.
  const current = application.toObject();
  for (const section of ["personalDetails", "categoryDetails", "academicDetails"]) {
    if (req.body[section]) {
      application.set(section, { ...(current[section] ?? {}), ...req.body[section] });
    }
  }
  if (req.body.income !== undefined) {
    application.income = req.body.income;
  }
  await application.save();
  res.status(200).json({ success: true, data: application });
});

/**
 * @desc    Submit an application
 * @route   POST /api/applications/submit/:applicationId
 * @access  Private (Applicant)
 */
const submitApplication = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;

  const application = await loadOwnedApplication(
    req.user,
    applicationId
  );

  if (application.status !== STATUS.DRAFT) {
    throw new ApiError(
      409,
      `Cannot submit application while ${application.status}`
    );
  }

  // Validate fields and required documents
  await validateApplicationForSubmission(application);

  application.submittedAt = new Date();
  application.submissionVersion += 1;

  await transition(
    application,
    STATUS.SUBMITTED,
    req.user,
    "Submitted by applicant"
  );
  
  await triggerVerificationIfReady(application._id);
  //await enqueueVerification(application._id, application.submissionVersion);

  res.status(200).json({
    success: true,
    data: application,
  });
});

/**
 * @desc    Resubmit after fixing a deficiency
 * @route   POST /api/applications/resubmit/:applicationId
 * @access  Private (Applicant)
 */
const resubmitApplication = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;

  const application = await loadOwnedApplication(
    req.user,
    applicationId
  );

  if (application.status !== STATUS.DEFICIENCY_RAISED) {
    throw new ApiError(
      409,
      "There is nothing to resubmit"
    );
  }

  // Revalidate corrected information and required documents
  await validateApplicationForSubmission(application);
  application.submissionVersion += 1;

  await transition(
    application,
    STATUS.RESUBMITTED,
    req.user,
    "Corrections submitted"
  );

  await triggerVerificationIfReady(application._id);

  //await enqueueVerification(application._id, application.submissionVersion);

  res.status(200).json({
    success: true,
    data: application,
  });
});

/**
 * @desc    Get all applications for the current user
 * @route   GET /api/applications/mine
 * @access  Private (Applicant)
 */
const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicantId: req.user._id }).sort({ cycleYear: -1 });
  res.status(200).json({ success: true, data: applications });
});

/**
 * @desc    Get an application by ID
 * @route   GET /api/applications/:applicationId
 * @access  Private (Applicant: own only, Officer/Admin: any)
 */
const getApplicationById = asyncHandler(async (req, res) => {
  const { applicationId } = req.params;
  const application = await loadApplicationForView(req.user, applicationId);
  res.status(200).json({ success: true, data: application });
}); 

/**
 * @desc    List all applications
 * @route   GET /api/applications
 * @access  Private (Officer, Admin)
 */
const listApplications = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.validated.query;
  const query = {};
    if (status) {
      query.status = status;
    }
    if (search) {
      const rx = new RegExp(escapeRegExp(search), "i");
      query.$or = [{ "personalDetails.firstName": rx }, { "personalDetails.lastName": rx }];
    }
    const [applications, total] = await Promise.all([
      Application.find(query)
        .sort({ submittedAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Application.countDocuments(query),
    ]);
    res.status(200).json({
      success: true,
      data: applications,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
});

export {
  createDraft,
  updateDraft,
  submitApplication,
  resubmitApplication,
  getMyApplications,
  getApplicationById,
  listApplications
};
