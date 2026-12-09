const { z } = require('zod');

const MAX_LIMIT = 50;

const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(20),
};

function toSkip({ page, limit }) {
  return (page - 1) * limit;
}

function buildMeta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

module.exports = { MAX_LIMIT, paginationQuery, toSkip, buildMeta };
