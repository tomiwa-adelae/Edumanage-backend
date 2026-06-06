import { PaginatedResult } from '../common/interfaces/pagination.interface';

export function createPaginatedResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export function getPaginationParams(page: number = 1, limit: number = 5) {
  const skip = (page - 1) * limit;
  return {
    skip,
    take: limit,
  };
}
