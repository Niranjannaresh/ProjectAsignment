const express = require('express');
const router = express.Router();
const testCaseController = require('../controllers/testcaseController');
const authenticate = require('../middleware/auth');
const { rbacMiddleware, RBAC } = require('../middleware/rbac');
const { validate, testCaseSchema, testCaseUpdateSchema } = require('../middleware/validate');
const { testCaseLimiter } = require('../middleware/rateLimiter');

// All routes require authentication
router.use(authenticate);

// GET /api/testcases - all roles
router.get('/', testCaseController.list);

// GET /api/testcases/:id - all roles
router.get('/:id', testCaseController.getById);

// POST /api/testcases - admin and test-lead only
router.post('/', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testCaseLimiter, validate(testCaseSchema), testCaseController.create);

// PUT /api/testcases/:id - admin and test-lead only
router.put('/:id', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testCaseLimiter, validate(testCaseUpdateSchema), testCaseController.update);

// DELETE /api/testcases/:id - admin and test-lead only
router.delete('/:id', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testCaseController.remove);

// POST /api/testcases/bulk/delete - admin and test-lead only
router.post('/bulk/delete', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testCaseController.bulkDelete);

// POST /api/testcases/bulk/priority - admin and test-lead only
router.post('/bulk/priority', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testCaseController.bulkUpdatePriority);

// POST /api/testcases/bulk/suite - admin and test-lead only
router.post('/bulk/suite', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testCaseController.bulkAssignSuite);

module.exports = router;
