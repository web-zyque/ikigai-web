"use client";

import { useCallback, useEffect, useState } from "react";
import { Menu, Plus, Trash2, TrendingUp, Flame, PackagePlus } from "lucide-react";
import { useMobileMenu } from "@/contexts/admin-layout-context";
import type { DropDealWithProduct, CreateDropDealDto } from "@/types/drops-deals.types";
import type { ProductResponse } from "@/types/products.types";
import { dropsDealsService } from "@/services/drops-deals.service";
import { productsApi } from "@/services/products.service";
import { useToastStore } from "@/stores/toast-store";
import AddEditDropDealModal from "@/components/admin/drops-deals/AddEditDropDealModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

function getDealTypeConfig(dealType: string) {
  switch (dealType) {
    case "NEW_DROP":
      return { icon: PackagePlus, color: "emerald", label: "New Drop" };
    case "BEST_SELLING":
      return { icon: TrendingUp, color: "blue", label: "Best Selling" };
    case "HOT_DEAL":
      return { icon: Flame, color: "red", label: "Hot Deal" };
    default:
      return { icon: PackagePlus, color: "emerald", label: "New Drop" };
  }
}

export default function DropsDealsPage() {
  const { setMobileOpen } = useMobileMenu();
  const addToast = useToastStore((state) => state.addToast);
  const [dropsList, setDropsList] = useState<DropDealWithProduct[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<DropDealWithProduct | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await dropsDealsService.list();
      setDropsList(data);
    } catch (error) {
      addToast("Could not load drops & deals.", "error");
    }
  }, [addToast]);

  const loadProducts = useCallback(async () => {
    try {
      const response = await productsApi.getAll();
      setProducts(response.products);
    } catch (error) {
      addToast("Could not load products.", "error");
    }
  }, [addToast]);

  useEffect(() => {
    void refresh();
    void loadProducts();
  }, [refresh, loadProducts]);

  const handleSave = async (data: CreateDropDealDto) => {
    await dropsDealsService.create(data);
    addToast("Drop/Deal created successfully.");
    await refresh();
  };

  const handleToggleActive = async (item: DropDealWithProduct) => {
    try {
      await dropsDealsService.update(item.id, { isActive: !item.isActive });
      addToast(`Drop/Deal ${!item.isActive ? "activated" : "deactivated"}.`);
      await refresh();
    } catch (error) {
      addToast("Could not update status.", "error");
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      await dropsDealsService.remove(itemToDelete.id);
      addToast("Drop/Deal deleted.");
      setItemToDelete(null);
      await refresh();
    } catch (error) {
      addToast("Could not delete drop/deal.", "error");
    }
  };

  return (
    <>
      <main className="flex-1 px-4 lg:px-8 py-6 space-y-4 w-full flex flex-col justify-start">
        {/* Header */}
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              className="grid h-10 w-10 place-items-center rounded-full bg-white/10 border border-white/20 text-white hover:bg-[#640C0C] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white">Latest Drops & Deals</h1>
              <p className="text-xs text-white/50 mt-0.5">
                Curate featured products for the homepage and offers page
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="ml-auto inline-flex items-center gap-2 rounded-full bg-[#640C0C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8b0d0d] transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Drop / Deal</span>
          </button>
        </div>

        {/* List */}
        <div className="space-y-3">
          {dropsList.length === 0 && (
            <div className="rounded-xl border border-white/5 bg-[#121212] p-12 text-center">
              <PackagePlus className="h-12 w-12 text-white/20 mx-auto mb-3" />
              <p className="text-sm text-white/50">No drops or deals yet.</p>
              <p className="text-xs text-white/30 mt-1">
                Click "Add Drop / Deal" to create your first featured item.
              </p>
            </div>
          )}

          {dropsList.map((item) => {
            const config = getDealTypeConfig(item.dealType);
            const Icon = config.icon;
            const isProductActive = item.product.publicationStatus === 'active' && item.product.stockQuantity > 0;

            return (
              <div
                key={item.id}
                className="flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-[#121212] hover:bg-white/[0.02] transition-colors"
              >
                {/* Product Image */}
                <div className="relative shrink-0">
                  <img
                    src={item.product.images[0]?.imageUrl || "/placeholder.png"}
                    alt={item.product.name}
                    className="w-20 h-20 rounded-lg object-cover bg-white/5"
                  />
                  <div className="absolute top-1 left-1">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide ${
                        config.color === "emerald"
                          ? "bg-emerald-500 text-white"
                          : config.color === "blue"
                          ? "bg-blue-500 text-white"
                          : "bg-red-500 text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Icon
                      className={`h-4 w-4 ${
                        config.color === "emerald"
                          ? "text-emerald-400"
                          : config.color === "blue"
                          ? "text-blue-400"
                          : "text-red-400"
                      }`}
                    />
                    <span className="text-xs text-white/50 font-medium">{config.label}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">{item.headline}</h3>
                  <p className="text-xs text-white/50 truncate mt-0.5">{item.product.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-white/70">
                      ₹{item.product.sellingPrice}
                    </span>
                    {!isProductActive && (
                      <span className="text-xs text-amber-400 font-medium">
                        ⚠ Product inactive/out of stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {/* Active Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      item.isActive ? "bg-emerald-500" : "bg-white/10"
                    }`}
                    title={item.isActive ? "Active" : "Inactive"}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        item.isActive ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="p-2 rounded-lg text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Add Modal */}
      <AddEditDropDealModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSave}
        products={products}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Drop / Deal"
        description={`Are you sure you want to remove "${itemToDelete?.headline}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </>
  );
}
