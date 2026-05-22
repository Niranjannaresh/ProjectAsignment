const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const authenticate = require('../middleware/auth');
const { analyticsLimiter } = require('../middleware/rateLimiter');

// Authenticate all routes
router.use(authenticate);

// GET /api/analytics/dashboard - all roles
router.get('/dashboard', analyticsLimiter, analyticsController.getDashboard);

module.exports = router;
