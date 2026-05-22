const prisma = require('../config/database');
const cacheService = require('../services/cacheService');
const { paginate, sanitizeObject } = require('../utils/helpers');

const testexecutionController = {
  async execute(req, res, next) {
    try {
      const { testCaseId, status, comment, defectId } = sanitizeObject(req.body);

      const testCase = await prisma.testCase.findUnique({ where: { id: testCaseId } });
      if (!testCase) return res.status(404).json({ message: 'Test case not found.' });

      const execution = await prisma.testExecution.create({
        data: {
          testCaseId,
          executedBy: req.user.id,
          status,
          comment,
          defectId,
        },
        include: {
          testCase: { select: { id: true, title: true, projectId: true } },
          executedByUser: { select: { id: true, name: true } },
        },
      });

      await cacheService.invalidateAnalytics(testCase.projectId);
      res.status(201).json({ message: 'Test execution recorded.', execution });
    } catch (error) {
      next(error);
    }
  },

  async list(req, res, next) {
    try {
      const { page = 1, limit = 20, testCaseId, projectId, status, executedBy } = req.query;
      const { skip, take } = paginate(page, limit);

      const where = {};
      if (testCaseId) where.testCaseId = parseInt(testCaseId);
      if (status) where.status = status;
      if (executedBy) where.executedBy = parseInt(executedBy);
      if (projectId) {
        where.testCase = { projectId: parseInt(projectId) };
      }

      const [executions, total] = await Promise.all([
        prisma.testExecution.findMany({
          where,
          skip,
          take,
          orderBy: { executedAt: 'desc' },
          include: {
            testCase: { select: { id: true, title: true, priority: true, type: true } },
            executedByUser: { select: { id: true, name: true } },
          },
        }),
        prisma.testExecution.count({ where }),
      ]);

      res.json({
        executions,
        pagination: { page: parseInt(page), limit: take, total, pages: Math.ceil(total / take) },
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const execution = await prisma.testExecution.findUnique({
        where: { id: parseInt(id) },
        include: {
          testCase: {
            include: {
              steps: { orderBy: { stepNumber: 'asc' } },
              project: { select: { id: true, name: true } },
            },
          },
          executedByUser: { select: { id: true, name: true, email: true } },
        },
      });

      if (!execution) return res.status(404).json({ message: 'Execution not found.' });
      res.json(execution);
    } catch (error) {
      next(error);
    }
  },

  async assignTester(req, res, next) {
    try {
      const { testCaseId, userId, projectId } = sanitizeObject(req.body);

      const assignment = await prisma.testAssignment.create({
        data: {
          testCaseId,
          userId,
          projectId,
          assignedBy: req.user.id,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });

      res.status(201).json({ message: 'Tester assigned.', assignment });
    } catch (error) {
      if (error.code === 'P2002') {
        return res.status(409).json({ message: 'This test case is already assigned to this user.' });
      }
      next(error);
    }
  },

  async getAssignments(req, res, next) {
    try {
      const { projectId, userId } = req.query;
      const where = {};
      if (projectId) where.projectId = parseInt(projectId);
      if (userId) where.userId = parseInt(userId);

      const assignments = await prisma.testAssignment.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          testCase: { select: { id: true, title: true, priority: true } },
        },
        orderBy: { assignedAt: 'desc' },
      });

      res.json({ assignments });
    } catch (error) {
      next(error);
    }
  },

  async uploadAttachment(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded.' });
      }

      const { id } = req.params;
      const execution = await prisma.testExecution.update({
        where: { id: parseInt(id) },
        data: { attachment: req.file.path },
      });

      res.json({ message: 'Attachment uploaded.', attachment: req.file.path });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = testexecutionController;
