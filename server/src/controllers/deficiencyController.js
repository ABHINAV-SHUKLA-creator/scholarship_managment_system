import { asyncHandler } from "../utils/asyncHandler.js";
import { Deficiency } from "../models/Deficiency.js";
import ApiError from "../utils/ApiError.js";
import { STATUS } from "../config/constants.js";
import { loadApplicationForView } from "../services/applicationAccess.js";
import { transition } from "../services/workflow/statusMachine.js";
import { notify } from "../services/notificationService.js";
import { auditLog } from "../services/auditService.js";
/**
    * @desc    Raise a deficiency for an application
    * @route   POST /api/deficiencies/raise
    * @access  Private (Any Officer/Admin)
    */
const raiseDeficiency = asyncHandler(async (req, res) => {
    const { applicationId, message, documentType } = req.body;
    const application = await loadApplicationForView(req.user, applicationId);
    if (![STATUS.NEEDS_REVIEW, STATUS.DEFICIENCY_RAISED].includes(application.status)) {
        throw new ApiError(409, `A deficiency cannot be raised while the application is ${application.status}`);
    }

    const deficiency = await Deficiency.create({
        applicationId,
        type: "OFFICER_RAISED",
        documentType,
        message,
        source: "officer",
        raisedBy: req.user._id,
        status: "open",
    });
    
    // this is what actually sends the application back to the applicant
    if (application.status === STATUS.NEEDS_REVIEW) {
        await transition(application, STATUS.DEFICIENCY_RAISED, req.user, message, { silent: true });
    }
    await notify(application.applicantId, "Action required", message);
    await auditLog({ actorId: req.user._id, action: "DEFICIENCY_RAISED", entity: "Application", entityId: application._id, after: { message } });
    res.status(201).json({ success: true, data: deficiency });
});

/**
 * @desc    List deficiencies for a specific application
 * @route   GET /api/deficiencies/application/:applicationId
 * @access  Private (Applicant: own only, Officer/Admin: any)
 */
const listDeficienciesForApplication = asyncHandler(async (req, res) => {
    const application = await loadApplicationForView(req.user, req.params.applicationId);
    const deficiencies = await Deficiency.find({ applicationId: application._id }).sort({ createdAt: -1}).populate('raisedBy', 'username email');

    res.status(200).json({ success: true, data: deficiencies });
});

/**
 * @desc    Mark a deficiency as resolved
 * @route   PATCH /api/deficiencies/:deficiencyId/resolve
 * @access  Private (Officer, Admin)
 */
const resolveDeficiency = asyncHandler(async (req, res) => {
    const deficiency = await Deficiency.findById(req.params.deficiencyId);
    if (!deficiency) {
        throw new ApiError(404, "Deficiency not found");
    }
    if (deficiency.status === "resolved") {
        throw new ApiError(409, "Already resolved");
    }
    deficiency.status = "resolved";
    deficiency.resolvedAt = new Date();
    await deficiency.save();
    await auditLog({ actorId: req.user._id, action: "DEFICIENCY_RESOLVED", entity: "Deficiency", entityId: deficiency._id });
    res.status(200).json({ success: true, data: deficiency });
});

export { raiseDeficiency, listDeficienciesForApplication, resolveDeficiency };
