function paginar({ page = 1, pageSize = 10 } = {}) {
  const p = Math.max(1, Number(page) || 1);
  const t = Math.min(50, Math.max(1, Number(pageSize) || 10));
  return { page: p, pageSize: t, limit: t, offset: (p - 1) * t };
}
module.exports = { paginar };
