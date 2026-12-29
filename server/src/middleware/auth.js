import jwt from 'jsonwebtoken';
import {asyncHandler} from "../utils/asyncHandler.js";
import { User } from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

const protect = asyncHandler(async (req, res, next) => {

    const header = req.headers.authorization ?? '';
    const [scheme, token, ...extra] = header.trim().split(/\s+/);

    if (scheme !== 'Bearer' || !token || extra.length > 0) {
        throw new ApiError(401, 'Not authorized, no token');
    }
    
    // a bad or expired token throws here; errorHandler turns it into a 401
    const decoded = jwt.verify(token, env.ACCESS_SECRET_TOKEN);
    if (!decoded.sub || typeof decoded.sub !== "string") {
       throw new ApiError(401, "Invalid token");
    }
    const user = await User.findById(decoded.sub);
    if (!user) {
        throw new ApiError(401, 'User no longer exists');
    }

    req.user = user;
    next();
});

export { protect };
