import { create } from "zustand";
import { apiRequest } from "../api/client";

const GUEST_CART_KEY = "library_guest_cart";
const FLAT_FEE = 5;

const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveGuestCart = (items) => {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
};

const buildCartTotals = (items, feePerBook = FLAT_FEE) => {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  return {
    items,
    totalItems,
    feePerBook,
    estimatedTotal: totalItems * feePerBook,
  };
};

const useCartStore = create((set, get) => ({
  items: [],
  totalItems: 0,
  feePerBook: FLAT_FEE,
  estimatedTotal: 0,
  isLoggedInCart: false,

  loadCart: async (isLoggedIn) => {
    if (!isLoggedIn) {
      const guestItems = readGuestCart();
      set({ ...buildCartTotals(guestItems), isLoggedInCart: false });
      return;
    }

    try {
      const data = await apiRequest("/cart");
      set({
        items: data.items,
        totalItems: data.totalItems,
        feePerBook: data.feePerBook,
        estimatedTotal: data.estimatedTotal,
        isLoggedInCart: true,
      });
    } catch {
      set({ ...buildCartTotals([]), isLoggedInCart: true });
    }
  },

  syncGuestCartAfterLogin: async () => {
    const guestItems = readGuestCart();
    if (guestItems.length > 0) {
      const payload = guestItems.map((item) => ({
        bookId: item.book._id,
        format: item.format,
        quantity: item.quantity,
      }));
      const data = await apiRequest("/cart/merge", {
        method: "POST",
        body: JSON.stringify({ items: payload }),
      });
      localStorage.removeItem(GUEST_CART_KEY);
      set({
        items: data.items,
        totalItems: data.totalItems,
        feePerBook: data.feePerBook,
        estimatedTotal: data.estimatedTotal,
        isLoggedInCart: true,
      });
    } else {
      await get().loadCart(true);
    }
  },

  addItem: async (book, format, quantity = 1) => {
    const { isLoggedInCart, items } = get();
    const selectedFormat = format || book.formats[0];

    if (isLoggedInCart) {
      const data = await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ bookId: book._id, format: selectedFormat, quantity }),
      });
      set({
        items: data.items,
        totalItems: data.totalItems,
        feePerBook: data.feePerBook,
        estimatedTotal: data.estimatedTotal,
      });
      return;
    }

    // guest cart stored in localStorage
    const currentBookQty = items
      .filter((i) => i.book._id === book._id)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (currentBookQty + quantity > book.availableCopies) {
      throw new Error(`Only ${book.availableCopies} copies available for "${book.title}"`);
    }

    const updated = [...items];
    const existingIdx = updated.findIndex(
      (i) => i.book._id === book._id && i.format === selectedFormat
    );

    if (existingIdx >= 0) {
      updated[existingIdx] = {
        ...updated[existingIdx],
        quantity: updated[existingIdx].quantity + quantity,
      };
    } else {
      updated.push({
        _id: `${book._id}-${selectedFormat}`,
        book: {
          _id: book._id,
          title: book.title,
          author: book.author,
          category: book.category,
          formats: book.formats,
          availableCopies: book.availableCopies,
          coverImageId: book.coverImageId,
        },
        format: selectedFormat,
        quantity,
      });
    }

    saveGuestCart(updated);
    set(buildCartTotals(updated));
  },

  updateQuantity: async (itemId, quantity) => {
    const { isLoggedInCart, items } = get();

    if (isLoggedInCart) {
      const data = await apiRequest(`/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      set({
        items: data.items,
        totalItems: data.totalItems,
        feePerBook: data.feePerBook,
        estimatedTotal: data.estimatedTotal,
      });
      return;
    }

    const target = items.find((i) => i._id === itemId);
    if (!target) return;

    const otherQty = items
      .filter((i) => i.book._id === target.book._id && i._id !== itemId)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (otherQty + quantity > target.book.availableCopies) {
      throw new Error(`Only ${target.book.availableCopies} copies available`);
    }

    const updated = items.map((i) => (i._id === itemId ? { ...i, quantity } : i));
    saveGuestCart(updated);
    set(buildCartTotals(updated));
  },

  removeItem: async (itemId) => {
    const { isLoggedInCart, items } = get();

    if (isLoggedInCart) {
      const data = await apiRequest(`/cart/items/${itemId}`, {
        method: "DELETE",
      });
      set({
        items: data.items,
        totalItems: data.totalItems,
        feePerBook: data.feePerBook,
        estimatedTotal: data.estimatedTotal,
      });
      return;
    }

    const updated = items.filter((i) => i._id !== itemId);
    saveGuestCart(updated);
    set(buildCartTotals(updated));
  },

  clearCart: async () => {
    const { isLoggedInCart } = get();

    if (isLoggedInCart) {
      const data = await apiRequest("/cart", { method: "DELETE" });
      set({
        items: data.items,
        totalItems: data.totalItems,
        feePerBook: data.feePerBook,
        estimatedTotal: data.estimatedTotal,
      });
      return;
    }

    localStorage.removeItem(GUEST_CART_KEY);
    set(buildCartTotals([]));
  },

  resetAfterCheckout: () => {
    set({ ...buildCartTotals([]), isLoggedInCart: true });
  },
}));

export default useCartStore;
