import { Application } from "../models/Application.js";
import { ROLE } from "../config/constants.js";
import ApiError from "../utils/ApiError.js";

const isStaff = (user) => {
    return [ROLE.OFFICER, ROLE.ADMIN].includes(user?.role);
};

// Applicants may only see their own application, staff may see all.
// A stranger gets 404 (not 403) so the existence of the id is not revealed.
const loadApplicationForView = async (user, id) => {
    if (!user) {
        throw new ApiError(401, "Authentication required");
    }

    const application = await Application.findById(id);

    if (!application) {
        throw new ApiError(404, "Application not found");
    }

    if (
        user.role === ROLE.APPLICANT &&
        !application.applicantId.equals(user._id)
    ) {
        throw new ApiError(404, "Application not found");
    }

    if (!isStaff(user) && user.role !== ROLE.APPLICANT) {
        throw new ApiError(403, "Access denied");
    }

    return application;
};

// For actions only the owning applicant may do (edit, upload, submit...)
const loadOwnedApplication = async (user, id) => {
    if (!user || user.role !== ROLE.APPLICANT) {
        throw new ApiError(403, "Only applicants can perform this action");
    }
    const application = await loadApplicationForView(user, id);
    
    return application;
};

export { isStaff, loadApplicationForView, loadOwnedApplication };
