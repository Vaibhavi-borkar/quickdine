const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password) {
        res.status(400);
        throw new Error("Name, email, and password are required");
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        res.status(400);
        throw new Error("An account with this email already exists");
    }

    // Only allow "owner" to be self-assigned; "admin" must be set manually in the DB
    const safeRole = role === "owner" ? "owner" : "user";

    const user = await User.create({ name, email, password, phone, role: safeRole });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
        success: true,
        token,
        user: user.toSafeObject(),
    });
});

// @desc    Log in an existing user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error("Email and password are required");
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
        res.status(401);
        throw new Error("Invalid email or password");
    }

    const token = generateToken(user._id, user.role);

    res.json({
        success: true,
        token,
        user: user.toSafeObject(),
    });
});

// @desc    Get the currently authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
    res.json({ success: true, user: req.user.toSafeObject() });
});

module.exports = { register, login, getMe };
