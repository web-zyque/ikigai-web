// TODO: Connect to real API for catalog data
export const STORE_CATEGORIES: any[] = [];
export const STORE_BRANDS: any[] = [];
export const STORE_PRODUCTS: any[] = [];

export function detectSearchIntent(query: string) {
  return { type: "search" };
}

