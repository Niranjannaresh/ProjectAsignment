const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { paginate } = require('../utils/helpers');

const userController = {
  async list(req, res, next) {
    try {
      const { page = 1, limit = 50, role, search, isActive } = req.query;
      const { skip, take } = paginate(page, Math.min(limit, 100));

      const where = {};
      if (role) where.role = role;
      if (isActive !== undefined) where.isActive = isActive === 'true';
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            isActive: true,
            avatar: true,
            createdAt: true,
            _count: { select: { testExecutions: true, projectMembers: true } },
          },
        }),
        prisma.user.count({ where }),
      ]);

      res.json({
        users,
        pagination: { page: parseInt(page), limit: take, total, pages: Math.ceil(total / take) },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateRole(req, res, next) {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ message: 'Cannot change your own role.' });
      }

      const user = await prisma.user.update({
        where: { id: parseInt(id) },
        data: { role },
        select: { id: true, email: true, name: true, role: true },
      });

      res.json({ message: 'User role updated.', user });
    } catch (error) {
      next(error);
    }
  },

  async toggleActive(req, res, next) {
    try {
      const { id } = req.params;

      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ message: 'Cannot deactivate yourself.' });
      }

      const user = await prisma.user.findUnique({ where: { id: parseInt(id) } });
      if (!user) return res.status(404).json({ message: 'User not found.' });

      const updated = await prisma.user.update({
        where: { id: parseInt(id) },
        data: { isActive: !user.isActive },
        select: { id: true, email: true, name: true, isActive: true },
      });

      res.json({
        message: `User ${updated.isActive ? 'activated' : 'deactivated'}.`,
        user: updated,
      });
    } catch (error) {
      next(error);
    }
  },

  async createUser(req, res, next) {
    try {
      const { email, password, name, role } = req.body;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) return res.status(409).json({ message: 'Email already exists.' });

      const hashedPassword = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({
        data: { email, password: hashedPassword, name, role: role || 'tester' },
        select: { id: true, email: true, name: true, role: true, createdAt: true },
      });

      res.status(201).json({ message: 'User created.', user });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = userController;
