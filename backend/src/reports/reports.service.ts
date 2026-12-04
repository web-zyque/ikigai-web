import { Injectable, Inject } from '@nestjs/common';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { and, eq, gte, lte, sql, desc, inArray } from 'drizzle-orm';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';
import { orders, orderItems, products, categories } from '../db/schema';
import {
  GetReportsQueryDto,
  ReportsResponse,
  SalesTrendPoint,
  BestSellingProduct,
  OrderStatusBreakdown,
  PaymentMethodBreakdown,
} from './dto/reports.dto';

@Injectable()
export class ReportsService {
  constructor(@Inject(DB) private db: NeonDatabase<typeof schema>) {}

  async getReports(query: GetReportsQueryDto): Promise<ReportsResponse> {
    const { startDate: start, endDate: end } = this.getDateRange(query);

    // Run all queries in parallel for better performance
    const [
      metricsData,
      dailyTrends,
      monthlyTrends,
      bestSellersData,
      ordersBreakdownData,
      paymentBreakdownData,
    ] = await Promise.all([
      this.getMetrics(start, end),
      this.getSalesTrends(start, end, 'daily'),
      this.getSalesTrends(start, end, 'monthly'),
      this.getBestSellers(start, end),
      this.getOrdersBreakdown(start, end),
      this.getPaymentBreakdown(start, end),
    ]);

    return {
      metrics: metricsData,
      salesTrends: {
        daily: dailyTrends,
        monthly: monthlyTrends,
      },
      bestSellers: bestSellersData,
      ordersBreakdown: ordersBreakdownData,
      paymentBreakdown: paymentBreakdownData,
    };
  }

  private getDateRange(query: GetReportsQueryDto): { startDate: Date; endDate: Date } {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    switch (query.dateFilter) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        break;

      case 'last7days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
        break;

      case 'thisMonth':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
        break;

      case 'custom':
        if (query.startDate && query.endDate) {
          startDate = new Date(query.startDate);
          endDate = new Date(query.endDate);
          endDate.setHours(23, 59, 59, 999);
        } else {
          // Fallback to last 7 days
          startDate = new Date(now);
          startDate.setDate(startDate.getDate() - 6);
          startDate.setHours(0, 0, 0, 0);
        }
        break;

      default:
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
    }

    return { startDate, endDate };
  }

  private async getMetrics(startDate: Date, endDate: Date) {
    // Get total sales and orders
    const [salesData] = await this.db
      .select({
        totalSales: sql<number>`COALESCE(SUM(CAST(${orders.totalAmount} AS DECIMAL)), 0)`,
        totalOrders: sql<number>`COUNT(${orders.id})`,
        completedOrders: sql<number>`COUNT(CASE WHEN ${orders.orderStatus} = 'DELIVERED' THEN 1 END)`,
        cancelledOrders: sql<number>`COUNT(CASE WHEN ${orders.orderStatus} = 'CANCELLED' THEN 1 END)`,
        pendingOrders: sql<number>`COUNT(CASE WHEN ${orders.orderStatus} IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED') THEN 1 END)`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, startDate),
          lte(orders.createdAt, endDate),
          inArray(orders.orderStatus, ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
        ),
      );

    // Get product stats
    const [productStats] = await this.db
      .select({
        totalProducts: sql<number>`COUNT(${products.id})`,
        lowStockProducts: sql<number>`COUNT(CASE WHEN ${products.stockQuantity} <= ${products.lowStockThreshold} AND ${products.stockQuantity} > 0 THEN 1 END)`,
        outOfStockProducts: sql<number>`COUNT(CASE WHEN ${products.stockQuantity} = 0 THEN 1 END)`,
      })
      .from(products)
      .where(eq(products.publicationStatus, 'active'));

    const totalSales = Number(salesData?.totalSales || 0);
    const totalOrders = Number(salesData?.totalOrders || 0);

    return {
      totalSales,
      totalOrders,
      avgOrderValue: totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0,
      totalProducts: Number(productStats?.totalProducts || 0),
      lowStockProducts: Number(productStats?.lowStockProducts || 0),
      outOfStockProducts: Number(productStats?.outOfStockProducts || 0),
      totalRevenue: totalSales,
      pendingOrders: Number(salesData?.pendingOrders || 0),
      completedOrders: Number(salesData?.completedOrders || 0),
      cancelledOrders: Number(salesData?.cancelledOrders || 0),
    };
  }

  private async getSalesTrends(
    startDate: Date,
    endDate: Date,
    granularity: 'daily' | 'monthly',
  ): Promise<SalesTrendPoint[]> {
    // Use raw SQL for the entire TO_CHAR expression since format string must be literal
    const dateExpression = granularity === 'daily' 
      ? sql.raw(`TO_CHAR(created_at, 'YYYY-MM-DD')`)
      : sql.raw(`TO_CHAR(created_at, 'YYYY-MM')`);
    
    const trends = await this.db
      .select({
        dateKey: sql<string>`${dateExpression}`,
        sales: sql<number>`COALESCE(SUM(CAST(${orders.totalAmount} AS DECIMAL)), 0)`,
        orderCount: sql<number>`COUNT(${orders.id})`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, startDate),
          lte(orders.createdAt, endDate),
          inArray(orders.orderStatus, ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']),
        ),
      )
      .groupBy(dateExpression)
      .orderBy(dateExpression);

    return trends.map((row) => {
      const date = new Date(row.dateKey);
      return {
        label: this.formatLabel(date, granularity),
        fullDate: this.formatFullDate(date, granularity),
        sales: Number(row.sales),
        orders: Number(row.orderCount),
      };
    });
  }

  private formatLabel(date: Date, granularity: 'daily' | 'monthly'): string {
    if (granularity === 'daily') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return days[date.getDay()];
    } else {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return months[date.getMonth()];
    }
  }

  private formatFullDate(date: Date, granularity: 'daily' | 'monthly'): string {
    if (granularity === 'daily') {
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } else {
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
    }
  }

  private async getBestSellers(startDate: Date, endDate: Date): Promise<BestSellingProduct[]> {
    const bestSellers = await this.db
      .select({
        productId: orderItems.productId,
        productName: orderItems.productName,
        sku: orderItems.sku,
        unitsSold: sql<number>`SUM(${orderItems.quantity})`,
        revenue: sql<number>`SUM(CAST(${orderItems.totalPrice} AS DECIMAL))`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(
          gte(orders.createdAt, startDate),
          lte(orders.createdAt, endDate),
          inArray(orders.orderStatus, ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']),
        ),
      )
      .groupBy(orderItems.productId, orderItems.productName, orderItems.sku)
      .orderBy(desc(sql`SUM(${orderItems.quantity})`))
      .limit(10);

    // Get product details including category and stock
    const productIds = bestSellers.map((item) => item.productId);
    
    if (productIds.length === 0) return [];

    const productsData = await this.db
      .select({
        id: products.id,
        categoryName: categories.name,
        stockQuantity: products.stockQuantity,
        lowStockThreshold: products.lowStockThreshold,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(inArray(products.id, productIds));

    const productMap = new Map(
      productsData.map((p) => [
        p.id,
        {
          category: p.categoryName || 'Uncategorized',
          stock: p.stockQuantity || 0,
          lowStockThreshold: p.lowStockThreshold || 5,
        },
      ]),
    );

    return bestSellers.map((item) => {
      const productInfo = productMap.get(item.productId) || {
        category: 'Uncategorized',
        stock: 0,
        lowStockThreshold: 5,
      };

      let status: 'In Stock' | 'Low Stock' | 'Out of Stock';
      if (productInfo.stock === 0) {
        status = 'Out of Stock';
      } else if (productInfo.stock <= productInfo.lowStockThreshold) {
        status = 'Low Stock';
      } else {
        status = 'In Stock';
      }

      return {
        id: item.productId,
        name: item.productName,
        category: productInfo.category,
        sku: item.sku,
        unitsSold: Number(item.unitsSold),
        revenue: Number(item.revenue),
        stock: productInfo.stock,
        status,
      };
    });
  }

  private async getOrdersBreakdown(
    startDate: Date,
    endDate: Date,
  ): Promise<OrderStatusBreakdown[]> {
    const breakdown = await this.db
      .select({
        status: orders.orderStatus,
        count: sql<number>`COUNT(${orders.id})`,
        totalValue: sql<number>`COALESCE(SUM(CAST(${orders.totalAmount} AS DECIMAL)), 0)`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, startDate),
          lte(orders.createdAt, endDate),
        ),
      )
      .groupBy(orders.orderStatus);

    const totalOrders = breakdown.reduce((sum, item) => sum + Number(item.count), 0);

    const statusMapping: Record<string, 'Delivered' | 'Processing' | 'Pending' | 'Cancelled'> = {
      DELIVERED: 'Delivered',
      SHIPPED: 'Processing',
      PROCESSING: 'Processing',
      CONFIRMED: 'Pending',
      PENDING: 'Pending',
      AWAITING_PAYMENT: 'Pending',
      CANCELLED: 'Cancelled',
    };

    const aggregated = new Map<string, { count: number; totalValue: number }>();

    for (const item of breakdown) {
      const mappedStatus = statusMapping[item.status] || 'Pending';
      const existing = aggregated.get(mappedStatus) || { count: 0, totalValue: 0 };
      aggregated.set(mappedStatus, {
        count: existing.count + Number(item.count),
        totalValue: existing.totalValue + Number(item.totalValue),
      });
    }

    return Array.from(aggregated.entries()).map(([status, data]) => ({
      status: status as 'Delivered' | 'Processing' | 'Pending' | 'Cancelled',
      count: data.count,
      percentage: totalOrders > 0 ? Math.round((data.count / totalOrders) * 100) : 0,
      totalValue: data.totalValue,
    }));
  }

  private async getPaymentBreakdown(
    startDate: Date,
    endDate: Date,
  ): Promise<PaymentMethodBreakdown[]> {
    const breakdown = await this.db
      .select({
        method: orders.paymentMethod,
        transactions: sql<number>`COUNT(${orders.id})`,
        amount: sql<number>`COALESCE(SUM(CAST(${orders.totalAmount} AS DECIMAL)), 0)`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, startDate),
          lte(orders.createdAt, endDate),
          inArray(orders.orderStatus, ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']),
        ),
      )
      .groupBy(orders.paymentMethod);

    const totalAmount = breakdown.reduce((sum, item) => sum + Number(item.amount), 0);

    return breakdown.map((item) => ({
      method: item.method === 'COD' ? 'Cash on Delivery' : item.method === 'ONLINE' ? 'Online Payment (UPI/Card)' : item.method,
      transactions: Number(item.transactions),
      amount: Number(item.amount),
      percentage: totalAmount > 0 ? Math.round((Number(item.amount) / totalAmount) * 100) : 0,
    }));
  }
}
