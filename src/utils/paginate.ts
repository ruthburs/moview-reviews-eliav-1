import type { Page, PageRequest } from '../types/domain';

export function toPageResponse<T>({ items, total }: Page<T>, { page, limit }: PageRequest) {
  return {
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
