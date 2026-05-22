const prisma = require('../config/database');
const cacheService = require('../services/cacheService');

const analyticsController = {
  async getDashboard(req, res, next) {
    try {
      const { projectId } = req.query;
      if (!projectId) return res.status(400).json({ message: 'projectId is required.' });

      const pid = parseInt(projectId);

      // Try cache first
      const cached = await cacheService.getAnalytics(pid);
      if (cached) return res.json(cached);

      const [
        totalTestCases,
        totalExecutions,
        statusCounts,
        priorityCounts,
        typeCounts,
        recentExecutions,
        testerProgress,
        dailyTrend,
      ] = await Promise.all([
        prisma.testCase.count({ where: { projectId: pid } }),
        prisma.testExecution.count({
          where: { testCase: { projectId: pid } },
        }),
        prisma.testExecution.groupBy({
          by: ['status'],
          where: { testCase: { projectId: pid } },
          _count: true,
        }),
        prisma.testCase.groupBy({
          by: ['priority'],
          where: { projectId: pid },
          _count: true,
        }),
        prisma.testCase.groupBy({
          by: ['type'],
          where: { projectId: pid },
          _count: true,
        }),
        prisma.testExecution.findMany({
          where: { testCase: { projectId: pid } },
          orderBy: { executedAt: 'desc' },
          take: 20,
          include: {
            testCase: { select: { id: true, title: true } },
            executedByUser: { select: { id: true, name: true } },
          },
        }),
        prisma.testExecution.groupBy({
          by: ['executedBy'],
          where: { testCase: { projectId: pid } },
          _count: true,
        }),
        // Daily execution trends for line chart (last 14 days)
        prisma.$queryRaw`
          SELECT 
            DATE(te."executedAt") as date,
            COUNT(*)::int as total,
            SUM(CASE WHEN te.status = 'Pass' THEN 1 ELSE 0 END)::int as passed,
            SUM(CASE WHEN te.status = 'Fail' THEN 1 ELSE 0 END)::int as failed
          FROM "TestExecution" te
          JOIN "TestCase" tc ON te."testCaseId" = tc.id
          WHERE tc."projectId" = ${pid}
            AND te."executedAt" >= NOW() - INTERVAL '14 days'
          GROUP BY DATE(te."executedAt")
          ORDER BY date ASC
        `,
      ]);

      // Build status distribution
      const statusDistribution = {
        Pass: 0,
        Fail: 0,
        Blocked: 0,
        Skipped: 0,
        Pending: totalTestCases - totalExecutions,
      };
      statusCounts.forEach((s) => {
        if (s.status !== 'Pending') statusDistribution[s.status] = s._count;
      });

      // Build priority distribution
      const priorityDistribution = { Low: 0, Medium: 0, High: 0, Critical: 0 };
      priorityCounts.forEach((p) => { priorityDistribution[p.priority] = p._count; });

      // Build type distribution
      const typeDistribution = {};
      typeCounts.forEach((t) => { typeDistribution[t.type] = t._count; });

      // Get user names for tester progress
      const userIds = testerProgress.map((t) => t.executedBy);
      const users = userIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true },
          })
        : [];
      const userMap = {};
      users.forEach((u) => { userMap[u.id] = u.name; });

      const testerData = testerProgress.map((t) => ({
        userId: t.executedBy,
        name: userMap[t.executedBy] || 'Unknown',
        executions: t._count,
      }));

      // Calculate pass rate
      const passRate = totalExecutions > 0
        ? Math.round((statusDistribution.Pass / totalExecutions) * 100)
        : 0;

      const defectDensity = totalTestCases > 0
        ? Math.round((statusDistribution.Fail / totalTestCases) * 100)
        : 0;

      // Format daily trends for line chart
      const executionTrend = (dailyTrend || []).map((d) => ({
        date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        total: Number(d.total),
        passed: Number(d.passed),
        failed: Number(d.failed),
      }));

      const analytics = {
        summary: {
          totalTestCases,
          totalExecutions,
          ...statusDistribution,
          passRate,
          defectDensity,
          coverage: totalTestCases > 0
            ? Math.round((totalExecutions / totalTestCases) * 100)
            : 0,
        },
        statusDistribution,
        priorityDistribution,
        typeDistribution,
        testerProgress: testerData,
        recentExecutions,
        executionTrend,
      };

      // Cache for 15 minutes
      await cacheService.setAnalytics(pid, analytics);

      res.json(analytics);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = analyticsController;
