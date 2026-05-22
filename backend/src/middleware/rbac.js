const rbacMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have the required permissions.',
        required: allowedRoles,
        yourRole: req.user.role,
      });
    }

    next();
  };
};

// Role constants for easier usage
const ROLES = {
  ADMIN: 'admin',
  TEST_LEAD: 'test_lead',
  TESTER: 'tester',
  READ_ONLY: 'read_only',
};

// Pre-defined role sets
const RBAC = {
  ALL: [ROLES.ADMIN, ROLES.TEST_LEAD, ROLES.TESTER, ROLES.READ_ONLY],
  ADMIN_ONLY: [ROLES.ADMIN],
  ADMIN_AND_TEST_LEAD: [ROLES.ADMIN, ROLES.TEST_LEAD],
  ADMIN_TEST_LEAD_AND_TESTER: [ROLES.ADMIN, ROLES.TEST_LEAD, ROLES.TESTER],
};

module.exports = { rbacMiddleware, ROLES, RBAC };
