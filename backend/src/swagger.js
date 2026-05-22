const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Test Case Management API',
      version: '1.0.0',
      description: 'API for managing test cases, test suites, test executions, and projects',
      contact: {
        name: 'Support',
        email: 'support@testcasemanager.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            name: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'test_lead', 'tester', 'read_only'] },
          },
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            version: { type: 'string' },
            status: { type: 'string', enum: ['Active', 'Inactive', 'Archived'] },
          },
        },
        TestCase: {
          type: 'object',
          required: ['title', 'projectId'],
          properties: {
            id: { type: 'integer' },
            title: { type: 'string' },
            description: { type: 'string' },
            priority: { type: 'string', enum: ['Low', 'Medium', 'High', 'Critical'] },
            type: { type: 'string', enum: ['Functional', 'Integration', 'Regression', 'Smoke', 'UI', 'API'] },
            preConditions: { type: 'string' },
            postConditions: { type: 'string' },
            tags: { type: 'string' },
            projectId: { type: 'integer' },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepNumber: { type: 'integer' },
                  action: { type: 'string' },
                  expectedResult: { type: 'string' },
                },
              },
            },
          },
        },
        TestSuite: {
          type: 'object',
          required: ['name', 'projectId'],
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            projectId: { type: 'integer' },
          },
        },
        TestExecution: {
          type: 'object',
          required: ['testCaseId', 'status'],
          properties: {
            id: { type: 'integer' },
            testCaseId: { type: 'integer' },
            status: { type: 'string', enum: ['Pass', 'Fail', 'Blocked', 'Skipped', 'Pending'] },
            comment: { type: 'string' },
            defectId: { type: 'string' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
