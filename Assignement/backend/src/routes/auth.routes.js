const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

router.post(
  '/register',
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('Username must be 3-30 characters'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('role')
      .optional()
      .isIn(['manager', 'team_lead', 'employee'])
      .withMessage('Invalid role'),
    body('teamLeadId')
      .optional()
      .isMongoId()
      .withMessage('Invalid team lead id'),
  ],
  validate,
  async (req, res) => {
    try {
      const { username, email, password, role = 'employee', teamLeadId } = req.body;

      const existing = await User.findOne({
        $or: [{ email }, { username }],
      });
      if (existing) {
        return res.status(409).json({ message: 'Username or email already exists' });
      }

      let teamLead = null;
      if (role === 'employee' && teamLeadId) {
        teamLead = await User.findById(teamLeadId);
        if (!teamLead || teamLead.role !== 'team_lead') {
          return res.status(400).json({ message: 'Invalid team lead' });
        }
      }

      const hashed = await bcrypt.hash(password, 10);
      const user = await User.create({
        username,
        email,
        password: hashed,
        role,
        teamLead: teamLead ? teamLead._id : null,
      });

      const token = signToken(user);
      res.status(201).json({
        message: 'Registration successful',
        token,
        user,
      });
    } catch (error) {
      res.status(500).json({ message: 'Registration failed', error: error.message });
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email });

      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const token = signToken(user);
      res.json({
        message: 'Login successful',
        token,
        user,
      });
    } catch (error) {
      res.status(500).json({ message: 'Login failed', error: error.message });
    }
  }
);

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
