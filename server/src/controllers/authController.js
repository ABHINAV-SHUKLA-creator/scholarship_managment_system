import {asyncHandler} from "../utils/asyncHandler.js";
import {User} from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { ROLE } from "../config/constants.js";

const publicUser = (user) => ({
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
});

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
        throw new ApiError(409, "User already exists");
    }

    const user = await User.create({
        username,
        email,
        password,
        role: ROLE.APPLICANT,
    });

    const token = user.generateAccessToken();
    res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: publicUser(user),
        token,
    });
});

/**
 * @desc    Login a user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email:email.trim().toLowerCase()
    }).select("+password");

    if (user && (await user.comparePassword(password))) {
        const token = user.generateAccessToken();
        res.json({
            success: true,
            message: "User logged in successfully",
            data: publicUser(user),
            token,
        });
    } else {
        throw new ApiError(401, "Invalid email or password");
    }
});

/**
 * @desc    Get current user
 * @route   GET /api/auth/me
 * @access  Private
 */
const me = asyncHandler(async (req, res) => {
        // protect already loaded the user into req.user
    res.json({
        success: true,
        data: publicUser(req.user),
    });
});

export { register, login, me };
