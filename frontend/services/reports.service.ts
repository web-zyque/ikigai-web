import api from "@/api/axios";
import type { ReportMetrics, SalesTrendPoint, BestSellingProduct, OrderStatusBreakdown, PaymentMethodBreakdown } from "@/types/reports.types";

export interface ReportsResponse {
  metrics: ReportMetrics;
  salesTrends: {
    daily: SalesTrendPoint[];
    monthly: SalesTrendPoint[];
  };
  bestSellers: BestSellingProduct[];
  ordersBreakdown: OrderStatusBreakdown[];
  paymentBreakdown: PaymentMethodBreakdown[];
}

export interface GetReportsParams {
  dateFilter?: 'today' | 'last7days' | 'thisMonth' | 'custom';
  startDate?: string;
  endDate?: string;
}

export const reportsService = {
  getReports: (params?: GetReportsParams) => {
    const searchParams = new URLSearchParams();
    
    if (params?.dateFilter) {
      searchParams.append('dateFilter', params.dateFilter);
    }
    
    if (params?.startDate) {
      searchParams.append('startDate', params.startDate);
    }
    
    if (params?.endDate) {
      searchParams.append('endDate', params.endDate);
    }
    
    const queryString = searchParams.toString();
    const url = queryString ? `/admin/reports?${queryString}` : '/admin/reports';
    
    return api.get<ReportsResponse>(url).then((r) => r.data);
  },
};
