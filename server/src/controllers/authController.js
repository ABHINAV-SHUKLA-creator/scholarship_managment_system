import asyncHandler from "express-async-handler";
import User from "../models/userModel.js";
import ApiError from "../utils/ApiError.js";
import generateToken from "../utils/generateToken.js";

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
        throw new ApiError(400, "User already exists");
    }

    const user = await User.create({
        name,
        email,
        password,
        role: "applicant",
    });

    const token = generateToken(user._id);
    res.status(201).json({
        success: true,
        data: { id: user._id, name: user.name, email: user.email, role: user.role },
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
    const user = await User.findOne({ email
    });

    if (user && (await user.matchPassword(password))) {
        const token = generateToken(user._id);
        res.json({
            success: true,
            data: { id: user._id, name: user.name, email: user.email, role: user.role },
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
    const user = await User.findById(req.user._id).select("-password"); 
    res.json({
        success: true,
        data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
});

export { register, login, me };
