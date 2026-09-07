/* ==========================================================================
   SIT — API CLIENT SERVICE LAYER (js/api.js)
   --------------------------------------------------------------------------
   This module provides a unified asynchronous client abstraction for SIT.
   
   FUTURE PYTHON BACKEND INTEGRATION:
   When connecting to a Python backend (FastAPI, Flask, or Django):
   1. Set MOCK_MODE = false below.
   2. Configure BASE_URL to point to your Python API (e.g. 'http://localhost:8000/api/v1').
   3. The methods below already adhere to standard RESTful JSON conventions:
      - POST   /auth/login
      - POST   /auth/signup
      - GET    /shops/{shopId}
      - PUT    /shops/{shopId}
      - GET    /shops/{shopId}/products
      - POST   /shops/{shopId}/products
      - PUT    /shops/{shopId}/products/{id}
      - DELETE /shops/{shopId}/products/{id}
      - GET    /shops/{shopId}/orders
      - GET    /shops/{shopId}/orders/{id}
      - POST   /shops/{shopId}/orders
      - PATCH  /shops/{shopId}/orders/{id}/status
      - GET    /shops/{shopId}/customers
      - POST   /shops/{shopId}/customers
   ========================================================================== */

const SIT_API = (function () {
  "use strict";

  // Configuration
  const CONFIG = {
    MOCK_MODE: true, // Set to false when connecting to Python backend
    BASE_URL: "http://localhost:8000/api/v1",
    SIMULATE_LATENCY_MS: 40 // Subtle simulated latency for realistic UI state handling
  };

  /**
   * Helper to simulate async response when in mock mode
   */
  function mockResponse(data, delayMs = CONFIG.SIMULATE_LATENCY_MS) {
    return new Promise((resolve) => {
      setTimeout(() => resolve({ success: true, data }), delayMs);
    });
  }

  function mockError(message, status = 400) {
    return new Promise((_, reject) => {
      setTimeout(() => reject({ success: false, status, message }), CONFIG.SIMULATE_LATENCY_MS);
    });
  }

  /**
   * Real HTTP fetch wrapper for future Python backend
   */
  async function httpFetch(endpoint, options = {}) {
    if (CONFIG.MOCK_MODE) {
      throw new Error("httpFetch called while MOCK_MODE is enabled.");
    }

    const token = localStorage.getItem("sit_auth_token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    const response = await fetch(`${CONFIG.BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();
    if (!response.ok) {
      throw { success: false, status: response.status, message: data.message || "API request failed" };
    }
    return { success: true, data };
  }

  /* --------------------------------------------------------------------------
     1. AUTHENTICATION SERVICE (BO Login, Register, Profile)
     -------------------------------------------------------------------------- */
  const auth = {
    async login(email, password) {
      if (CONFIG.MOCK_MODE) {
        if (!email || !password) return mockError("Email and password are required.");
        const authData = { isLoggedIn: true, email: email, role: "business_owner" };
        SIT_DATA.saveOwnerAuth(authData);
        return mockResponse(authData);
      }
      return httpFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
    },

    async signup(payload) {
      if (CONFIG.MOCK_MODE) {
        const profile = SIT_DATA.getStoreProfile();
        profile.ownerName = payload.ownerName || profile.ownerName;
        profile.shopName = payload.businessName || profile.shopName;
        profile.phone = payload.phone || profile.phone;
        profile.address = payload.address || profile.address;
        profile.shopId = (payload.businessName || "myshop")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

        SIT_DATA.saveStoreProfile(profile);
        const authData = { isLoggedIn: true, email: payload.email, role: "business_owner" };
        SIT_DATA.saveOwnerAuth(authData);
        return mockResponse(authData);
      }
      return httpFetch("/auth/signup", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async logout() {
      if (CONFIG.MOCK_MODE) {
        SIT_DATA.saveOwnerAuth({ isLoggedIn: false, email: "" });
        return mockResponse({ loggedOut: true });
      }
      return httpFetch("/auth/logout", { method: "POST" });
    },

    async getCurrentUser() {
      if (CONFIG.MOCK_MODE) {
        return mockResponse(SIT_DATA.getOwnerAuth());
      }
      return httpFetch("/auth/me");
    }
  };

  /* --------------------------------------------------------------------------
     2. SHOP & PROFILE SERVICE
     -------------------------------------------------------------------------- */
  const shop = {
    async getProfile(shopId = null) {
      if (CONFIG.MOCK_MODE) {
        const profile = SIT_DATA.getStoreProfile();
        return mockResponse(profile);
      }
      return httpFetch(`/shops/${shopId || "current"}`);
    },

    async updateProfile(updates) {
      if (CONFIG.MOCK_MODE) {
        const current = SIT_DATA.getStoreProfile();
        const merged = { ...current, ...updates };
        SIT_DATA.saveStoreProfile(merged);
        return mockResponse(merged);
      }
      return httpFetch(`/shops/current`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
    },

    async setShopStatus(isOpen) {
      if (CONFIG.MOCK_MODE) {
        const current = SIT_DATA.getStoreProfile();
        current.isOpen = !!isOpen;
        SIT_DATA.saveStoreProfile(current);
        return mockResponse(current);
      }
      return httpFetch(`/shops/current/status`, {
        method: "PATCH",
        body: JSON.stringify({ isOpen })
      });
    },

    /**
     * Resolves the canonical customer storefront URL for this shop
     */
    getStorefrontUrl(shopId = null) {
      const profile = SIT_DATA.getStoreProfile();
      const id = shopId || profile.shopId || "sit-fresh-mart";
      const origin = window.location.origin;
      const path = window.location.pathname.replace("index.html", "").replace("shop.html", "");
      return `${origin}${path}shop.html?shop=${encodeURIComponent(id)}`;
    }
  };

  /* --------------------------------------------------------------------------
     3. PRODUCTS SERVICE
     -------------------------------------------------------------------------- */
  const products = {
    async list(shopId = null) {
      if (CONFIG.MOCK_MODE) {
        return mockResponse(SIT_DATA.getProducts());
      }
      return httpFetch(`/shops/${shopId || "current"}/products`);
    },

    async create(productData) {
      if (CONFIG.MOCK_MODE) {
        const list = SIT_DATA.getProducts();
        const nextId = list.reduce((max, p) => Math.max(max, p.id || 0), 0) + 1;
        const newProduct = {
          id: nextId,
          name: productData.name,
          price: Number(productData.price) || 0,
          category: productData.category || "Groceries",
          imagePreset: productData.imagePreset || "📦",
          imageUrl: productData.imageUrl || "",
          description: productData.description || "",
          inStock: productData.inStock !== false
        };
        list.push(newProduct);
        SIT_DATA.saveProducts(list);
        return mockResponse(newProduct);
      }
      return httpFetch(`/shops/current/products`, {
        method: "POST",
        body: JSON.stringify(productData)
      });
    },

    async update(id, updates) {
      if (CONFIG.MOCK_MODE) {
        const list = SIT_DATA.getProducts();
        const idx = list.findIndex((p) => p.id === Number(id));
        if (idx === -1) return mockError("Product not found", 404);
        list[idx] = { ...list[idx], ...updates };
        SIT_DATA.saveProducts(list);
        return mockResponse(list[idx]);
      }
      return httpFetch(`/shops/current/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates)
      });
    },

    async delete(id) {
      if (CONFIG.MOCK_MODE) {
        let list = SIT_DATA.getProducts();
        const filtered = list.filter((p) => p.id !== Number(id));
        SIT_DATA.saveProducts(filtered);
        return mockResponse({ deletedId: id });
      }
      return httpFetch(`/shops/current/products/${id}`, { method: "DELETE" });
    }
  };

  /* --------------------------------------------------------------------------
     4. ORDERS SERVICE
     -------------------------------------------------------------------------- */
  const orders = {
    async list(filter = "all") {
      if (CONFIG.MOCK_MODE) {
        const allOrders = SIT_DATA.getOrders();
        if (filter === "all") return mockResponse(allOrders);
        if (filter === "received" || filter === "new") {
          return mockResponse(allOrders.filter((o) => o.status === "received"));
        }
        if (filter === "accepted") {
          return mockResponse(allOrders.filter((o) => o.status === "accepted"));
        }
        if (filter === "preparing") {
          return mockResponse(allOrders.filter((o) => o.status === "preparing"));
        }
        if (filter === "ready") {
          return mockResponse(allOrders.filter((o) => o.status === "ready"));
        }
        if (filter === "pending") {
          return mockResponse(allOrders.filter((o) => ["received", "accepted", "preparing", "ready"].includes(o.status)));
        }
        if (filter === "completed") {
          return mockResponse(allOrders.filter((o) => o.status === "completed"));
        }
        if (filter === "cancelled") {
          return mockResponse(allOrders.filter((o) => o.status === "cancelled"));
        }
        return mockResponse(allOrders);
      }
      return httpFetch(`/shops/current/orders?filter=${filter}`);
    },

    async get(id) {
      if (CONFIG.MOCK_MODE) {
        const order = SIT_DATA.getOrders().find((o) => o.id === Number(id));
        if (!order) return mockError("Order not found", 404);
        return mockResponse(order);
      }
      return httpFetch(`/shops/current/orders/${id}`);
    },

    async create(orderPayload) {
      if (CONFIG.MOCK_MODE) {
        const allOrders = SIT_DATA.getOrders();
        const nextId = allOrders.reduce((max, o) => Math.max(max, Number(o.id) || 1000), 1000) + 1;
        const newOrder = {
          id: nextId,
          customerName: orderPayload.customerName,
          customerPhone: orderPayload.customerPhone,
          customerAddress: orderPayload.customerAddress,
          items: orderPayload.items || [],
          subtotal: Number(orderPayload.subtotal) || 0,
          deliveryFee: Number(orderPayload.deliveryFee) || 0,
          total: Number(orderPayload.total) || 0,
          status: orderPayload.status || "received",
          paymentStatus: orderPayload.paymentStatus || "pending",
          paymentMethod: orderPayload.paymentMethod || "Cash on Delivery",
          notes: orderPayload.notes || "",
          createdAt: new Date().toISOString(),
          completedAt: orderPayload.status === "completed" ? new Date().toISOString() : null,
          source: orderPayload.source || "manual"
        };
        allOrders.push(newOrder);
        SIT_DATA.saveOrders(allOrders);
        return mockResponse(newOrder);
      }
      return httpFetch(`/shops/current/orders`, {
        method: "POST",
        body: JSON.stringify(orderPayload)
      });
    },

    async updateStatus(id, newStatus) {
      if (CONFIG.MOCK_MODE) {
        const allOrders = SIT_DATA.getOrders();
        const order = allOrders.find((o) => o.id === Number(id));
        if (!order) return mockError("Order not found", 404);

        order.status = newStatus;
        if (newStatus === "completed") {
          order.completedAt = new Date().toISOString();
          order.paymentStatus = "paid";
        }
        SIT_DATA.saveOrders(allOrders);
        return mockResponse(order);
      }
      return httpFetch(`/shops/current/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus })
      });
    }
  };

  /* --------------------------------------------------------------------------
     5. CUSTOMERS SERVICE
     -------------------------------------------------------------------------- */
  const customers = {
    async list(searchQuery = "") {
      if (CONFIG.MOCK_MODE) {
        let list = SIT_DATA.getCustomers();
        if (searchQuery) {
          const q = searchQuery.toLowerCase().trim();
          list = list.filter((c) =>
            c.name.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            (c.address && c.address.toLowerCase().includes(q))
          );
        }
        return mockResponse(list);
      }
      return httpFetch(`/shops/current/customers?q=${encodeURIComponent(searchQuery)}`);
    },

    async create(customerPayload) {
      if (CONFIG.MOCK_MODE) {
        const list = SIT_DATA.getCustomers();
        const nextId = list.reduce((max, c) => Math.max(max, c.id || 0), 0) + 1;
        const newCust = {
          id: nextId,
          name: customerPayload.name,
          phone: customerPayload.phone,
          address: customerPayload.address,
          ordersCount: 0,
          totalSpent: 0
        };
        list.push(newCust);
        SIT_DATA.saveCustomers(list);
        return mockResponse(newCust);
      }
      return httpFetch(`/shops/current/customers`, {
        method: "POST",
        body: JSON.stringify(customerPayload)
      });
    }
  };

  return {
    CONFIG,
    auth,
    shop,
    products,
    orders,
    customers
  };
})();
