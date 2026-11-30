import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Helper: Generate a signed JWT token for a user
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user account
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // --- Input Validation ---
    if (!name || !email || !password) {
      return sendError(
        res,
        HTTP_STATUS.BAD_REQUEST,
        'All fields are required: name, email, password'
      );
    }

    if (password.length < 6) {
      return sendError(
        res,
        HTTP_STATUS.BAD_REQUEST,
        'Password must be at least 6 characters long'
      );
    }

    // --- Check for duplicate email ---
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return sendError(
        res,
        HTTP_STATUS.CONFLICT,
        'An account with this email already exists. Please log in instead.'
      );
    }

    // --- Hash the password (salt rounds: 12) ---
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // --- Save the new user to MongoDB ---
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword
    });

    // --- Generate JWT ---
    const token = generateToken(user);

    // Note: user.toJSON() automatically removes password (see User model transform)
    return sendSuccess(
      res,
      HTTP_STATUS.CREATED,
      'Account created successfully! Welcome to StyleKart.',
      { user, token }
    );
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Log in with email and password, receive a JWT token
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // --- Input Validation ---
    if (!email || !password) {
      return sendError(
        res,
        HTTP_STATUS.BAD_REQUEST,
        'Email and password are required'
      );
    }

    // --- Find user (explicitly select password since it has select:false) ---
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user) {
      // Generic message — do NOT reveal whether the email exists
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Invalid email or password'
      );
    }

    // --- Compare provided password with hashed password ---
    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Invalid email or password'
      );
    }

    // --- Generate JWT ---
    const token = generateToken(user);

    // Remove password from the user object before sending response
    const userResponse = user.toJSON();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      'Logged in successfully! Welcome back.',
      { user: userResponse, token }
    );
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get the currently logged-in user's profile
 * @access  Protected (requires valid JWT)
 */
export const getMe = async (req, res, next) => {
  try {
    // req.userId is set by the protect middleware
    const user = await User.findById(req.userId);

    if (!user) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'User account not found');
    }

    return sendSuccess(res, HTTP_STATUS.OK, 'User profile retrieved successfully', { user });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/auth/logout
 * @desc    Logout (stateless — client must discard the token)
 * @access  Public
 */
export const logout = (req, res) => {
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    'Logged out successfully. Please discard your token on the client side.',
    null
  );
};
