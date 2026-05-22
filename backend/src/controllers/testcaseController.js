const prisma = require('../config/database');
const cacheService = require('../services/cacheService');
const { paginate, sanitizeObject } = require('../utils/helpers');

const testCaseController = {
  async create(req, res, next) {
    try {
      const { title, description, priority, type, preConditions, postConditions, tags, projectId, steps } = sanitizeObject(req.body);

      const testCase = await prisma.testCase.create({
        data: {
          title,
          description,
          priority: priority || 'Medium',
          type: type || 'Functional',
          preConditions,
          postConditions,
          tags,
          projectId,
          createdBy: req.user.id,
          steps: steps ? { create: steps } : undefined,
        },
        include: {
          steps: { orderBy: { stepNumber: 'asc' } },
          creator: { select: { id: true, name: true } },
        },
      });

      await cacheService.invalidateProject(projectId);
      res.status(201).json({ message: 'Test case created.', testCase });
    } catch (error) {
      next(error);
    }
  },

  async list(req, res, next) {
    try {
      const { page = 1, limit = 20, projectId, priority, type, status, search, tags } = req.query;
      const { skip, take } = paginate(page, limit);

      const where = {};
      if (projectId) where.projectId = parseInt(projectId);
      if (priority) where.priority = priority;
      if (type) where.type = type;
      if (tags) where.tags = { contains: tags, mode: 'insensitive' };
      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [testCases, total] = await Promise.all([
        prisma.testCase.findMany({
          where,
          skip,
          take,
          orderBy: { updatedAt: 'desc' },
          include: {
            creator: { select: { id: true, name: true } },
            steps: { orderBy: { stepNumber: 'asc' } },
            _count: { select: { executions: true, suiteCases: true } },
          },
        }),
        prisma.testCase.count({ where }),
      ]);

      res.json({
        testCases,
        pagination: { page: parseInt(page), limit: take, total, pages: Math.ceil(total / take) },
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const testCase = await prisma.testCase.findUnique({
        where: { id: parseInt(id) },
        include: {
          steps: { orderBy: { stepNumber: 'asc' } },
          creator: { select: { id: true, name: true, email: true } },
          project: { select: { id: true, name: true } },
          executions: {
            orderBy: { executedAt: 'desc' },
            take: 10,
            include: {
              executedByUser: { select: { id: true, name: true } },
            },
          },
          suiteCases: {
            include: {
              suite: { select: { id: true, name: true } },
            },
          },
        },
      });

      if (!testCase) return res.status(404).json({ message: 'Test case not found.' });
      res.json(testCase);
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { title, description, priority, type, preConditions, postConditions, tags, steps } = sanitizeObject(req.body);

      const existing = await prisma.testCase.findUnique({ where: { id: parseInt(id) } });
      if (!existing) return res.status(404).json({ message: 'Test case not found.' });

      const testCase = await prisma.$transaction(async (tx) => {
        // Delete existing steps if new steps provided
        if (steps) {
          await tx.testStep.deleteMany({ where: { testCaseId: parseInt(id) } });
        }

        return tx.testCase.update({
          where: { id: parseInt(id) },
          data: {
            ...(title && { title }),
            ...(description !== undefined && { description }),
            ...(priority && { priority }),
            ...(type && { type }),
            ...(preConditions !== undefined && { preConditions }),
            ...(postConditions !== undefined && { postConditions }),
            ...(tags !== undefined && { tags }),
            ...(steps && { steps: { create: steps } }),
          },
          include: {
            steps: { orderBy: { stepNumber: 'asc' } },
            creator: { select: { id: true, name: true } },
          },
        });
      });

      await cacheService.invalidateProject(existing.projectId);
      res.json({ message: 'Test case updated.', testCase });
    } catch (error) {
      next(error);
    }
  },

  async remove(req, res, next) {
    try {
      const { id } = req.params;
      const testCase = await prisma.testCase.findUnique({ where: { id: parseInt(id) } });
      if (!testCase) return res.status(404).json({ message: 'Test case not found.' });

      await prisma.testCase.delete({ where: { id: parseInt(id) } });
      await cacheService.invalidateProject(testCase.projectId);
      res.json({ message: 'Test case deleted.' });
    } catch (error) {
      next(error);
    }
  },

  async bulkDelete(req, res, next) {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: 'Please provide an array of test case IDs.' });
      }

      const testCases = await prisma.testCase.findMany({
        where: { id: { in: ids } },
        select: { id: true, projectId: true },
      });

      await prisma.testCase.deleteMany({ where: { id: { in: ids } } });

      // Invalidate cache for affected projects
      const projectIds = [...new Set(testCases.map((tc) => tc.projectId))];
      await Promise.all(projectIds.map((pid) => cacheService.invalidateProject(pid)));

      res.json({ message: `${testCases.length} test cases deleted.` });
    } catch (error) {
      next(error);
    }
  },

  async bulkUpdatePriority(req, res, next) {
    try {
      const { ids, priority } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: 'Please provide an array of test case IDs.' });
      }

      const result = await prisma.testCase.updateMany({
        where: { id: { in: ids } },
        data: { priority },
      });

      // Invalidate all affected projects
      const testCases = await prisma.testCase.findMany({
        where: { id: { in: ids } },
        select: { projectId: true },
      });
      const projectIds = [...new Set(testCases.map((tc) => tc.projectId))];
      await Promise.all(projectIds.map((pid) => cacheService.invalidateProject(pid)));

      res.json({ message: `${result.count} test cases updated.` });
    } catch (error) {
      next(error);
    }
  },

  async bulkAssignSuite(req, res, next) {
    try {
      const { ids, suiteId } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: 'Please provide an array of test case IDs.' });
      }

      const suite = await prisma.testSuite.findUnique({ where: { id: parseInt(suiteId) } });
      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });

      const data = ids.map((caseId) => ({ suiteId: parseInt(suiteId), caseId }));
      await prisma.testSuiteCase.createMany({ data, skipDuplicates: true });

      await cacheService.invalidateSuites(suite.projectId);
      res.json({ message: `${ids.length} test cases assigned to suite.` });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = testCaseController;
