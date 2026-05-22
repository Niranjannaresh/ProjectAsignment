const express = require('express');
const router = express.Router();
const testsuiteController = require('../controllers/testsuiteController');
const authenticate = require('../middleware/auth');
const { rbacMiddleware, RBAC } = require('../middleware/rbac');
const { validate, testSuiteSchema, testSuiteUpdateSchema } = require('../middleware/validate');

// All routes require authentication
router.use(authenticate);

// GET /api/testsuites - all roles
router.get('/', testsuiteController.list);

// GET /api/testsuites/:id - all roles
router.get('/:id', testsuiteController.getById);

// POST /api/testsuites - admin and test-lead only
router.post('/', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), validate(testSuiteSchema), testsuiteController.create);

// PUT /api/testsuites/:id - admin and test-lead only
router.put('/:id', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), validate(testSuiteUpdateSchema), testsuiteController.update);

// DELETE /api/testsuites/:id - admin and test-lead only
router.delete('/:id', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testsuiteController.remove);

// POST /api/testsuites/:id/cases - admin and test-lead only
router.post('/:id/cases', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testsuiteController.addCases);

// DELETE /api/testsuites/:id/cases/:caseId - admin and test-lead only
router.delete('/:id/cases/:caseId', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), testsuiteController.removeCase);

// POST /api/testsuites/:id/execute - admin, test-lead, tester
router.post('/:id/execute', rbacMiddleware(...RBAC.ADMIN_TEST_LEAD_AND_TESTER), testsuiteController.executeSuite);

module.exports = router;
