import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '@/services/products.service';

export const useCategories = (includeArchived = false) => {
  return useQuery({
    queryKey: ['categories', includeArchived],
    queryFn: () => categoriesApi.getAll({ includeArchived }),
    staleTime: 1000 * 60 * 5,
  });
};
