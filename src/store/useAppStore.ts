import { create } from 'zustand';
import type { Member, Product } from '../../shared/types.js';

interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

interface AppState {
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  cart: CartItem[];
  selectedMember: Member | null;
  showCheckout: boolean;

  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: number, qty: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  setSelectedMember: (m: Member | null) => void;
  setShowCheckout: (v: boolean) => void;
  setToast: (t: AppState['toast']) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  toast: null,
  cart: [],
  selectedMember: null,
  showCheckout: false,

  addToCart: (product, qty = 1) => {
    const cart = [...get().cart];
    const existing = cart.find(c => c.productId === product.id);
    if (existing) {
      existing.quantity += qty;
    } else {
      cart.push({
        productId: product.id,
        productName: `${product.brand} ${product.model}${product.spec ? ' ' + product.spec : ''}`,
        quantity: qty,
        unitPrice: product.sellPrice,
      });
    }
    set({ cart });
  },
  updateCartQty: (productId, qty) => {
    if (qty <= 0) {
      get().removeFromCart(productId);
      return;
    }
    const cart = get().cart.map(c => c.productId === productId ? { ...c, quantity: qty } : c);
    set({ cart });
  },
  removeFromCart: (productId) => {
    set({ cart: get().cart.filter(c => c.productId !== productId) });
  },
  clearCart: () => set({ cart: [], selectedMember: null, showCheckout: false }),
  setSelectedMember: (m) => set({ selectedMember: m }),
  setShowCheckout: (v) => set({ showCheckout: v }),
  setToast: (t) => {
    set({ toast: t });
    if (t) setTimeout(() => set({ toast: null }), 2500);
  },
}));
