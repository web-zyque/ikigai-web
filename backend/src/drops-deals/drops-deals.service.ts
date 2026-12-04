import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { eq, and, desc, asc } from 'drizzle-orm';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';
import { CreateDropDealDto, UpdateDropDealDto, DealType } from './dto/drops-deals.dto';

function calculateDiscount(sellingPrice: string, mrpPrice?: string): number {
  if (!mrpPrice) return 0;
  const selling = parseFloat(sellingPrice);
  const mrp = parseFloat(mrpPrice);
  if (mrp <= selling) return 0;
  const rawDiscount = ((mrp - selling) / mrp) * 100;
  // Round down to nearest 5%
  return Math.floor(rawDiscount / 5) * 5;
}

function generateBadgeAndHeadline(
  dealType: DealType,
  productName: string,
  discount: number,
): { badge: string; headline: string } {
  switch (dealType) {
    case 'NEW_DROP':
      return {
        badge: 'NEW',
        headline: `New Arrival: ${productName}`,
      };
    case 'BEST_SELLING':
      return {
        badge: 'BEST SELLER',
        headline: `Customer Favorite: ${productName}`,
      };
    case 'HOT_DEAL':
      if (discount >= 5) {
        return {
          badge: 'HOT',
          headline: `Hot Deal: Up to ${discount}% Off ${productName}`,
        };
      }
      return {
        badge: 'HOT',
        headline: `Limited Offer: ${productName}`,
      };
  }
}

@Injectable()
export class DropsDealsService {
  constructor(
    @Inject(DB) private db: NeonDatabase<typeof schema>,
  ) {}

  async create(dto: CreateDropDealDto) {
    // Get product info
    const product = await this.db.query.products.findFirst({
      where: eq(schema.products.id, dto.productId),
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Calculate discount
    const discount = calculateDiscount(product.sellingPrice, product.mrpPrice ?? undefined);

    // Generate badge and headline
    const { badge, headline } = generateBadgeAndHeadline(
      dto.dealType,
      product.name,
      discount,
    );

    // Get max sort order
    const result = await this.db
      .select()
      .from(schema.dropsDeals)
      .orderBy(desc(schema.dropsDeals.sortOrder))
      .limit(1);
    const maxSortOrder = result.length > 0 ? result[0].sortOrder : 0;

    // Create drop/deal
    const [dropDeal] = await this.db
      .insert(schema.dropsDeals)
      .values({
        productId: dto.productId,
        dealType: dto.dealType,
        badge,
        headline,
        isActive: dto.isActive ?? true,
        sortOrder: maxSortOrder + 1,
      })
      .returning();

    return this.findOne(dropDeal.id);
  }

  async findAll() {
    const dropsDeals = await this.db
      .select()
      .from(schema.dropsDeals)
      .orderBy(desc(schema.dropsDeals.sortOrder), desc(schema.dropsDeals.createdAt));

    const results: any[] = [];
    for (const dd of dropsDeals) {
      const product = await this.db.query.products.findFirst({
        where: eq(schema.products.id, dd.productId),
      });

      const images = await this.db
        .select()
        .from(schema.productImages)
        .where(eq(schema.productImages.productId, dd.productId))
        .orderBy(asc(schema.productImages.displayOrder));

      if (product) {
        results.push({
          id: dd.id,
          productId: dd.productId,
          dealType: dd.dealType,
          badge: dd.badge,
          headline: dd.headline,
          isActive: dd.isActive,
          sortOrder: dd.sortOrder,
          createdAt: dd.createdAt.toISOString(),
          updatedAt: dd.updatedAt.toISOString(),
          product: {
            id: product.id,
            name: product.name,
            sellingPrice: product.sellingPrice,
            mrpPrice: product.mrpPrice,
            images: images.map((img) => ({
              imageUrl: img.imageUrl,
            })),
            publicationStatus: product.publicationStatus,
            stockQuantity: product.stockQuantity,
          },
        });
      }
    }

    return results;
  }

  async findAllActive() {
    const dropsDeals = await this.db
      .select()
      .from(schema.dropsDeals)
      .where(eq(schema.dropsDeals.isActive, true))
      .orderBy(desc(schema.dropsDeals.sortOrder), desc(schema.dropsDeals.createdAt));

    const results: any[] = [];
    for (const dd of dropsDeals) {
      const product = await this.db.query.products.findFirst({
        where: eq(schema.products.id, dd.productId),
      });

      if (!product || product.publicationStatus !== 'active' || product.stockQuantity <= 0) {
        continue;
      }

      const images = await this.db
        .select()
        .from(schema.productImages)
        .where(eq(schema.productImages.productId, dd.productId))
        .orderBy(asc(schema.productImages.displayOrder));

      results.push({
        id: dd.id,
        productId: dd.productId,
        dealType: dd.dealType,
        badge: dd.badge,
        headline: dd.headline,
        isActive: dd.isActive,
        sortOrder: dd.sortOrder,
        createdAt: dd.createdAt.toISOString(),
        updatedAt: dd.updatedAt.toISOString(),
        product: {
          id: product.id,
          name: product.name,
          sellingPrice: product.sellingPrice,
          mrpPrice: product.mrpPrice,
          images: images.map((img) => ({
            imageUrl: img.imageUrl,
          })),
          publicationStatus: product.publicationStatus,
          stockQuantity: product.stockQuantity,
        },
      });
    }

    return results;
  }

  async findOne(id: string) {
    const dropDeal = await this.db.query.dropsDeals.findFirst({
      where: eq(schema.dropsDeals.id, id),
    });

    if (!dropDeal) {
      throw new NotFoundException('Drop/Deal not found');
    }

    const product = await this.db.query.products.findFirst({
      where: eq(schema.products.id, dropDeal.productId),
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const images = await this.db
      .select()
      .from(schema.productImages)
      .where(eq(schema.productImages.productId, dropDeal.productId))
      .orderBy(asc(schema.productImages.displayOrder));

    return {
      id: dropDeal.id,
      productId: dropDeal.productId,
      dealType: dropDeal.dealType,
      badge: dropDeal.badge,
      headline: dropDeal.headline,
      isActive: dropDeal.isActive,
      sortOrder: dropDeal.sortOrder,
      createdAt: dropDeal.createdAt.toISOString(),
      updatedAt: dropDeal.updatedAt.toISOString(),
      product: {
        id: product.id,
        name: product.name,
        sellingPrice: product.sellingPrice,
        mrpPrice: product.mrpPrice,
        images: images.map((img) => ({
          imageUrl: img.imageUrl,
        })),
        publicationStatus: product.publicationStatus,
        stockQuantity: product.stockQuantity,
      },
    };
  }

  async update(id: string, dto: UpdateDropDealDto) {
    const dropDeal = await this.db.query.dropsDeals.findFirst({
      where: eq(schema.dropsDeals.id, id),
    });

    if (!dropDeal) {
      throw new NotFoundException('Drop/Deal not found');
    }

    const [updated] = await this.db
      .update(schema.dropsDeals)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(eq(schema.dropsDeals.id, id))
      .returning();

    return this.findOne(updated.id);
  }

  async remove(id: string) {
    const dropDeal = await this.db.query.dropsDeals.findFirst({
      where: eq(schema.dropsDeals.id, id),
    });

    if (!dropDeal) {
      throw new NotFoundException('Drop/Deal not found');
    }

    await this.db.delete(schema.dropsDeals).where(eq(schema.dropsDeals.id, id));

    return { message: 'Drop/Deal deleted successfully' };
  }
}
