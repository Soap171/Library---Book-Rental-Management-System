export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const getCoverUrl = (coverImageId) => `${API_BASE}/books/cover/${coverImageId}`;

export const apiRequest = async (endpoint, options = {}) => {
  const isFormData = options.body instanceof FormData;

  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};
