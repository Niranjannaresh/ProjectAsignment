const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const authenticate = require('../middleware/auth');
const { rbacMiddleware, RBAC } = require('../middleware/rbac');
const { validate, projectSchema, projectUpdateSchema } = require('../middleware/validate');

// All routes require authentication
router.use(authenticate);

// GET /api/projects - all roles
router.get('/', projectController.list);

// GET /api/projects/:id - all roles
router.get('/:id', projectController.getById);

// POST /api/projects - admin and test-lead only
router.post('/', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), validate(projectSchema), projectController.create);

// PUT /api/projects/:id - admin and test-lead only
router.put('/:id', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), validate(projectUpdateSchema), projectController.update);

// DELETE /api/projects/:id - admin only
router.delete('/:id', rbacMiddleware(...RBAC.ADMIN_ONLY), projectController.remove);

// POST /api/projects/:id/members - admin and test-lead only
router.post('/:id/members', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), projectController.addMember);

// DELETE /api/projects/:id/members/:userId - admin and test-lead only
router.delete('/:id/members/:userId', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), projectController.removeMember);

// PUT /api/projects/:id/members/:userId - admin and test-lead only
router.put('/:id/members/:userId', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), projectController.updateMemberRole);

module.exports = router;
