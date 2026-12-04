"use client";

import React, { useState, useMemo } from "react";
import { Menu } from "lucide-react";
import { useMobileMenu } from "@/contexts/admin-layout-context";
import { ReportTab, DateFilterType } from "@/types/reports.types";
import { exportToPdf } from "@/utils/exportPdf";
import { useReports } from "@/hooks/use-reports";
import ReportsHeader from "@/components/admin/reports/ReportsHeader";
import SalesReportView from "@/components/admin/reports/SalesReportView";
import InventoryReportView from "@/components/admin/reports/InventoryReportView";
import OrdersReportView from "@/components/admin/reports/OrdersReportView";
import RevenueReportView from "@/components/admin/reports/RevenueReportView";

export default function ReportsPage() {
  const { setMobileOpen } = useMobileMenu();

  const [activeTab, setActiveTab] = useState<ReportTab>("sales");
  const [dateFilter, setDateFilter] = useState<DateFilterType>("last7days");
  const [customStartDate, setCustomStartDate] = useState("2026-10-01");
  const [customEndDate, setCustomEndDate] = useState("2026-10-11");

  // Fetch reports data from API
  const reportsParams = useMemo(() => {
    const params: any = { dateFilter };
    
    if (dateFilter === 'custom') {
      params.startDate = customStartDate;
      params.endDate = customEndDate;
    }
    
    return params;
  }, [dateFilter, customStartDate, customEndDate]);

  const { data: reportData, isLoading, error } = useReports(reportsParams);

  const handleExportPDF = () => {
    if (!reportData) {
      alert("Reports data is not available. Please wait for the data to load.");
      return;
    }

    const timestamp = new Date().toISOString().split("T")[0];
    const dateRangeLabel =
      dateFilter === "today"
        ? "Today"
        : dateFilter === "last7days"
        ? "Last 7 Days"
        : dateFilter === "thisMonth"
        ? "This Month"
        : `${customStartDate} to ${customEndDate}`;

    switch (activeTab) {
      case "sales": {
        const points =
          reportData.salesTrends.monthly.length > 0
            ? reportData.salesTrends.monthly
            : reportData.salesTrends.daily;

        const headers = [
          "Interval",
          "Timeline",
          "Orders Placed",
          "Sales Volume",
          "Avg Order Value",
        ];
        const rows = points.map((p: any) => [
          p.label,
          p.fullDate,
          p.orders,
          `₹${p.sales.toLocaleString("en-IN")}`,
          `₹${(p.orders > 0 ? Math.round(p.sales / p.orders) : 0).toLocaleString("en-IN")}`,
        ]);

        exportToPdf({
          title: "IKIGAI CUSTOMS CAR ACCESSORIES",
          subtitle: "Sales Performance & Velocity Report",
          dateRange: dateRangeLabel,
          metrics: [
            {
              label: "Total Gross Sales",
              value: `₹${reportData.metrics.totalSales.toLocaleString("en-IN")}`,
            },
            {
              label: "Orders Placed",
              value: `${reportData.metrics.totalOrders} Orders`,
            },
            {
              label: "Avg Order Value",
              value: `₹${reportData.metrics.avgOrderValue.toLocaleString("en-IN")}`,
            },
          ],
          headers,
          rows,
          filename: `ikigai-sales-report-${dateFilter}-${timestamp}.pdf`,
        });
        break;
      }

      case "inventory": {
        const headers = [
          "SKU",
          "Product Name",
          "Category",
          "Units Sold",
          "Revenue",
          "Stock",
          "Status",
        ];
        const rows = reportData.bestSellers.map((item: any) => [
          item.sku,
          item.name,
          item.category,
          item.unitsSold,
          `₹${item.revenue.toLocaleString("en-IN")}`,
          item.stock,
          item.status,
        ]);

        exportToPdf({
          title: "IKIGAI AUTO PARTS & ACCESSORIES",
          subtitle: "Products & Inventory Health Report",
          dateRange: dateRangeLabel,
          metrics: [
            {
              label: "Catalog Items",
              value: `${reportData.metrics.totalProducts} Items`,
            },
            {
              label: "Low Stock Alert",
              value: `${reportData.metrics.lowStockProducts} Items`,
            },
            {
              label: "Out of Stock",
              value: `${reportData.metrics.outOfStockProducts} Items`,
            },
          ],
          headers,
          rows,
          filename: `ikigai-inventory-report-${dateFilter}-${timestamp}.pdf`,
        });
        break;
      }

      case "orders": {
        const headers = [
          "Status Category",
          "Orders Count",
          "Share (%)",
          "Gross Value",
        ];
        const rows = reportData.ordersBreakdown.map((row: any) => [
          row.status,
          row.count,
          `${row.percentage}%`,
          `₹${row.totalValue.toLocaleString("en-IN")}`,
        ]);

        exportToPdf({
          title: "IKIGAI AUTO PARTS & ACCESSORIES",
          subtitle: "Orders & Fulfillment Report",
          dateRange: dateRangeLabel,
          metrics: [
            {
              label: "Total Orders",
              value: `${reportData.metrics.totalOrders} Orders`,
            },
            {
              label: "Completed",
              value: `${reportData.metrics.completedOrders} Orders`,
            },
            {
              label: "Cancelled",
              value: `${reportData.metrics.cancelledOrders} Orders`,
            },
          ],
          headers,
          rows,
          filename: `ikigai-orders-report-${dateFilter}-${timestamp}.pdf`,
        });
        break;
      }

      case "revenue": {
        const headers = [
          "Payment Method",
          "Transactions",
          "Collected Revenue",
          "Volume Share",
        ];
        const rows = reportData.paymentBreakdown.map((row: any) => [
          row.method,
          row.transactions,
          `₹${row.amount.toLocaleString("en-IN")}`,
          `${row.percentage}%`,
        ]);

        exportToPdf({
          title: "IKIGAI AUTO PARTS & ACCESSORIES",
          subtitle: "Revenue & Payment Methods Summary",
          dateRange: dateRangeLabel,
          metrics: [
            {
              label: "Total Gross Revenue",
              value: `₹${reportData.metrics.totalRevenue.toLocaleString("en-IN")}`,
            },
            {
              label: "Paid Transactions",
              value: `${reportData.metrics.totalOrders} Txns`,
            },
            {
              label: "Avg Transaction Size",
              value: `₹${reportData.metrics.avgOrderValue.toLocaleString("en-IN")}`,
            },
          ],
          headers,
          rows,
          filename: `ikigai-revenue-report-${dateFilter}-${timestamp}.pdf`,
        });
        break;
      }
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-white/5 bg-black/90 px-6 lg:px-12 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Open navigation menu"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 border border-white/20 text-white hover:bg-[#640C0C] transition-colors lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <h1 className="text-xl font-bold tracking-tight text-white lg:hidden">Reports</h1>
        </div>
      </header>


      <main className="flex-1 px-6 lg:px-12 py-1 space-y-6 w-full flex flex-col justify-start">

        <ReportsHeader
          activeTab={activeTab}
          onTabChange={setActiveTab}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
          customStartDate={customStartDate}
          onCustomStartDateChange={setCustomStartDate}
          customEndDate={customEndDate}
          onCustomEndDateChange={setCustomEndDate}
          onExportPDF={handleExportPDF}
        />

        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-white/60">Loading reports data...</div>
          </div>
        )}

        {error && (
          <div className="rounded-[20px] border border-red-500/20 bg-red-500/10 p-6">
            <p className="text-red-400">Failed to load reports data. Please try again.</p>
          </div>
        )}

        {!isLoading && !error && reportData && (
          <>
            {activeTab === "sales" && <SalesReportView data={reportData} />}
            {activeTab === "inventory" && <InventoryReportView data={reportData} />}
            {activeTab === "orders" && <OrdersReportView data={reportData} />}
            {activeTab === "revenue" && <RevenueReportView data={reportData} />}
          </>
        )}
      </main>
    </>
  );
}
