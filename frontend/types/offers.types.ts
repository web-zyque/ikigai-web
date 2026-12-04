export type DealType = "NEW_DROP" | "BEST_SELLING" | "HOT_DEAL";

export interface DropDeal {
  id: string;
  productId: string;
  dealType: DealType;
  badge: string;
  headline: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface DropDealWithProduct extends DropDeal {
  product: {
    id: string;
    name: string;
    sellingPrice: string;
    mrpPrice?: string;
    images: { imageUrl: string }[];
    publicationStatus: string;
    stockQuantity: number;
  };
}

export interface CreateDropDealDto {
  productId: string;
  dealType: DealType;
  isActive?: boolean;
}

export interface UpdateDropDealDto {
  isActive?: boolean;
  sortOrder?: number;
}
