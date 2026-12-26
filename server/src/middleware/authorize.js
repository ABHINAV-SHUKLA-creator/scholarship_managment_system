/**
 * Authorize Middleware
 * Checks if the user has the required role (use it after the protect)
 */
import ApiError from '../utils/ApiError.js';

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, 'Not authorized'));
        }

        if (!roles.includes(req.user.role)) {
            return next(new ApiError(403, 'Forbidden: You do not have permission to access this resource'));
        }
        next();
    };
};

export { authorize };
