const prisma = require('../config/database');
const cacheService = require('../services/cacheService');
const { paginate, sanitizeObject } = require('../utils/helpers');

const projectController = {
  async create(req, res, next) {
    try {
      const { name, description, version, status } = sanitizeObject(req.body);
      const project = await prisma.project.create({
        data: {
          name,
          description,
          version: version || '1.0.0',
          status: status || 'Active',
          createdBy: req.user.id,
        },
      });

      // Auto-add creator as admin member
      await prisma.projectMember.create({
        data: {
          projectId: project.id,
          userId: req.user.id,
          role: 'test_lead',
        },
      });

      await cacheService.invalidateProject(project.id);
      res.status(201).json({ message: 'Project created.', project });
    } catch (error) {
      next(error);
    }
  },

  async list(req, res, next) {
    try {
      const { page = 1, limit = 20, status, search } = req.query;
      const { skip, take } = paginate(page, limit);

      const where = {};
      if (status) where.status = status;
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      // Non-admin users only see their projects
      if (req.user.role !== 'admin') {
        where.members = { some: { userId: req.user.id } };
      }

      const [projects, total] = await Promise.all([
        prisma.project.findMany({
          where,
          skip,
          take,
          orderBy: { updatedAt: 'desc' },
          include: {
            creator: { select: { id: true, name: true, email: true } },
            _count: { select: { testCases: true, testSuites: true, members: true } },
          },
        }),
        prisma.project.count({ where }),
      ]);

      res.json({
        projects,
        pagination: { page: parseInt(page), limit: take, total, pages: Math.ceil(total / take) },
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const { id } = req.params;

      const cached = await cacheService.getProject(parseInt(id));
      if (cached) return res.json(cached);

      const project = await prisma.project.findUnique({
        where: { id: parseInt(id) },
        include: {
          creator: { select: { id: true, name: true, email: true } },
          members: {
            include: {
              user: { select: { id: true, name: true, email: true, role: true } },
            },
          },
          _count: { select: { testCases: true, testSuites: true } },
        },
      });

      if (!project) return res.status(404).json({ message: 'Project not found.' });

      await cacheService.setProject(project.id, project);
      res.json(project);
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, version, status } = sanitizeObject(req.body);

      const project = await prisma.project.findUnique({ where: { id: parseInt(id) } });
      if (!project) return res.status(404).json({ message: 'Project not found.' });

      const updated = await prisma.project.update({
        where: { id: parseInt(id) },
        data: { ...(name && { name }), ...(description !== undefined && { description }), ...(version && { version }), ...(status && { status }) },
      });

      await cacheService.invalidateProject(parseInt(id));
      res.json({ message: 'Project updated.', project: updated });
    } catch (error) {
      next(error);
    }
  },

  async remove(req, res, next) {
    try {
      const { id } = req.params;
      await prisma.project.delete({ where: { id: parseInt(id) } });
      await cacheService.invalidateProject(parseInt(id));
      res.json({ message: 'Project deleted.' });
    } catch (error) {
      next(error);
    }
  },

  async addMember(req, res, next) {
    try {
      const { id } = req.params;
      const { userId, role } = req.body;

      const existing = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: parseInt(id), userId } },
      });
      if (existing) return res.status(409).json({ message: 'User is already a member.' });

      const member = await prisma.projectMember.create({
        data: { projectId: parseInt(id), userId, role: role || 'tester' },
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
      });

      await cacheService.invalidateProject(parseInt(id));
      res.status(201).json({ message: 'Member added.', member });
    } catch (error) {
      next(error);
    }
  },

  async removeMember(req, res, next) {
    try {
      const { id, userId } = req.params;
      await prisma.projectMember.delete({
        where: { projectId_userId: { projectId: parseInt(id), userId: parseInt(userId) } },
      });
      await cacheService.invalidateProject(parseInt(id));
      res.json({ message: 'Member removed.' });
    } catch (error) {
      next(error);
    }
  },

  async updateMemberRole(req, res, next) {
    try {
      const { id, userId } = req.params;
      const { role } = req.body;

      const member = await prisma.projectMember.update({
        where: { projectId_userId: { projectId: parseInt(id), userId: parseInt(userId) } },
        data: { role },
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
      });

      await cacheService.invalidateProject(parseInt(id));
      res.json({ message: 'Member role updated.', member });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = projectController;
