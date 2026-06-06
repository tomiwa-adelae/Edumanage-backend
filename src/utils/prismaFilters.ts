// utils/prismaFilters.ts
export const notDeleted = () => ({
  isDeleted: { not: true },
});
