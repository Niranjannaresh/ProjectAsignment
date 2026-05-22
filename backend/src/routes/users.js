const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticate = require('../middleware/auth');
const { rbacMiddleware, RBAC } = require('../middleware/rbac');

// All routes require authentication and admin role
router.use(authenticate);
router.use(rbacMiddleware(...RBAC.ADMIN_ONLY));

// GET /api/users
router.get('/', userController.list);

// POST /api/users
router.post('/', userController.createUser);

// PUT /api/users/:id/role
router.put('/:id/role', userController.updateRole);

// PUT /api/users/:id/toggle-active
router.put('/:id/toggle-active', userController.toggleActive);

module.exports = router;
