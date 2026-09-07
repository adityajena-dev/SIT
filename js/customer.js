/* ==========================================================================
   SIT — CUSTOMER STOREFRONT LOGIC (js/customer.js)
   Mobile-first catalog, cart, one-click checkout, 5-stage order tracker
   ========================================================================== */

const SIT_CUSTOMER = (function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

    function hasShopSelected() {
    const params = new URLSearchParams(window.location.search);
    return !!params.get("shop");
  }

  function showDashboard() {
    const dashboard = $("cust-dashboard-view");
    const main = $("cust-main-content");
    const header = document.querySelector(".cust-header");
    const footer = document.querySelector(".cust-footer");

    if (dashboard) dashboard.hidden = false;
    if (main) main.hidden = true;
    if (header) header.hidden = true;
    if (footer) footer.hidden = false;

    renderCustomerDashboard();
  }

  function showStore() {
    const dashboard = $("cust-dashboard-view");
    const main = $("cust-main-content");
    const header = document.querySelector(".cust-header");

    if (dashboard) dashboard.hidden = true;
    if (main) main.hidden = false;
    if (header) header.hidden = false;

    renderCatalog();
    renderCart();
  }

  function renderCustomerDashboard() {
    const list = $("cust-store-list");
    if (!list) return;

    const profile = SIT_DATA.getStoreProfile();

    list.innerHTML = `
      <article class="cust-store-card">

        <div class="cust-store-info">
          <h3 class="cust-store-name">
            ${SIT_DATA.escapeHtml(profile.shopName)}
          </h3>

          <p class="cust-store-address">
            ${SIT_DATA.escapeHtml(profile.address)}
          </p>

          <span class="cust-store-status ${profile.isOpen === false ? "closed" : ""}">
            ${profile.isOpen === false ? "Closed" : "Open"}
          </span>
        </div>

        <div class="cust-store-action">
          <a
            href="shop.html?shop=${encodeURIComponent(profile.shopId)}"
            class="btn btn-primary btn-sm"
          >
            View Store
          </a>
        </div>

      </article>
    `;
  }

  function switchView(viewId) {
    document.querySelectorAll(".cust-view").forEach((v) => {
      v.hidden = v.id !== viewId;
      v.classList.toggle("active", v.id === viewId);
    });

    document.querySelectorAll(".cust-nav-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.custView === viewId);
    });

    if (viewId === "cust-view-shop") renderCatalog();
    if (viewId === "cust-view-cart") renderCart();
    if (viewId === "cust-view-track") renderTracking();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

function resolveShop() {
  const params = new URLSearchParams(window.location.search);

  let shopId = params.get("shop");

  if (!shopId && window.location.hash.startsWith("#shop/")) {
    shopId = window.location.hash.replace("#shop/", "").trim();
  }

  const currentProfile = SIT_DATA.getStoreProfile();

  // No shop ID = open current/default store.
  if (!shopId) {
    if ($("cust-shop-not-found")) {
      $("cust-shop-not-found").hidden = true;
    }

    if ($("cust-main-content")) {
      $("cust-main-content").hidden = false;
    }

    return currentProfile;
  }

  const matched = SIT_DATA.getShopById(shopId);

  // Invalid shop ID = show error.
  if (!matched) {
    if ($("cust-shop-not-found")) {
      $("cust-shop-not-found").hidden = false;
    }

    if ($("cust-not-found-msg")) {
      $("cust-not-found-msg").textContent =
        `Could not find any storefront registered with ID "${shopId}".`;
    }

    if ($("cust-main-content")) {
      $("cust-main-content").hidden = true;
    }

    return null;
  }

  if ($("cust-shop-not-found")) {
    $("cust-shop-not-found").hidden = true;
  }

  if ($("cust-main-content")) {
    $("cust-main-content").hidden = false;
  }

  return matched;
}

  function renderHeader() {

  const profile = resolveShop();

  if (!profile) return;

  if ($("cust-shop-name")) {
    $("cust-shop-name").textContent = profile.shopName;
  }

  if ($("cust-shop-address")) {
    $("cust-shop-address").textContent = profile.address;
  }

}
  /* -----------------------------
     PRODUCT CATALOG
  ----------------------------- */
function renderCatalog() {

  const profile = resolveShop();

  if (!profile) return;

  renderHeader();

  const products =
    SIT_DATA.getProductsByShopId(profile.shopId);

  const cart =
    SIT_DATA.getCartByShopId(profile.shopId);

  const grid = $("cust-products-grid");

  if (!grid) return;

  grid.innerHTML = "";


  if (products.length === 0) {

    grid.innerHTML = `
      <div class="card cust-empty-products">
        <h3>No products available</h3>
        <p>This store has not added any products yet.</p>
      </div>
    `;

    updateOrderConfirmBox();

    return;
  }


  products.forEach((prod) => {

    const card = document.createElement("article");

    card.className = "cust-product-card";


    const cartItem = cart.find(
      (item) => item.productId === prod.id
    );

    const cartQty = cartItem
      ? cartItem.quantity
      : 0;


    /* Product image only if owner added one.
       No emoji fallback. */

    /* Product image or Lucide package fallback */

const imageHtml = prod.imageUrl
  ? `
      <div class="cust-product-image">
        <img
          src="${SIT_DATA.escapeHtml(prod.imageUrl)}"
          alt="${SIT_DATA.escapeHtml(prod.name)}"
        >
      </div>
    `
  : `
      <div class="cust-product-image cust-product-icon-fallback">
        <i data-lucide="package"></i>
      </div>
    `;


    let actionHtml = "";


    if (!prod.inStock) {

      actionHtml = `
        <span class="stock-badge-out">
          Unavailable
        </span>
      `;

    }

    else if (cartQty > 0) {

      actionHtml = `
        <div class="qty-stepper">

          <button
            type="button"
            class="stepper-btn btn-cart-dec"
            data-prod-id="${prod.id}"
          >
            −
          </button>

          <span class="stepper-val">
            ${cartQty}
          </span>

          <button
            type="button"
            class="stepper-btn btn-cart-inc"
            data-prod-id="${prod.id}"
          >
            +
          </button>

        </div>
      `;

    }

    else {

      actionHtml = `
        <button
          type="button"
          class="btn btn-primary btn-xs btn-cust-add-cart"
          data-prod-id="${prod.id}"
        >
          Add
        </button>
      `;

    }


    card.innerHTML = `

      <div class="cust-product-top">

        ${imageHtml}

        <div class="cust-product-details">

          <h3 class="cust-product-title">
            ${SIT_DATA.escapeHtml(prod.name)}
          </h3>

          ${
            prod.description
              ? `
                <p class="cust-product-desc">
                  ${SIT_DATA.escapeHtml(prod.description)}
                </p>
              `
              : ""
          }

        </div>

      </div>


      <div class="cust-product-footer">

        <span class="cust-product-price">
          ${SIT_DATA.formatCurrency(prod.price)}
        </span>

        <div>
          ${actionHtml}
        </div>

      </div>
    `;


    card
      .querySelector(".btn-cust-add-cart")
      ?.addEventListener(
        "click",
        () => addToCart(prod.id)
      );


    card
      .querySelector(".btn-cart-inc")
      ?.addEventListener(
        "click",
        () => incrementCart(prod.id)
      );


    card
      .querySelector(".btn-cart-dec")
      ?.addEventListener(
        "click",
        () => decrementCart(prod.id)
      );


    grid.appendChild(card);

  });


  updateOrderConfirmBox();

}

  /* -----------------------------
     CART
  ----------------------------- */
  function addToCart(productId) {
  const profile = resolveShop();
  if (!profile) return;

  const products =
    SIT_DATA.getProductsByShopId(profile.shopId);

  const prod = products.find((p) => p.id === productId);
  if (!prod) return;

  const cart =
    SIT_DATA.getCartByShopId(profile.shopId);

  const existing = cart.find(
    (i) => i.productId === productId
  );

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      productId: prod.id,
      name: prod.name,
      price: prod.price,
      quantity: 1,
      imagePreset: prod.imagePreset || "",
      imageUrl: prod.imageUrl || ""
    });
  }

  SIT_DATA.saveCartByShopId(profile.shopId, cart);

  SIT_APP?.showToast?.(
    `Added ${prod.name} to cart.`,
    "default"
  );

  renderCatalog();
  renderCart();
  updateOrderConfirmBox();
}

  function incrementCart(productId) {
    const profile = resolveShop();
    if (!profile) return;

    const cart = SIT_DATA.getCartByShopId(profile.shopId);
    const existing = cart.find((i) => i.productId === productId);
    if (existing) {
      existing.quantity += 1;
      SIT_DATA.saveCartByShopId(profile.shopId, cart);
      renderCatalog();
      renderCart();
      updateOrderConfirmBox();
    }
  }

  function decrementCart(productId) {
    const profile = resolveShop();
    if (!profile) return;

    let cart = SIT_DATA.getCartByShopId(profile.shopId);
    const existing = cart.find((i) => i.productId === productId);
    if (existing) {
      existing.quantity -= 1;
      if (existing.quantity <= 0) {
        cart = cart.filter((i) => i.productId !== productId);
      }
      SIT_DATA.saveCartByShopId(profile.shopId, cart);
      renderCatalog();
      renderCart();
    }
  }

  function removeCart(productId) {
    const profile = resolveShop();
    if (!profile) return;

    let cart = SIT_DATA.getCartByShopId(profile.shopId);
    cart = cart.filter((i) => i.productId !== productId);
    SIT_DATA.saveCartByShopId(profile.shopId, cart);
renderCatalog();
updateOrderConfirmBox();
  }

  function clearCart() {
    const profile = resolveShop();
    if (!profile) return;

    SIT_DATA.saveCartByShopId(profile.shopId, []);
    renderCatalog();
    renderCart();
  }

  function renderCart() {
    const profile = resolveShop();
    if (!profile) return;

    const cart = SIT_DATA.getCartByShopId(profile.shopId);
    const list = $("cust-cart-items-list");
    const summary = $("cust-cart-summary-section");
    const empty = $("cust-cart-empty-state");

    updateFloatingCart();
    if (!list) return;
    list.innerHTML = "";

    if (cart.length === 0) {
      if (summary) summary.hidden = true;
      if (empty) empty.hidden = false;
      return;
    }

    if (summary) summary.hidden = false;
    if (empty) empty.hidden = true;

    let subtotal = 0;

    cart.forEach((item) => {
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;

      const row = document.createElement("div");
      row.className = "cust-cart-item";

      const iconDisplay = item.imageUrl
        ? `<img src="${SIT_DATA.escapeHtml(item.imageUrl)}" alt="${SIT_DATA.escapeHtml(item.name)}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-xs);">`
        : `<span>${item.imagePreset || "📦"}</span>`;

      row.innerHTML = `
        <div class="cust-product-icon" style="width: 36px; height: 36px; font-size: 1.2rem;">
          ${iconDisplay}
        </div>
        <div class="cust-cart-item-details">
          <h4 class="cust-cart-item-title">${SIT_DATA.escapeHtml(item.name)}</h4>
          <span class="cust-cart-item-rate">${SIT_DATA.formatCurrency(item.price)} ea • <strong>${SIT_DATA.formatCurrency(itemTotal)}</strong></span>
        </div>
        <div class="qty-stepper">
          <button type="button" class="stepper-btn btn-row-dec" data-prod-id="${item.productId}">−</button>
          <span class="stepper-val">${item.quantity}</span>
          <button type="button" class="stepper-btn btn-row-inc" data-prod-id="${item.productId}">+</button>
        </div>
        <button type="button" class="btn-remove-row btn-row-del" data-prod-id="${item.productId}">✕</button>
      `;

      row.querySelector(".btn-row-dec").addEventListener("click", () => decrementCart(item.productId));
      row.querySelector(".btn-row-inc").addEventListener("click", () => incrementCart(item.productId));
      row.querySelector(".btn-row-del").addEventListener("click", () => removeCart(item.productId));

      list.appendChild(row);
    });

    if ($("cust-cart-subtotal")) $("cust-cart-subtotal").textContent = SIT_DATA.formatCurrency(subtotal);
    if ($("cust-cart-grand-total")) $("cust-cart-grand-total").textContent = SIT_DATA.formatCurrency(subtotal);
  }

  function updateOrderConfirmBox() {
  const profile = resolveShop();
  if (!profile) return;

  const cart = SIT_DATA.getCartByShopId(profile.shopId);
  const confirmBox = $("cust-order-confirm-box");

  if (!confirmBox) return;

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (totalItems === 0) {
    confirmBox.hidden = true;
    return;
  }

  confirmBox.hidden = false;

  const countEl = $("cust-order-selected-count");
  const totalEl = $("cust-order-selected-total");

  if (countEl) {
    countEl.textContent =
      `${totalItems} item${totalItems !== 1 ? "s" : ""}`;
  }

  if (totalEl) {
    totalEl.textContent =
      SIT_DATA.formatCurrency(total);
  }
}

function proceedToCheckout() {
  const profile = resolveShop();
  if (!profile) return;

  const cart = SIT_DATA.getCartByShopId(profile.shopId);

  if (cart.length === 0) {
    SIT_APP?.showToast?.("Cart is empty.", "error");
    return;
  }

    const lastCust = SIT_DATA.loadJson("sit_last_cust_details", null);
    if (lastCust) {
      if ($("cust-checkout-name")) $("cust-checkout-name").value = lastCust.name || "";
      if ($("cust-checkout-phone")) $("cust-checkout-phone").value = lastCust.phone || "";
      if ($("cust-checkout-address")) $("cust-checkout-address").value = lastCust.address || "";
    }

    const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

    if ($("checkout-recap-count")) $("checkout-recap-count").textContent = `${totalItems} items`;
    if ($("checkout-recap-total")) $("checkout-recap-total").textContent = SIT_DATA.formatCurrency(subtotal);

    switchView("cust-view-checkout");
  }

  function handleCheckoutSubmit(e) {
  e.preventDefault();

  const profile = resolveShop();
  if (!profile) return;

  const cart = SIT_DATA.getCartByShopId(profile.shopId);

  if (cart.length === 0) return;

  const name = $("cust-checkout-name").value.trim();
  const phone = $("cust-checkout-phone").value.trim();
  const address = $("cust-checkout-address").value.trim();
  const notes = $("cust-checkout-notes")?.value.trim() || "";

  if (!name || !phone || !address) {
    SIT_APP?.showToast?.(
      "Please complete all delivery fields.",
      "error"
    );
    return;
  }

  SIT_DATA.saveJson(
    "sit_last_cust_details",
    { name, phone, address }
  );

  const orders =
    SIT_DATA.getOrdersByShopId(profile.shopId);

  const customers =
    SIT_DATA.getCustomersByShopId(profile.shopId);

  const orderItems = cart.map((i) => ({
    productId: i.productId,
    name: i.name,
    price: i.price,
    quantity: i.quantity,
    total: i.price * i.quantity
  }));

  const subtotal = orderItems.reduce(
    (sum, i) => sum + i.total,
    0
  );

  const nextOrderId =
    orders.reduce(
      (max, o) => Math.max(max, Number(o.id) || 1000),
      1000
    ) + 1;

  const newOrder = {
    id: nextOrderId,
    shopId: profile.shopId,
    shopName: profile.shopName,
    customerName: name,
    customerPhone: phone,
    customerAddress: address,
    items: orderItems,
    subtotal: subtotal,
    deliveryFee: 0,
    total: subtotal,
    status: "received",
    paymentStatus: "pending",
    paymentMethod: "Pay on Delivery / UPI",
    notes: notes,
    createdAt: new Date().toISOString(),
    completedAt: null,
    source: "online"
  };

  orders.push(newOrder);

  SIT_DATA.saveOrdersByShopId(
    profile.shopId,
    orders
  );

  let cust = customers.find(
    (c) => c.phone === phone
  );

  if (!cust) {
    const nextCustId =
      customers.reduce(
        (max, c) => Math.max(max, c.id || 0),
        0
      ) + 1;

    customers.push({
      id: nextCustId,
      name,
      phone,
      address,
      ordersCount: 1,
      totalSpent: subtotal
    });
  } else {
    cust.ordersCount =
      (cust.ordersCount || 0) + 1;

    cust.totalSpent =
      (cust.totalSpent || 0) + subtotal;

    cust.address = address;
  }

  SIT_DATA.saveCustomersByShopId(
    profile.shopId,
    customers
  );

  localStorage.setItem(
    SIT_DATA.STORAGE_KEYS.ACTIVE_CUST_ORDER,
    String(newOrder.id)
  );

  SIT_DATA.saveCartByShopId(
    profile.shopId,
    []
  );

  SIT_APP?.showToast?.(
  "Order placed successfully!",
  "success"
);

  const totalItems = orderItems.reduce(
    (s, i) => s + i.quantity,
    0
  );

  const confModal =
    $("cust-order-confirmed-modal");

  if (confModal) {
    if ($("confirmed-shop-name")) {
      $("confirmed-shop-name").textContent =
        profile.shopName;
    }

    if ($("confirmed-order-id")) {
      $("confirmed-order-id").textContent =
        `#${newOrder.id}`;
    }

    if ($("confirmed-order-items")) {
      $("confirmed-order-items").textContent =
        `${totalItems} item${totalItems > 1 ? "s" : ""}`;
    }

    if ($("confirmed-order-total")) {
      $("confirmed-order-total").textContent =
        SIT_DATA.formatCurrency(subtotal);
    }

    confModal.hidden = false;
  } else {
    switchView("cust-view-track");
  }
}
  /* -----------------------------
     5-STAGE LIVE ORDER TRACKING
  ----------------------------- */
function renderTracking() {
  const profile = resolveShop();

  if (!profile) return;

  const orders =
    SIT_DATA.getOrdersByShopId(profile.shopId);

  const container = $("cust-track-order-details");
  const myOrdersList = $("cust-my-orders-list");

  if (!container) return;

    const activeIdRaw = localStorage.getItem(SIT_DATA.STORAGE_KEYS.ACTIVE_CUST_ORDER);
    const lastCust = SIT_DATA.loadJson("sit_last_cust_details", null);

    let activeOrder = null;
    if (activeIdRaw) activeOrder = orders.find((o) => o.id === Number(activeIdRaw));

    let myOrders = [];
    if (lastCust && lastCust.phone) {
      myOrders = orders.filter((o) => o.customerPhone === lastCust.phone || o.customerName === lastCust.name);
    } else if (activeOrder) {
      myOrders = [activeOrder];
    }

    if (!activeOrder && myOrders.length > 0) activeOrder = myOrders[myOrders.length - 1];

    if (!activeOrder) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📦</div>
          <h3>No active orders to track</h3>
          <p>Browse our catalog to place an order!</p>
          <button class="btn btn-primary btn-sm mt-2" id="btn-track-start-shopping">Browse Catalog</button>
        </div>
      `;
      $("btn-track-start-shopping")?.addEventListener("click", () => switchView("cust-view-shop"));
      if (myOrdersList) myOrdersList.innerHTML = "";
      return;
    }

    const stages = [
      { key: "received", label: "Order Placed", desc: "Sent to shop owner for review" },
      { key: "accepted", label: "Accepted by Shop", desc: "Shop owner confirmed your items" },
      { key: "preparing", label: "Preparing Order", desc: "Your items are being packed" },
      { key: "ready", label: "Ready for Delivery / Pickup", desc: "Items packed and ready" },
      { key: "completed", label: "Delivered / Completed", desc: "Delivered successfully" }
    ];

    const currentStageIndex = stages.findIndex((s) => s.key === activeOrder.status);
    const isCancelled = activeOrder.status === "cancelled";

    let stepperHtml = "";
    if (isCancelled) {
      stepperHtml = `
        <div class="card" style="background: var(--rose-light); border-color: var(--rose-border); text-align: center; padding: 1rem; margin: 1rem 0;">
          <h4 style="color: var(--rose-text); font-weight: 800;">Order Cancelled</h4>
          <p style="color: var(--rose-text); font-size: 0.8rem; margin-top: 2px;">This order was cancelled by the store.</p>
        </div>
      `;
    } else {
      stepperHtml = `
        <div class="tracker-stepper">
          ${stages.map((stage, idx) => {
            let stepClass = "";
            let circleContent = idx + 1;
            if (idx < currentStageIndex || activeOrder.status === "completed") {
              stepClass = "step-completed";
              circleContent = "✓";
            } else if (idx === currentStageIndex) {
              stepClass = "step-active";
              circleContent = "●";
            }

            return `
              <div class="tracker-step ${stepClass}">
                <div class="step-circle">${circleContent}</div>
                <div class="step-details">
                  <h4>${stage.label}</h4>
                  <p>${stage.desc}</p>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="tracker-header">
        <span class="tracker-badge-success">LIVE STATUS</span>
        <h2 class="tracker-id-callout">Order #${activeOrder.id}</h2>
        <p class="text-muted" style="font-size: 0.8rem;">Placed on ${SIT_DATA.formatDate(activeOrder.createdAt)} at ${SIT_DATA.formatTime(activeOrder.createdAt)}</p>
      </div>

      ${stepperHtml}

      <div class="card" style="background: var(--bg-subtle); padding: 1rem; margin-top: 0.75rem;">
        <h4 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 0.4rem;">Order Recap</h4>
        <div style="font-size: 0.82rem;">
          ${(activeOrder.items || []).map((i) => `
            <div style="display: flex; justify-content: space-between; padding: 2px 0;">
              <span>${SIT_DATA.escapeHtml(i.name)} × ${i.quantity}</span>
              <strong>${SIT_DATA.formatCurrency(i.total)}</strong>
            </div>
          `).join("")}
          <hr style="border: none; border-top: 1px dashed var(--border-subtle); margin: 0.4rem 0;">
          <div style="display: flex; justify-content: space-between; font-weight: 800;">
            <span>Total Payable:</span>
            <span style="color: var(--primary);">${SIT_DATA.formatCurrency(activeOrder.total)}</span>
          </div>
        </div>

        <button type="button" class="btn btn-outline btn-xs mt-3 btn-cust-view-bill" data-order-id="${activeOrder.id}">
          🧾 View Bill & Pay QR
        </button>
      </div>
    `;

    container.querySelector(".btn-cust-view-bill")?.addEventListener("click", () => {
      SIT_BILL.open(activeOrder.id);
    });

    // Past Orders
    if (myOrdersList) {
      myOrdersList.innerHTML = "";
      if (myOrders.length > 1) {
        [...myOrders].reverse().forEach((ord) => {
          if (ord.id === activeOrder.id) return;
          const oEl = document.createElement("div");
          oEl.className = "card";
          oEl.style.padding = "0.75rem";
          oEl.style.display = "flex";
          oEl.style.justifyContent = "space-between";
          oEl.style.alignItems = "center";
          oEl.innerHTML = `
            <div>
              <strong>#${ord.id}</strong> — ${SIT_DATA.formatCurrency(ord.total)}
              <small class="text-muted" style="display: block;">${SIT_DATA.formatDate(ord.createdAt)}</small>
            </div>
            <div style="display: flex; gap: 6px; align-items: center;">
              <span class="status-pill status-${ord.status}">${ord.status}</span>
              <button class="btn btn-ghost btn-xs btn-track-past" data-order-id="${ord.id}">Track</button>
            </div>
          `;
          oEl.querySelector(".btn-track-past").addEventListener("click", () => {
            localStorage.setItem(SIT_DATA.STORAGE_KEYS.ACTIVE_CUST_ORDER, String(ord.id));
            renderTracking();
          });
          myOrdersList.appendChild(oEl);
        });
      }
    }
  }

  function bindEvents() {
    document.querySelectorAll(".cust-nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => switchView(tab.dataset.custView));
    });

    document.querySelectorAll(".cat-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll(".cat-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        currentCategory = chip.dataset.custCat;
        renderCatalog();
      });
    });

$("btn-confirm-order")?.addEventListener(
  "click",
  proceedToCheckout
);

$("btn-cust-back-to-products")?.addEventListener(
  "click",
  () => switchView("cust-view-shop")
);

$("cust-checkout-form")?.addEventListener(
  "submit",
  handleCheckoutSubmit
);

$("btn-back-to-stores")?.addEventListener(
  "click",
  () => {
    window.location.href = "shop.html";
  }
);

    $("btn-confirmed-view-bill")?.addEventListener("click", () => {
      const modal = $("cust-order-confirmed-modal");
      if (modal) modal.hidden = true;

      const activeId = localStorage.getItem(
        SIT_DATA.STORAGE_KEYS.ACTIVE_CUST_ORDER
      );

      if (activeId) SIT_BILL.open(Number(activeId));
    });

    /* -----------------------------
   CUSTOMER BILL ACTIONS
----------------------------- */

$("btn-close-bill-modal")?.addEventListener(
  "click",
  () => {
    const modal = $("bill-modal");

    if (modal) {
      modal.hidden = true;
    }
  }
);


$("btn-modal-close-action")?.addEventListener(
  "click",
  () => {
    const modal = $("bill-modal");

    if (modal) {
      modal.hidden = true;
    }
  }
);


$("btn-print-bill")?.addEventListener(
  "click",
  () => {
    window.print();
  }
);


$("btn-download-bill")?.addEventListener(
  "click",
  () => {
    const bill = $("printable-bill");

    if (!bill) return;

    const billHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Order Bill</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      padding: 30px;
      color: #111;
    }

    .bill-sheet {
      max-width: 800px;
      margin: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th,
    td {
      padding: 8px;
      border-bottom: 1px solid #ddd;
    }
  </style>
</head>
<body>
  ${bill.outerHTML}
</body>
</html>
`;

    const blob = new Blob(
      [billHtml],
      { type: "text/html" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    const orderId =
      $("bill-order-id")?.textContent
        ?.replace("#", "") || "order";

    link.download = `order-bill-${orderId}.html`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
  }
);


$("btn-whatsapp-bill")?.addEventListener(
  "click",
  () => {
    const shopName =
      $("bill-shop-name")?.textContent || "";

    const orderId =
      $("bill-order-id")?.textContent || "";

    const total =
      $("bill-calc-grand-total")?.textContent || "";

    const message =
      `Order Bill\n\n` +
      `Shop: ${shopName}\n` +
      `Order ID: ${orderId}\n` +
      `Total: ${total}\n\n` +
      `Thank you for your order.`;

    const whatsappUrl =
      "https://wa.me/?text=" +
      encodeURIComponent(message);

    window.open(
      whatsappUrl,
      "_blank",
      "noopener,noreferrer"
    );
  }
);

    window.addEventListener("sit:data-sync", () => {
      renderCatalog();
      renderCart();
      renderTracking();
    });
  }

  function init() {
    bindEvents();
    renderCatalog();
    renderCart();
    renderTracking();
  }

  return {
    init,
    renderCatalog,
    renderCart,
    renderTracking,
    switchView
  };

})();
