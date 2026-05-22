const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { generateToken } = require('../config/auth');

const authController = {
  async register(req, res, next) {
    try {
      const { email, password, name } = req.body;

      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res.status(409).json({ message: 'User with this email already exists.' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({
        data: { email, password: hashedPassword, name },
        select: { id: true, email: true, name: true, role: true, createdAt: true },
      });

      const token = generateToken({ id: user.id, email: user.email, role: user.role });

      res.status(201).json({
        message: 'User registered successfully.',
        user,
        token,
      });
    } catch (error) {
      next(error);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      if (!user.isActive) {
        return res.status(403).json({ message: 'Account has been deactivated.' });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const token = generateToken({ id: user.id, email: user.email, role: user.role });

      res.json({
        message: 'Login successful.',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          avatar: user.avatar,
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  },

  async getProfile(req, res, next) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatar: true,
          createdAt: true,
          projectMembers: {
            include: {
              project: {
                select: { id: true, name: true, status: true },
              },
            },
          },
        },
      });

      res.json(user);
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const { name, avatar } = req.body;
      const user = await prisma.user.update({
        where: { id: req.user.id },
        data: { ...(name && { name }), ...(avatar && { avatar }) },
        select: { id: true, email: true, name: true, role: true, avatar: true },
      });

      res.json({ message: 'Profile updated.', user });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = authController;
