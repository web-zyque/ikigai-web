import api from "@/api/axios";
import type { DropDealWithProduct, CreateDropDealDto, UpdateDropDealDto } from "@/types/offers.types";

export const offersService = {
  list: () => api.get<DropDealWithProduct[]>("/drops-deals").then((r) => r.data),
  
  listActive: () => api.get<DropDealWithProduct[]>("/drops-deals/active").then((r) => r.data),
  
  create: (payload: CreateDropDealDto) => 
    api.post<DropDealWithProduct>("/drops-deals", payload).then((r) => r.data),
  
  update: (id: string, payload: UpdateDropDealDto) => 
    api.patch<DropDealWithProduct>(`/drops-deals/${id}`, payload).then((r) => r.data),
  
  remove: (id: string) => api.delete(`/drops-deals/${id}`).then((r) => r.data),
};

// Legacy export for backward compatibility
export const dropsDealsService = offersService;
