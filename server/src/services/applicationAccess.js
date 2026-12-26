import { Application } from "../models/Application.js";
import { ROLES } from "../config/constants.js";
import ApiError from "../utils/ApiError.js";

const isStaff = (user) => user.role !== ROLES.APPLICANT;

// Applicants may only see their own application, staff may see all.
// A stranger gets 404 (not 403) so the existence of the id is not revealed.
const loadApplicationForView = async (user, id) => {
    const application = await Application.findById(id);
    if (!application || (!isStaff(user) && !application.applicantId.equals(user._id))) {
        throw new ApiError(404, "Application not found");
    }
    return application;
};

// For actions only the owning applicant may do (edit, upload, submit...)
const loadOwnedApplication = async (user, id) => {
    const application = await loadApplicationForView(user, id);
    if (isStaff(user)) {
        throw new ApiError(403, "Only the applicant can do this");
    }
    return application;
};

export { isStaff, loadApplicationForView, loadOwnedApplication };
