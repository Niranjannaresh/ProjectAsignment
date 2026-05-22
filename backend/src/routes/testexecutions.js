const express = require('express');
const router = express.Router();
const testexecutionController = require('../controllers/testexecutionController');
const authenticate = require('../middleware/auth');
const { rbacMiddleware, RBAC } = require('../middleware/rbac');
const { validate, testExecutionSchema, assignSchema } = require('../middleware/validate');
const { executionLimiter } = require('../middleware/rateLimiter');
const upload = require('../middleware/upload');

// All routes require authentication
router.use(authenticate);

// GET /api/testexecutions - all roles
router.get('/', testexecutionController.list);

// GET /api/testexecutions/:id - all roles
router.get('/:id', testexecutionController.getById);

// POST /api/testexecutions - admin, test-lead, tester
router.post('/', rbacMiddleware(...RBAC.ADMIN_TEST_LEAD_AND_TESTER), executionLimiter, validate(testExecutionSchema), testexecutionController.execute);

// POST /api/testexecutions/assign - admin, test-lead
router.post('/assign', rbacMiddleware(...RBAC.ADMIN_AND_TEST_LEAD), validate(assignSchema), testexecutionController.assignTester);

// GET /api/testexecutions/assignments/list
router.get('/assignments/list', testexecutionController.getAssignments);

// POST /api/testexecutions/:id/attachment - admin, test-lead, tester
router.post('/:id/attachment', rbacMiddleware(...RBAC.ADMIN_TEST_LEAD_AND_TESTER), upload.single('attachment'), testexecutionController.uploadAttachment);

module.exports = router;
