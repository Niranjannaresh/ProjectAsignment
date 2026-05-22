const prisma = require('../config/database');
const cacheService = require('../services/cacheService');
const { sanitizeObject } = require('../utils/helpers');

const testsuiteController = {
  async create(req, res, next) {
    try {
      const { name, description, projectId } = sanitizeObject(req.body);

      const suite = await prisma.testSuite.create({
        data: { name, description, projectId, createdBy: req.user.id },
      });

      await cacheService.invalidateSuites(projectId);
      res.status(201).json({ message: 'Test suite created.', suite });
    } catch (error) {
      next(error);
    }
  },

  async list(req, res, next) {
    try {
      const { projectId } = req.query;
      const where = {};
      if (projectId) where.projectId = parseInt(projectId);

      const cached = projectId ? await cacheService.getSuites(parseInt(projectId)) : null;
      if (cached) return res.json({ suites: cached });

      const suites = await prisma.testSuite.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        include: {
          creator: { select: { id: true, name: true } },
          _count: { select: { suiteCases: true } },
        },
      });

      if (projectId) await cacheService.setSuites(parseInt(projectId), suites);
      res.json({ suites });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const suite = await prisma.testSuite.findUnique({
        where: { id: parseInt(id) },
        include: {
          creator: { select: { id: true, name: true } },
          project: { select: { id: true, name: true } },
          suiteCases: {
            include: {
              testCase: {
                include: {
                  creator: { select: { id: true, name: true } },
                  steps: { orderBy: { stepNumber: 'asc' } },
                },
              },
            },
          },
        },
      });

      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });
      res.json(suite);
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description } = sanitizeObject(req.body);

      const suite = await prisma.testSuite.findUnique({ where: { id: parseInt(id) } });
      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });

      const updated = await prisma.testSuite.update({
        where: { id: parseInt(id) },
        data: { ...(name && { name }), ...(description !== undefined && { description }) },
      });

      await cacheService.invalidateSuites(suite.projectId);
      res.json({ message: 'Test suite updated.', suite: updated });
    } catch (error) {
      next(error);
    }
  },

  async remove(req, res, next) {
    try {
      const { id } = req.params;
      const suite = await prisma.testSuite.findUnique({ where: { id: parseInt(id) } });
      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });

      await prisma.testSuite.delete({ where: { id: parseInt(id) } });
      await cacheService.invalidateSuites(suite.projectId);
      res.json({ message: 'Test suite deleted.' });
    } catch (error) {
      next(error);
    }
  },

  async addCases(req, res, next) {
    try {
      const { id } = req.params;
      const { caseIds } = req.body;

      const suite = await prisma.testSuite.findUnique({ where: { id: parseInt(id) } });
      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });

      const data = caseIds.map((caseId) => ({ suiteId: parseInt(id), caseId }));
      await prisma.testSuiteCase.createMany({ data, skipDuplicates: true });

      await cacheService.invalidateSuites(suite.projectId);
      res.json({ message: `${caseIds.length} test cases added to suite.` });
    } catch (error) {
      next(error);
    }
  },

  async removeCase(req, res, next) {
    try {
      const { id, caseId } = req.params;

      const suite = await prisma.testSuite.findUnique({ where: { id: parseInt(id) } });
      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });

      await prisma.testSuiteCase.deleteMany({
        where: { suiteId: parseInt(id), caseId: parseInt(caseId) },
      });

      await cacheService.invalidateSuites(suite.projectId);
      res.json({ message: 'Test case removed from suite.' });
    } catch (error) {
      next(error);
    }
  },

  async executeSuite(req, res, next) {
    try {
      const { id } = req.params;

      const suite = await prisma.testSuite.findUnique({
        where: { id: parseInt(id) },
        include: { suiteCases: true },
      });
      if (!suite) return res.status(404).json({ message: 'Test suite not found.' });

      const executions = suite.suiteCases.map((sc) => ({
        testCaseId: sc.caseId,
        executedBy: req.user.id,
        status: 'Pending',
      }));

      await prisma.testExecution.createMany({ data: executions });

      await cacheService.invalidateProject(suite.projectId);
      res.json({ message: `Suite execution started for ${executions.length} test cases.` });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = testsuiteController;
