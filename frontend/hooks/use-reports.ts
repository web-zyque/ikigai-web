"use client";

import { useQuery } from "@tanstack/react-query";
import { reportsService, type GetReportsParams } from "@/services/reports.service";

export const reportsKeys = {
  all: ['reports'] as const,
  list: (params?: GetReportsParams) => [...reportsKeys.all, 'list', params] as const,
};

export function useReports(params?: GetReportsParams) {
  return useQuery({
    queryKey: reportsKeys.list(params),
    queryFn: () => reportsService.getReports(params),
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}
