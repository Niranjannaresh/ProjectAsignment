const { getCache, setCache, invalidateCache, invalidateProjectCache, CACHE_TTL } = require('../config/redis');

const cacheService = {
  async getAnalytics(projectId) {
    return getCache(`analytics:project:${projectId}`);
  },

  async setAnalytics(projectId, data) {
    await setCache(`analytics:project:${projectId}`, data, CACHE_TTL.ANALYTICS);
  },

  async getSuites(projectId) {
    return getCache(`suites:project:${projectId}`);
  },

  async setSuites(projectId, data) {
    await setCache(`suites:project:${projectId}`, data, CACHE_TTL.TEST_SUITE);
  },

  async getProject(projectId) {
    return getCache(`project:${projectId}`);
  },

  async setProject(projectId, data) {
    await setCache(`project:${projectId}`, data, CACHE_TTL.PROJECT_META);
  },

  async invalidateProject(projectId) {
    await invalidateProjectCache(projectId);
  },

  async invalidateAnalytics(projectId) {
    await invalidateCache(`analytics:project:${projectId}`);
  },

  async invalidateSuites(projectId) {
    await invalidateCache(`suites:project:${projectId}`);
  },
};

module.exports = cacheService;
