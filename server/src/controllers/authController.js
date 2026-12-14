import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isValidEmail } from '../utils/validation.js';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}

function sendAuthResponse(res, user, statusCode = 200) {
  const token = signToken(user);
  res.status(statusCode).json({
    success: true,
    token,
    user: user.toPublicProfile()
  });
}

export const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role = 'student',
    department,
    studentId,
    designation,
    officeRoom,
    bio
  } = req.body;

  if (!['student', 'faculty'].includes(role)) {
    throw new AppError('Registration is only allowed for student or faculty roles.', 400);
  }

  if (!name || !name.trim()) {
    throw new AppError('Full name is required.', 400);
  }

  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  if (!password || String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  if (!department || !department.trim()) {
    throw new AppError('Department is required.', 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
    department: department.trim(),
    studentId: role === 'student' ? (studentId || '').trim() : '',
    designation: role === 'faculty' ? (designation || 'Faculty Member').trim() : '',
    officeRoom: role === 'faculty' ? (officeRoom || '').trim() : '',
    bio: role === 'faculty' ? (bio || '').trim() : ''
  });

  sendAuthResponse(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!isValidEmail(email) || !password) {
    throw new AppError('Please provide both a valid email and password.', 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.role === 'admin') {
    throw new AppError('Administrators must sign in through the dedicated Admin Login page.', 403);
  }

  sendAuthResponse(res, user, 200);
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!isValidEmail(email) || !password) {
    throw new AppError('Please provide both administrator email and password.', 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid administrator credentials.', 401);
  }

  if (user.role !== 'admin') {
    throw new AppError('Access denied. This login is restricted to administrators.', 403);
  }

  sendAuthResponse(res, user, 200);
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toPublicProfile()
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'department'];
  if (req.user.role === 'student') {
    allowedFields.push('studentId');
  } else if (req.user.role === 'faculty') {
    allowedFields.push('designation', 'officeRoom', 'bio');
  }

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
    }
  }

  if (updates.name !== undefined && updates.name.length < 2) {
    throw new AppError('Name must be at least 2 characters.', 400);
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    user: updatedUser.toPublicProfile()
  });
});
