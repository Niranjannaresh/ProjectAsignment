const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const messages = error.details.map((d) => d.message).join(', ');
      return res.status(400).json({ message: 'Validation error', errors: messages });
    }
    next();
  };
};

// Auth schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  name: Joi.string().min(2).max(100).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// Project schemas
const projectSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('', null),
  version: Joi.string().max(20).default('1.0.0'),
  status: Joi.string().valid('Active', 'Inactive', 'Archived').default('Active'),
});

const projectUpdateSchema = Joi.object({
  name: Joi.string().min(2).max(200),
  description: Joi.string().max(2000).allow('', null),
  version: Joi.string().max(20),
  status: Joi.string().valid('Active', 'Inactive', 'Archived'),
});

// Test Case schemas
const testCaseSchema = Joi.object({
  title: Joi.string().min(2).max(500).required(),
  description: Joi.string().max(5000).allow('', null),
  priority: Joi.string().valid('Low', 'Medium', 'High', 'Critical').default('Medium'),
  type: Joi.string().valid('Functional', 'Integration', 'Regression', 'Smoke', 'UI', 'API').default('Functional'),
  preConditions: Joi.string().max(2000).allow('', null),
  postConditions: Joi.string().max(2000).allow('', null),
  tags: Joi.string().max(500).allow('', null),
  projectId: Joi.number().integer().required(),
  steps: Joi.array().items(
    Joi.object({
      stepNumber: Joi.number().integer().min(1).required(),
      action: Joi.string().min(1).max(2000).required(),
      expectedResult: Joi.string().max(2000).allow('', null),
    })
  ),
});

const testCaseUpdateSchema = Joi.object({
  title: Joi.string().min(2).max(500),
  description: Joi.string().max(5000).allow('', null),
  priority: Joi.string().valid('Low', 'Medium', 'High', 'Critical'),
  type: Joi.string().valid('Functional', 'Integration', 'Regression', 'Smoke', 'UI', 'API'),
  preConditions: Joi.string().max(2000).allow('', null),
  postConditions: Joi.string().max(2000).allow('', null),
  tags: Joi.string().max(500).allow('', null),
  steps: Joi.array().items(
    Joi.object({
      stepNumber: Joi.number().integer().min(1).required(),
      action: Joi.string().min(1).max(2000).required(),
      expectedResult: Joi.string().max(2000).allow('', null),
    })
  ),
});

// Test Suite schemas
const testSuiteSchema = Joi.object({
  name: Joi.string().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('', null),
  projectId: Joi.number().integer().required(),
});

const testSuiteUpdateSchema = Joi.object({
  name: Joi.string().min(2).max(200),
  description: Joi.string().max(2000).allow('', null),
});

// Test Execution schemas
const testExecutionSchema = Joi.object({
  testCaseId: Joi.number().integer().required(),
  status: Joi.string().valid('Pass', 'Fail', 'Blocked', 'Skipped').required(),
  comment: Joi.string().max(2000).allow('', null),
  defectId: Joi.string().max(100).allow('', null),
});

// Assignment schema
const assignSchema = Joi.object({
  testCaseId: Joi.number().integer().required(),
  userId: Joi.number().integer().required(),
  projectId: Joi.number().integer().required(),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  projectSchema,
  projectUpdateSchema,
  testCaseSchema,
  testCaseUpdateSchema,
  testSuiteSchema,
  testSuiteUpdateSchema,
  testExecutionSchema,
  assignSchema,
};
