const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret, jwtExpiresIn } = require('../config/config');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const signToken = (id) => jwt.sign({ id }, jwtSecret, { expiresIn: jwtExpiresIn });

// POST /api/v1/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // We don't want anyone registering themselves as an admin!
    // So if they try to pass 'admin', default them back to 'user'.
    let safeRole = 'user';
    if (role === 'admin') {
      console.warn(`Attempted admin registration by ${email}`);
      safeRole = 'user';
    } else if (role) {
      safeRole = role;
    }

    // Create the new user in the database
    const user = await User.create({ 
      name: name, 
      email: email, 
      password: password, 
      role: safeRole 
    });
    
    // Generate a JWT token for them so they are logged in immediately
    const token = signToken(user._id);

    // Send back the token and the user info (but never the password)
    sendSuccess(res, { 
      token: token, 
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      } 
    }, 201, 'Registered successfully!');
  } catch (err) {
    console.error("Registration error:", err);
    next(err);
  }
};

// POST /api/v1/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find the user by email, and explicitly select the password field since it's hidden by default
    const user = await User.findOne({ email: email }).select('+password');
    
    // Check if the user exists
    if (!user) {
      return sendError(res, 'Invalid email or password', 401);
    }
    
    // Check if the password matches the hashed password in the DB
    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return sendError(res, 'Invalid email or password', 401);
    }

    // Don't let deactivated users log in
    if (user.isActive === false) {
      return sendError(res, 'Your account has been deactivated', 403);
    }

    // Sign a new token
    const token = signToken(user._id);
    
    sendSuccess(res, { 
      token: token, 
      user: { 
        id: user._id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      } 
    }, 200, 'Logged in successfully!');
  } catch (err) {
    console.error("Login Error:", err);
    next(err);
  }
};

// GET /api/v1/auth/me
exports.getMe = async (req, res) => {
  sendSuccess(res, { user: req.user }, 200, 'User fetched');
};
