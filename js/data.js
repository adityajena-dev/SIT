/* ==========================================================================
   SIT — DATA ACCESS LAYER & LOCAL STORAGE (js/data.js)
   Shared reactive state for Business Owner & Customer Storefront
   ========================================================================== */

const SIT_DATA = (function () {
  "use strict";

const STORAGE_KEYS = {
  PRODUCTS: "sit_products_v2",
  CUSTOMERS: "sit_customers_v2",
  ORDERS: "sit_orders_v2",
  STORE_PROFILE: "sit_store_profile_v2",
  CART: "sit_cart_v2",
  AUTH: "sit_owner_auth_v2",
  ACTIVE_CUST_ORDER: "sit_active_cust_order_id_v2",

  // Multi-shop frontend test storage
  SHOPS: "sit_shops_v2",
  ACTIVE_SHOP: "sit_active_shop_v2"
};
  const DEFAULT_STORE_PROFILE = {
    shopId: "sit-fresh-mart",
    shopName: "SIT Fresh Mart",
    ownerName: "Aditya Jena",
    phone: "+91 98765 43210",
    address: "Shop #4, Gandhi Market, Main Road",
    upiId: "sitmart@upi",
    currency: "₹",
    isOpen: true,
    marketArea: "Gandhi Market",
    tagline: "Quality Daily Groceries & Essentials"
  };

  function slugifyShopId(name) {
  return String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function getShops() {
  return loadJson(STORAGE_KEYS.SHOPS, []);
}

function saveShops(shops) {
  saveJson(STORAGE_KEYS.SHOPS, shops);
}

function getActiveShopId() {
  return localStorage.getItem(STORAGE_KEYS.ACTIVE_SHOP) || "sit-fresh-mart";
}

function setActiveShopId(shopId) {
  if (!shopId) return;
  localStorage.setItem(STORAGE_KEYS.ACTIVE_SHOP, String(shopId));
  dispatchSyncEvent("active_shop");
}

function getActiveShop() {
  const shops = getShops();
  const shopId = getActiveShopId();

  return shops.find((shop) => shop.shopId === shopId) || null;
}

function createShopAccount({
  ownerName,
  shopName,
  phone,
  email,
  password,
  address
}) {
  const shops = getShops();

  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedPhone = String(phone || "").replace(/\s+/g, "");

  const existingAccount = shops.find(
    (shop) =>
      shop.email === normalizedEmail ||
      shop.phone === normalizedPhone
  );

  if (existingAccount) {
    return {
      success: false,
      message: "An account with this email or phone already exists."
    };
  }

  let baseShopId = slugifyShopId(shopName) || "my-shop";
  let shopId = baseShopId;
  let counter = 2;

  while (shops.some((shop) => shop.shopId === shopId)) {
    shopId = `${baseShopId}-${counter}`;
    counter++;
  }

  const newShop = {
    shopId,
    shopName: String(shopName || "").trim(),
    ownerName: String(ownerName || "").trim(),
    phone: normalizedPhone,
    email: normalizedEmail,
    password: String(password || ""),
    address: String(address || "").trim(),
    upiId: "",
    currency: "₹",
    isOpen: true,
    marketArea: "",
    tagline: "",

    products: [],
    customers: [],
    orders: []
  };

  shops.push(newShop);
  saveShops(shops);
  setActiveShopId(shopId);

  return {
    success: true,
    shop: newShop
  };
}

function authenticateOwner(identifier, password) {
  const shops = getShops();

  const loginValue = String(identifier || "").trim().toLowerCase();
  const normalizedPhone = String(identifier || "").replace(/\s+/g, "");

  const shop = shops.find(
    (item) =>
      (item.email === loginValue || item.phone === normalizedPhone) &&
      item.password === String(password || "")
  );

  if (!shop) {
    return {
      success: false,
      message: "Invalid email/phone or password."
    };
  }

  setActiveShopId(shop.shopId);

  return {
    success: true,
    shop
  };
}

  function getInitialDemoProducts() {
    return [
      {
        id: 1,
        name: "Basmati Rice (1 kg)",
        price: 120.00,
        category: "Groceries",
        imagePreset: "🌾",
        imageUrl: "",
        description: "Premium aged long-grain fragrant basmati rice.",
        inStock: true
      },
      {
        id: 2,
        name: "Whole Wheat Atta (5 kg)",
        price: 210.00,
        category: "Groceries",
        imagePreset: "🌾",
        imageUrl: "",
        description: "100% whole grain stone-ground wheat flour.",
        inStock: true
      },
      {
        id: 3,
        name: "Refined Sunflower Oil (1 L)",
        price: 145.00,
        category: "Dairy & Oils",
        imagePreset: "🌻",
        imageUrl: "",
        description: "Light and healthy cooking oil rich in Vitamin E.",
        inStock: true
      },
      {
        id: 4,
        name: "Pure Cow Ghee (500 ml)",
        price: 320.00,
        category: "Dairy & Oils",
        imagePreset: "🥛",
        imageUrl: "",
        description: "Traditional aromatic clarified butter.",
        inStock: true
      },
      {
        id: 5,
        name: "Organic Sulphur-Free Sugar (1 kg)",
        price: 48.00,
        category: "Groceries",
        imagePreset: "🧂",
        imageUrl: "",
        description: "Clean refined white crystals for tea and sweets.",
        inStock: true
      },
      {
        id: 6,
        name: "Premium Assam Tea (250 g)",
        price: 110.00,
        category: "Snacks & Beverages",
        imagePreset: "☕",
        imageUrl: "",
        description: "Strong CTC leaf tea with deep aroma.",
        inStock: true
      },
      {
        id: 7,
        name: "Herbal Bath Soap (Pack of 3)",
        price: 95.00,
        category: "Personal Care",
        imagePreset: "🧼",
        imageUrl: "",
        description: "Neem and Tulsi antibacterial skin protection.",
        inStock: true
      },
      {
        id: 8,
        name: "Crispy Butter Cookies (200 g)",
        price: 40.00,
        category: "Snacks & Beverages",
        imagePreset: "🍪",
        imageUrl: "",
        description: "Baked golden-brown tea time snack.",
        inStock: true
      }
    ];
  }

  function getInitialDemoCustomers() {
    return [
      {
        id: 1,
        name: "Rahul Sharma",
        phone: "9876543210",
        address: "Flat 302, Green Valley Apartments, Main Road",
        ordersCount: 3,
        totalSpent: 1397.00
      },
      {
        id: 2,
        name: "Priya Patel",
        phone: "9823456781",
        address: "House #12, Lake View Colony, Near Gandhi Park",
        ordersCount: 1,
        totalSpent: 355.00
      },
      {
        id: 3,
        name: "Amit Verma",
        phone: "9712345678",
        address: "Shop #8, Station Commercial Complex",
        ordersCount: 1,
        totalSpent: 340.00
      }
    ];
  }

  function getInitialDemoOrders() {
    const now = new Date();
    const todayIso = now.toISOString();
    const twentyMinsAgoIso = new Date(now.getTime() - 20 * 60 * 1000).toISOString();
    const oneHourAgoIso = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const twoHoursAgoIso = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
    const threeHoursAgoIso = new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString();
    const yesterdayIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

    return [
      {
        id: 1001,
        customerName: "Rahul Sharma",
        customerPhone: "9876543210",
        customerAddress: "Flat 302, Green Valley Apartments, Main Road",
        items: [
          { productId: 1, name: "Basmati Rice (1 kg)", price: 120.00, quantity: 2, total: 240.00 },
          { productId: 3, name: "Refined Sunflower Oil (1 L)", price: 145.00, quantity: 1, total: 145.00 },
          { productId: 5, name: "Organic Sulphur-Free Sugar (1 kg)", price: 48.00, quantity: 2, total: 96.00 }
        ],
        subtotal: 481.00,
        deliveryFee: 0.00,
        total: 481.00,
        status: "received", // New order placed by customer
        paymentStatus: "pending",
        paymentMethod: "Pay on Delivery / UPI",
        notes: "Please call before ringing bell",
        createdAt: twentyMinsAgoIso,
        completedAt: null,
        source: "online"
      },
      {
        id: 1002,
        customerName: "Priya Patel",
        customerPhone: "9823456781",
        customerAddress: "House #12, Lake View Colony, Near Gandhi Park",
        items: [
          { productId: 2, name: "Whole Wheat Atta (5 kg)", price: 210.00, quantity: 1, total: 210.00 },
          { productId: 3, name: "Refined Sunflower Oil (1 L)", price: 145.00, quantity: 1, total: 145.00 }
        ],
        subtotal: 355.00,
        deliveryFee: 0.00,
        total: 355.00,
        status: "accepted",
        paymentStatus: "pending",
        paymentMethod: "Cash on Delivery",
        notes: "Deliver by 3 PM",
        createdAt: oneHourAgoIso,
        completedAt: null,
        source: "manual"
      },
      {
        id: 1003,
        customerName: "Amit Verma",
        customerPhone: "9712345678",
        customerAddress: "Shop #8, Station Commercial Complex",
        items: [
          { productId: 6, name: "Premium Assam Tea (250 g)", price: 110.00, quantity: 2, total: 220.00 },
          { productId: 8, name: "Crispy Butter Cookies (200 g)", price: 40.00, quantity: 3, total: 120.00 }
        ],
        subtotal: 340.00,
        deliveryFee: 0.00,
        total: 340.00,
        status: "preparing",
        paymentStatus: "pending",
        paymentMethod: "UPI Scan",
        notes: "",
        createdAt: twoHoursAgoIso,
        completedAt: null,
        source: "online"
      },
      {
        id: 1004,
        customerName: "Rahul Sharma",
        customerPhone: "9876543210",
        customerAddress: "Flat 302, Green Valley Apartments, Main Road",
        items: [
          { productId: 4, name: "Pure Cow Ghee (500 ml)", price: 320.00, quantity: 1, total: 320.00 },
          { productId: 5, name: "Organic Sulphur-Free Sugar (1 kg)", price: 48.00, quantity: 2, total: 96.00 }
        ],
        subtotal: 416.00,
        deliveryFee: 0.00,
        total: 416.00,
        status: "ready",
        paymentStatus: "paid",
        paymentMethod: "UPI Paid",
        notes: "Packed and ready for pickup",
        createdAt: threeHoursAgoIso,
        completedAt: null,
        source: "manual"
      },
      {
        id: 1005,
        customerName: "Rahul Sharma",
        customerPhone: "9876543210",
        customerAddress: "Flat 302, Green Valley Apartments, Main Road",
        items: [
          { productId: 7, name: "Herbal Bath Soap (Pack of 3)", price: 95.00, quantity: 2, total: 190.00 },
          { productId: 4, name: "Pure Cow Ghee (500 ml)", price: 320.00, quantity: 1, total: 320.00 }
        ],
        subtotal: 510.00,
        deliveryFee: 0.00,
        total: 510.00,
        status: "completed",
        paymentStatus: "paid",
        paymentMethod: "UPI Scan",
        notes: "",
        createdAt: yesterdayIso,
        completedAt: todayIso,
        source: "manual"
      }
    ];
  }

  function loadJson(key, fallback) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.error(`Error loading key ${key}:`, e);
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      dispatchSyncEvent(key);
    } catch (e) {
      console.error(`Error saving key ${key}:`, e);
    }
  }

  function dispatchSyncEvent(key) {
    window.dispatchEvent(new CustomEvent("sit:data-sync", { detail: { key } }));
  }

  function initializeIfEmpty() {
  // Keep the existing demo data available for the first migration.
  if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
    saveJson(STORAGE_KEYS.PRODUCTS, getInitialDemoProducts());
  }

  if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
    saveJson(STORAGE_KEYS.CUSTOMERS, getInitialDemoCustomers());
  }

  if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) {
    saveJson(STORAGE_KEYS.ORDERS, getInitialDemoOrders());
  }

  const currentProfile = loadJson(STORAGE_KEYS.STORE_PROFILE, null);

  if (!currentProfile) {
    saveJson(STORAGE_KEYS.STORE_PROFILE, DEFAULT_STORE_PROFILE);
  } else if (
    !currentProfile.shopId ||
    currentProfile.isOpen === undefined
  ) {
    saveJson(STORAGE_KEYS.STORE_PROFILE, {
      ...DEFAULT_STORE_PROFILE,
      ...currentProfile
    });
  }

  // Create the demo shop once.
  if (!localStorage.getItem(STORAGE_KEYS.SHOPS)) {
    const profile = loadJson(
      STORAGE_KEYS.STORE_PROFILE,
      DEFAULT_STORE_PROFILE
    );

    const demoShop = {
      ...profile,
      email: "aditya@sitmart.com",
      password: "demo123",
      products: loadJson(STORAGE_KEYS.PRODUCTS, []),
      customers: loadJson(STORAGE_KEYS.CUSTOMERS, []),
      orders: loadJson(STORAGE_KEYS.ORDERS, [])
    };

    saveJson(STORAGE_KEYS.SHOPS, [demoShop]);
  }

  // Always have a valid active shop.
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVE_SHOP)) {
    setActiveShopId("sit-fresh-mart");
  }
}

  function getShopById(shopId) {
    const profile = loadJson(STORAGE_KEYS.STORE_PROFILE, DEFAULT_STORE_PROFILE);
    if (!shopId) return profile;
    const cleanId = String(shopId).toLowerCase().trim();
    if (cleanId === (profile.shopId || "sit-fresh-mart").toLowerCase()) {
      return profile;
    }
    return null; // Signals shop not found
  }

  function setShopOpenStatus(isOpen) {
    const profile = loadJson(STORAGE_KEYS.STORE_PROFILE, DEFAULT_STORE_PROFILE);
    profile.isOpen = !!isOpen;
    saveJson(STORAGE_KEYS.STORE_PROFILE, profile);
    dispatchSyncEvent("store_profile");
    return profile;
  }

  function resetAllDemoData() {
    saveJson(STORAGE_KEYS.PRODUCTS, getInitialDemoProducts());
    saveJson(STORAGE_KEYS.CUSTOMERS, getInitialDemoCustomers());
    saveJson(STORAGE_KEYS.ORDERS, getInitialDemoOrders());
    saveJson(STORAGE_KEYS.STORE_PROFILE, DEFAULT_STORE_PROFILE);
    saveJson(STORAGE_KEYS.CART, []);
    dispatchSyncEvent("all");
  }

  // Formatting helpers
  const formatCurrency = (val) => "₹" + (Number(val) || 0).toFixed(2);

  function formatDate(isoStr) {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function formatTime(isoStr) {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatRelativeTime(isoStr) {
    if (!isoStr) return "";
    const diffMs = Date.now() - new Date(isoStr).getTime();
    const diffMins = Math.floor(diffMs / (60 * 1000));
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  return {
    STORAGE_KEYS,
    initializeIfEmpty,
    resetAllDemoData,
    getProducts: () => getActiveShop()?.products || [],
saveProducts: (products) => {
  const shops = getShops();
  const activeShopId = getActiveShopId();
  const shop = shops.find((item) => item.shopId === activeShopId);

  if (!shop) return;

  shop.products = products;
  saveShops(shops);
  dispatchSyncEvent("products");
},

getCustomers: () => getActiveShop()?.customers || [],
saveCustomers: (customers) => {
  const shops = getShops();
  const activeShopId = getActiveShopId();
  const shop = shops.find((item) => item.shopId === activeShopId);

  if (!shop) return;

  shop.customers = customers;
  saveShops(shops);
  dispatchSyncEvent("customers");
},

getOrders: () => getActiveShop()?.orders || [],
saveOrders: (orders) => {
  const shops = getShops();
  const activeShopId = getActiveShopId();
  const shop = shops.find((item) => item.shopId === activeShopId);

  if (!shop) return;

  shop.orders = orders;
  saveShops(shops);
  dispatchSyncEvent("orders");
},

getStoreProfile: () => {
  const shop = getActiveShop();
  return shop ? { ...shop } : DEFAULT_STORE_PROFILE;
},

saveStoreProfile: (profile) => {
  const shops = getShops();
  const activeShopId = getActiveShopId();
  const shop = shops.find((item) => item.shopId === activeShopId);

  if (!shop) return;

  Object.assign(shop, profile);
  saveShops(shops);
  dispatchSyncEvent("store_profile");
},

getShopById: (shopId) => {
  const shops = getShops();

  if (!shopId) {
    return getActiveShop();
  }

  const cleanId = String(shopId).toLowerCase().trim();

  return (
    shops.find(
      (shop) =>
        String(shop.shopId).toLowerCase() === cleanId
    ) || null
  );
},

/* ---------------------------------
   SHOP-SPECIFIC CUSTOMER DATA
---------------------------------- */

getProductsByShopId: (shopId) => {
  const shop = getShops().find(
    (item) =>
      String(item.shopId).toLowerCase() ===
      String(shopId || "").toLowerCase().trim()
  );

  return shop?.products || [];
},

getCustomersByShopId: (shopId) => {
  const shop = getShops().find(
    (item) =>
      String(item.shopId).toLowerCase() ===
      String(shopId || "").toLowerCase().trim()
  );

  return shop?.customers || [];
},

getOrdersByShopId: (shopId) => {
  const shop = getShops().find(
    (item) =>
      String(item.shopId).toLowerCase() ===
      String(shopId || "").toLowerCase().trim()
  );

  return shop?.orders || [];
},

saveOrdersByShopId: (shopId, orders) => {
  const shops = getShops();

  const shop = shops.find(
    (item) =>
      String(item.shopId).toLowerCase() ===
      String(shopId || "").toLowerCase().trim()
  );

  if (!shop) return;

  shop.orders = orders;
  saveShops(shops);
  dispatchSyncEvent("orders");
},

saveCustomersByShopId: (shopId, customers) => {
  const shops = getShops();

  const shop = shops.find(
    (item) =>
      String(item.shopId).toLowerCase() ===
      String(shopId || "").toLowerCase().trim()
  );

  if (!shop) return;

  shop.customers = customers;
  saveShops(shops);
  dispatchSyncEvent("customers");
},

getCartByShopId: (shopId) => {
  const key = `sit_cart_${String(shopId || "default")}`;
  return loadJson(key, []);
},

saveCartByShopId: (shopId, cart) => {
  const key = `sit_cart_${String(shopId || "default")}`;
  saveJson(key, cart);
},

setShopOpenStatus,
getActiveShopId,
setActiveShopId,
getShops,
createShopAccount,
authenticateOwner,
    getOwnerAuth: () => loadJson(
  STORAGE_KEYS.AUTH,
  { isLoggedIn: false, email: "" }
),
    saveOwnerAuth: (a) => saveJson(STORAGE_KEYS.AUTH, a),
    loadJson,
    saveJson,
    formatCurrency,
    formatDate,
    formatTime,
    formatRelativeTime,
    escapeHtml
  };
})();
