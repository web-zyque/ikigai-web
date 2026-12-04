import { ProductResponse } from '@/types/products.types';

export interface StoreProduct {
  id: string;
  name: string;
  price: string;
  brand: string;
  category: string;
  categoryLabel?: string;
  partType?: string;
  imageUrl?: string;
  image: string;
  images?: string[];
  mrpPrice?: string;
  vehicleCompatibility?: any[];
  description?: string;
  material?: string;
  warranty?: string;
  warrantyType?: 'none' | 'lifetime' | 'custom';
  warrantyDuration?: number;
  warrantyUnit?: 'days' | 'weeks' | 'months' | 'years';
  sizeType?: 'standard' | 'inch';
  sizes?: any[];
  color?: string;
  stockQuantity?: number;
  inStock?: boolean;
  acceptCod?: boolean;
  acceptUpi?: boolean;
  features?: string[];
}

export function mapProductToStoreProduct(product: ProductResponse): StoreProduct {
  let mainImage: { imageUrl: string } | undefined;

  if (product.variants && product.variants.length > 0) {
    const firstVariant = product.variants[0];
    if (firstVariant.images && firstVariant.images.length > 0) {
      mainImage = firstVariant.images.find(img => img.isMainImage) || firstVariant.images[0];
    }
  }

  if (!mainImage && product.images && product.images.length > 0) {
    mainImage = product.images.find(img => img.isMainImage) || product.images[0];
  }
  
  return {
    id: product.id,
    name: product.name,
    price: `₹${parseFloat(product.sellingPrice).toLocaleString("en-IN")}`,
    mrpPrice: product.mrpPrice ? `₹${parseFloat(product.mrpPrice).toLocaleString("en-IN")}` : undefined,
    image: mainImage?.imageUrl || "/images/category_lighting.jpg",
    images: product.images.length > 0 
      ? product.images.map(img => img.imageUrl) 
      : ["/images/category_lighting.jpg"],
    category: product.category.slug,
    categoryLabel: product.category.name,
    brand: product.brand || "Ikigai Customs",
    vehicleCompatibility: product.vehicleCompatibility,
    description: product.description,
    material: product.material,
    warranty: product.warranty,
    warrantyType: product.warrantyType,
    warrantyDuration: product.warrantyDuration ?? undefined,
    warrantyUnit: product.warrantyUnit ?? undefined,
    sizeType: product.sizeType,
    sizes: product.sizes,
    color: product.color,
    stockQuantity: product.stockQuantity,
    inStock: product.inventoryStatus !== "out_of_stock",
    acceptCod: product.acceptCod,
    acceptUpi: product.acceptUpi,
    features: [
      "Direct OEM replacement fitment",
      "Engineered for high stress and endurance",
      "Backed by Ikigai quality assurance guarantee",
    ],
  };
}


export function mapProductsToStoreProducts(products: ProductResponse[]): StoreProduct[] {
  return products.map(mapProductToStoreProduct);
}
