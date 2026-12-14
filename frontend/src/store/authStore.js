import { create } from "zustand";
import { apiRequest } from "../api/client";
import useCartStore from "./cartStore";

const useAuthStore = create((set) => ({
  user: null,
  loading: true,

  checkAuth: async () => {
    try {
      const data = await apiRequest("/auth/me");
      set({ user: data.user, loading: false });
      await useCartStore.getState().loadCart(true);
    } catch {
      set({ user: null, loading: false });
      useCartStore.getState().loadCart(false);
    }
  },

  login: async (credentials) => {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    set({ user: data.user });
    await useCartStore.getState().syncGuestCartAfterLogin();
    return data.user;
  },

  register: async (formData) => {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(formData),
    });
    set({ user: data.user });
    await useCartStore.getState().syncGuestCartAfterLogin();
    return data.user;
  },

  logout: async () => {
    await apiRequest("/auth/logout", { method: "POST" });
    set({ user: null });
    useCartStore.getState().loadCart(false);
  },
}));

export default useAuthStore;
