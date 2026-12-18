
const API_URL = import.meta.env.VITE_API_URL || "/api";

const api = {
  get: async (endpoint: string) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Unable to retrieve data.");
    }

    return response.json();
  },

  post: async (endpoint: string, data: unknown) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error("Request failed.");
    }

    return response.json();
  },
};

export default api;
