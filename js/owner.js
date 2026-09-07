/* ==========================================================================
   SIT — BUSINESS OWNER LOGIC (js/owner.js)
   Dashboard, 4 metrics, multi-item order creator, products, CRM, sales
   ========================================================================== */

const SIT_OWNER = (function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  let activeOrderFilter = "all";
  let activeSalesFilter = "today";
  let manualOrderRows = [];

  /* -----------------------------
     AUTH
  ----------------------------- */
  function checkAuth() {
    const auth = SIT_DATA.getOwnerAuth();
    const authView = $("owner-auth-view");
    const workspace = $("owner-workspace");
    if (!authView || !workspace) return;

    if (auth && auth.isLoggedIn) {
      authView.hidden = true;
      workspace.hidden = false;
      renderAll();
    } else {
      workspace.hidden = true;
      authView.hidden = false;
    }
  }

  function switchView(targetViewId) {
    const views = document.querySelectorAll(".owner-view");
    views.forEach((v) => {
      v.hidden = v.id !== targetViewId;
      v.classList.toggle("active", v.id === targetViewId);
    });

    document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ownerView === targetViewId);
    });

    document.querySelectorAll(".owner-bottom-nav .bottom-nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ownerView === targetViewId);
    });

    if (targetViewId === "view-dashboard") renderDashboard();
    if (targetViewId === "view-orders") renderOrders();
    if (targetViewId === "view-new-order") setupManualOrderForm();
    if (targetViewId === "view-products") renderProducts();
    if (targetViewId === "view-customers") renderCustomers();
    if (targetViewId === "view-sales") renderSales();
    if (targetViewId === "view-bills") renderBills();
    if (targetViewId === "view-myshop") renderMyShop();
    if (targetViewId === "view-settings") renderSettings();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* -----------------------------
     DASHBOARD (4 CARDS + ACTIONS)
  ----------------------------- */
  function renderDashboard() {
    const orders = SIT_DATA.getOrders();
    const profile = SIT_DATA.getStoreProfile();

    if ($("sidebar-shop-name")) $("sidebar-shop-name").textContent = profile.shopName;
    if ($("mobile-shop-name")) $("mobile-shop-name").textContent = profile.shopName;

    if ($("dashboard-date-str")) {
      $("dashboard-date-str").textContent = new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    }

    const todayDateStr = new Date().toDateString();

    const newOrders = orders.filter((o) => o.status === "received");
    const preparingOrders = orders.filter((o) => o.status === "preparing" || o.status === "accepted");
    const completedOrders = orders.filter((o) => o.status === "completed");
    const salesToday = orders
      .filter((o) => o.status === "completed" && o.completedAt && new Date(o.completedAt).toDateString() === todayDateStr)
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    if ($("stat-orders-new")) $("stat-orders-new").textContent = newOrders.length;
    if ($("stat-orders-preparing")) $("stat-orders-preparing").textContent = preparingOrders.length;
    if ($("stat-orders-completed")) $("stat-orders-completed").textContent = completedOrders.length;
    if ($("stat-sales-today")) $("stat-sales-today").textContent = SIT_DATA.formatCurrency(salesToday);

    // Live Badge
    const newCount = newOrders.length;
    const badge = $("nav-badge-orders");
    if (badge) {
      badge.textContent = newCount;
      badge.style.display = newCount > 0 ? "inline-block" : "none";
    }

    // Active Orders List (needing attention: received, accepted, preparing, ready)
    const activeOrders = orders.filter((o) => ["received", "accepted", "preparing", "ready"].includes(o.status));
    const container = $("dashboard-active-orders");
    if (!container) return;
    container.innerHTML = "";

if (activeOrders.length === 0) {
  container.innerHTML = `
    <div class="card empty-state dashboard-empty-orders">
      <div class="empty-state-icon">
        <i data-lucide="party-popper"></i>
      </div>

      <p class="text-muted">
        All caught up! No active orders awaiting action.
      </p>
    </div>
  `;

  if (window.lucide) {
    lucide.createIcons();
  }

  return;
}

    const sorted = [...activeOrders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    sorted.slice(0, 4).forEach((order) => {
      container.appendChild(createOrderCardElement(order));
    });
  }

  /* -----------------------------
     ORDERS LIFECYCLE MANAGEMENT
  ----------------------------- */
function renderOrders() {
  const orders = SIT_DATA.getOrders();
  const listContainer = $("orders-lifecycle-list");

  if (!listContainer) return;

  listContainer.innerHTML = "";

  /* -----------------------------
     FILTER COUNTS
  ----------------------------- */

  if ($("count-filter-all")) {
    $("count-filter-all").textContent = orders.length;
  }

  if ($("count-filter-new")) {
    $("count-filter-new").textContent =
      orders.filter((o) => o.status === "received").length;
  }

  if ($("count-filter-preparing")) {
    $("count-filter-preparing").textContent =
      orders.filter(
        (o) => o.status === "preparing" || o.status === "accepted"
      ).length;
  }

  if ($("count-filter-ready")) {
    $("count-filter-ready").textContent =
      orders.filter((o) => o.status === "ready").length;
  }

  if ($("count-filter-completed")) {
    $("count-filter-completed").textContent =
      orders.filter((o) => o.status === "completed").length;
  }

  if ($("count-filter-cancelled")) {
    $("count-filter-cancelled").textContent =
      orders.filter((o) => o.status === "cancelled").length;
  }

  /* -----------------------------
     FILTER ORDERS
  ----------------------------- */

  let filtered = orders;

  if (activeOrderFilter === "received") {
    filtered = orders.filter((o) => o.status === "received");
  }

  if (activeOrderFilter === "preparing") {
    filtered = orders.filter(
      (o) => o.status === "preparing" || o.status === "accepted"
    );
  }

  if (activeOrderFilter === "ready") {
    filtered = orders.filter((o) => o.status === "ready");
  }

  if (activeOrderFilter === "completed") {
    filtered = orders.filter((o) => o.status === "completed");
  }

  if (activeOrderFilter === "cancelled") {
    filtered = orders.filter((o) => o.status === "cancelled");
  }

  /* -----------------------------
     EMPTY STATE
  ----------------------------- */

if (filtered.length === 0) {
  listContainer.innerHTML = `
    <div class="card empty-state orders-empty-state">
      <div class="empty-state-content">
        <div class="empty-state-icon">
          <i data-lucide="clipboard-list"></i>
        </div>

        <div>
          <h3>No orders found</h3>
          <p>No orders match this status filter.</p>
        </div>
      </div>
    </div>
  `;

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }

  return;
}

  /* -----------------------------
     SORT + RENDER
  ----------------------------- */

  const sorted = [...filtered].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  sorted.forEach((order) => {
    listContainer.appendChild(createOrderCardElement(order));
  });
}

function createOrderCardElement(order) {
  const card = document.createElement("article");
  card.className = "order-card";

  /* -----------------------------
     ORDER ITEMS
  ----------------------------- */

  const itemsSummary = (order.items || [])
    .map(
      (item) => `
        <div class="order-item-line">
          <span>${SIT_DATA.escapeHtml(item.name)}</span>

          <span class="order-item-qty">
            × ${item.quantity}
            <strong>
              ${SIT_DATA.formatCurrency(item.total)}
            </strong>
          </span>
        </div>
      `
    )
    .join("");

  /* -----------------------------
     ACTION BUTTONS
  ----------------------------- */

  let actionBtns = "";

  /*
     NEW → PREPARING
  */

  if (order.status === "received") {
    actionBtns = `
      <button
        class="btn btn-primary btn-xs btn-advance-status"
        data-order-id="${order.id}"
        data-next-status="preparing"
      >
        Accept & Prepare
      </button>

      <button
        class="btn btn-ghost btn-xs text-danger btn-cancel-order"
        data-order-id="${order.id}"
      >
        Cancel
      </button>
    `;
  }

  /*
     PREPARING → READY

     "accepted" is kept here only for
     old demo data compatibility.
  */

  else if (
    order.status === "preparing" ||
    order.status === "accepted"
  ) {
    actionBtns = `
      <button
        class="btn btn-primary btn-xs btn-advance-status"
        data-order-id="${order.id}"
        data-next-status="ready"
      >
        Mark Ready
      </button>

      <button
        class="btn btn-ghost btn-xs text-danger btn-cancel-order"
        data-order-id="${order.id}"
      >
        Cancel
      </button>
    `;
  }

  /*
     READY → COMPLETED
  */

  else if (order.status === "ready") {
    actionBtns = `
      <button
        class="btn btn-primary btn-xs btn-advance-status"
        data-order-id="${order.id}"
        data-next-status="completed"
      >
        Complete Order
      </button>

      <button
        class="btn btn-ghost btn-xs text-danger btn-cancel-order"
        data-order-id="${order.id}"
      >
        Cancel
      </button>
    `;
  }

  /*
     BILL
  */

  actionBtns += `
    <button
      class="btn btn-outline btn-xs btn-view-bill"
      data-order-id="${order.id}"
    >
      Bill & QR
    </button>
  `;

  /* -----------------------------
     DISPLAY STATUS
  ----------------------------- */

  let displayStatus = order.status;

  if (order.status === "received") {
    displayStatus = "New";
  }

  if (order.status === "accepted") {
    displayStatus = "Preparing";
  }

  if (order.status === "preparing") {
    displayStatus = "Preparing";
  }

  if (order.status === "ready") {
    displayStatus = "Ready";
  }

  if (order.status === "completed") {
    displayStatus = "Completed";
  }

  if (order.status === "cancelled") {
    displayStatus = "Cancelled";
  }

  /* -----------------------------
     ORDER CARD
  ----------------------------- */

  card.innerHTML = `
    <div class="order-card-header">

      <div class="order-id-block">

        <span class="order-id">
          #${order.id}
        </span>

        <span class="status-pill status-${order.status}">
          ${displayStatus}
        </span>

      </div>

    </div>

    <div class="order-customer-box">

      <div>

        <div class="order-cust-name">
          ${SIT_DATA.escapeHtml(order.customerName)}
        </div>

        <div class="order-cust-phone">
          ${SIT_DATA.escapeHtml(order.customerPhone || "N/A")}
        </div>

      </div>

    </div>

    <div class="order-items-box">

      <div class="order-items-heading">
        Items
      </div>

      ${itemsSummary}

    </div>

    <div class="order-card-footer">

      <span class="order-total-price">
        Total: ${SIT_DATA.formatCurrency(order.total)}
      </span>

      <div class="order-actions-group">
        ${actionBtns}
      </div>

    </div>
  `;

  /* -----------------------------
     STATUS ACTIONS
  ----------------------------- */

  card
    .querySelectorAll(".btn-advance-status")
    .forEach((button) => {
      button.addEventListener("click", () => {
        advanceStatus(
          Number(button.dataset.orderId),
          button.dataset.nextStatus
        );
      });
    });

  /* -----------------------------
     CANCEL
  ----------------------------- */

  card
    .querySelectorAll(".btn-cancel-order")
    .forEach((button) => {
      button.addEventListener("click", () => {
        cancelOrder(
          Number(button.dataset.orderId)
        );
      });
    });

  /* -----------------------------
     BILL
  ----------------------------- */

  card
    .querySelectorAll(".btn-view-bill")
    .forEach((button) => {
      button.addEventListener("click", () => {
        SIT_BILL.open(
          Number(button.dataset.orderId)
        );
      });
    });

  return card;
}

  function advanceStatus(orderId, nextStatus) {
    const orders = SIT_DATA.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    order.status = nextStatus;
    if (nextStatus === "completed") {
      order.completedAt = new Date().toISOString();
      order.paymentStatus = "paid";
    }

    SIT_DATA.saveOrders(orders);
    SIT_APP?.showToast?.(`Order #${orderId} marked as ${nextStatus}.`, "success");
    renderDashboard();
    renderOrders();
  }

  function cancelOrder(orderId) {
    if (!confirm(`Cancel Order #${orderId}?`)) return;
    const orders = SIT_DATA.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    order.status = "cancelled";
    SIT_DATA.saveOrders(orders);
    SIT_APP?.showToast?.(`Order #${orderId} cancelled.`, "error");
    renderDashboard();
    renderOrders();
  }

  /* -----------------------------
     MANUAL MULTI-PRODUCT ORDER
  ----------------------------- */
  function setupManualOrderForm() {
  const selectCustomer = $("select-customer");
  const customers = SIT_DATA.getCustomers();

  if (!selectCustomer) return;

  /* -----------------------------
     LOAD CUSTOMERS
  ----------------------------- */
  selectCustomer.innerHTML =
    `<option value="">-- Choose a registered customer --</option>`;

  customers.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.name} (${c.phone})`;
    selectCustomer.appendChild(opt);
  });

  /* -----------------------------
     START WITH ONE EMPTY PRODUCT ROW
  ----------------------------- */
  manualOrderRows = [
  { id: Date.now(), productId: null, quantity: 1 }
];

  renderManualOrderItemsTable();
  updateManualOrderSummary();
}

function renderManualOrderItemsTable() {
  const tbody = $("order-items-tbody");
  const products = SIT_DATA.getProducts();

  if (!tbody) return;

  tbody.innerHTML = "";

  manualOrderRows.forEach((row, index) => {
    const tr = document.createElement("tr");

    const productOptionsHtml = `
      <option value="">-- Select Product --</option>
      ${products
        .map(
          (p) => `
            <option
              value="${p.id}"
              ${p.id === Number(row.productId) ? "selected" : ""}
            >
              ${SIT_DATA.escapeHtml(p.name)} (${SIT_DATA.formatCurrency(p.price)})
            </option>
          `
        )
        .join("")}
    `;

    const currentProd = products.find(
      (p) => p.id === Number(row.productId)
    );

    const unitPrice = currentProd
      ? Number(currentProd.price)
      : 0;

    const quantity = Number(row.quantity) || 1;
    const subtotal = unitPrice * quantity;

    tr.innerHTML = `
      <td>
        <select
          class="form-select row-product-select"
          data-row-idx="${index}"
        >
          ${productOptionsHtml}
        </select>
      </td>

      <td class="font-bold row-price-label">
        ${currentProd ? SIT_DATA.formatCurrency(unitPrice) : "—"}
      </td>

      <td>
        <input
          type="number"
          min="1"
          step="1"
          class="row-qty-input item-qty-input"
          data-row-idx="${index}"
          value="${quantity}"
        >
      </td>

      <td
        class="font-bold row-subtotal-label"
        style="color: var(--primary);"
      >
        ${currentProd ? SIT_DATA.formatCurrency(subtotal) : "—"}
      </td>

      <td>
        ${
          manualOrderRows.length > 1
            ? `
              <button
                type="button"
                class="btn-remove-row"
                data-row-idx="${index}"
                aria-label="Remove product"
              >
                ×
              </button>
            `
            : ""
        }
      </td>
    `;

    tbody.appendChild(tr);
  });

  // Product selection
  tbody.querySelectorAll(".row-product-select").forEach((select) => {
    select.addEventListener("change", (e) => {
      const index = Number(e.target.dataset.rowIdx);

      manualOrderRows[index].productId = e.target.value
        ? Number(e.target.value)
        : null;

      renderManualOrderItemsTable();
      updateManualOrderSummary();
    });
  });

  // Quantity change
  tbody.querySelectorAll(".row-qty-input").forEach((input) => {
    input.addEventListener("input", (e) => {
      const index = Number(e.target.dataset.rowIdx);

      const value = Math.max(
        1,
        parseInt(e.target.value, 10) || 1
      );

      manualOrderRows[index].quantity = value;

      const product = products.find(
        (p) => p.id === Number(manualOrderRows[index].productId)
      );

      const subtotalCell = e.target
        .closest("tr")
        .querySelector(".row-subtotal-label");

      if (subtotalCell) {
        subtotalCell.textContent = product
          ? SIT_DATA.formatCurrency(Number(product.price) * value)
          : "—";
      }

      updateManualOrderSummary();
    });
  });

  // Remove product row
  tbody.querySelectorAll(".btn-remove-row").forEach((button) => {
    button.addEventListener("click", (e) => {
      const index = Number(e.target.dataset.rowIdx);

      manualOrderRows.splice(index, 1);

      renderManualOrderItemsTable();
      updateManualOrderSummary();
    });
  });
}

  function updateManualOrderSummary() {
    const products = SIT_DATA.getProducts();
    let totalItems = 0;
    let subtotal = 0;

    manualOrderRows.forEach((row) => {
      const prod = products.find((p) => p.id === Number(row.productId));
      if (prod) {
        const q = Number(row.quantity) || 1;
        totalItems += q;
        subtotal += prod.price * q;
      }
    });

    if ($("calc-items-count")) $("calc-items-count").textContent = `${totalItems} items (${manualOrderRows.length} lines)`;
    if ($("calc-subtotal")) $("calc-subtotal").textContent = SIT_DATA.formatCurrency(subtotal);
    if ($("calc-grand-total")) $("calc-grand-total").textContent = SIT_DATA.formatCurrency(subtotal);
  }

  function handleManualOrderSubmit(e) {
    e.preventDefault();
    const products = SIT_DATA.getProducts();
    const customers = SIT_DATA.getCustomers();
    const orders = SIT_DATA.getOrders();

    const modeRadio = document.querySelector("input[name='customer-mode']:checked");
    const isNew = modeRadio && modeRadio.value === "new";

    let custName = "";
    let custPhone = "";
    let custAddress = "";

    if (isNew) {
      custName = $("manual-cust-name").value.trim();
      custPhone = $("manual-cust-phone").value.trim();
      custAddress = $("manual-cust-address").value.trim();

      if (!custName || !custPhone || !custAddress) {
        SIT_APP?.showToast?.("Please enter customer name, phone, and address.", "error");
        return;
      }

      const newCustId = customers.reduce((max, c) => Math.max(max, c.id || 0), 0) + 1;
      customers.push({
        id: newCustId,
        name: custName,
        phone: custPhone,
        address: custAddress,
        ordersCount: 0,
        totalSpent: 0
      });
      SIT_DATA.saveCustomers(customers);
    } else {
      const selectedId = Number($("select-customer").value);
      if (!selectedId) {
        SIT_APP?.showToast?.("Please choose a customer or switch to '+ New Customer'.", "error");
        return;
      }
      const existing = customers.find((c) => c.id === selectedId);
      if (!existing) return;
      custName = existing.name;
      custPhone = existing.phone;
      custAddress = existing.address;
    }

    const orderItems = [];
    let subtotal = 0;

    manualOrderRows.forEach((row) => {
      const prod = products.find((p) => p.id === Number(row.productId));
      if (prod && row.quantity > 0) {
        const itemTotal = prod.price * row.quantity;
        orderItems.push({
          productId: prod.id,
          name: prod.name,
          price: prod.price,
          quantity: Number(row.quantity),
          total: itemTotal
        });
        subtotal += itemTotal;
      }
    });

    if (orderItems.length === 0) {
      SIT_APP?.showToast?.("Please add at least one item.", "error");
      return;
    }

   const nextOrderId =
  orders.reduce(
    (max, o) => Math.max(max, Number(o.id) || 1000),
    1000
  ) + 1;

const newOrder = {
      id: nextOrderId,
      customerName: custName,
      customerPhone: custPhone,
      customerAddress: custAddress,
      items: orderItems,
      subtotal: subtotal,
      deliveryFee: 0.00,
      total: subtotal,
status: "accepted",
paymentStatus: "pending",
paymentMethod: "Not recorded",
notes: "",
      createdAt: new Date().toISOString(),
      completedAt: null,
      source: "manual"
    };

    orders.push(newOrder);
    SIT_DATA.saveOrders(orders);

    const custRecord = customers.find((c) => c.phone === custPhone);
    if (custRecord) {
      custRecord.ordersCount = (custRecord.ordersCount || 0) + 1;
      custRecord.totalSpent = (custRecord.totalSpent || 0) + subtotal;
      SIT_DATA.saveCustomers(customers);
    }

    SIT_APP?.showToast?.(`✓ Order #${newOrder.id} placed!`, "success");
    SIT_BILL.open(newOrder.id);

    $("manual-order-form").reset();
    setupManualOrderForm();
    renderDashboard();
  }

  /* -----------------------------
     MANAGE PRODUCTS
  ----------------------------- */
  function renderProducts() {
  const products = SIT_DATA.getProducts();
  const grid = $("owner-products-grid");

  if (!grid) return;

  grid.innerHTML = "";

  const search = ($("product-search-input")?.value || "")
    .toLowerCase()
    .trim();

const filtered = products.filter((p) => {
  const productName = (p.name || "").toLowerCase();
  const description = (p.description || "").toLowerCase();

  return (
    productName.includes(search) ||
    description.includes(search)
  );
});

  /* -----------------------------
     EMPTY STATE
  ----------------------------- */
  if (filtered.length === 0) {
  grid.innerHTML = `
    <div class="card empty-state products-empty-state">
      <div class="empty-state-content">
        <div class="empty-state-icon">
          <i data-lucide="package-search"></i>
        </div>

        <div>
          <h3>No products found</h3>
          <p>Try changing your search.</p>
        </div>
      </div>
    </div>
  `;

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }

  return;
}

  /* -----------------------------
     PRODUCT CARDS
  ----------------------------- */
  filtered.forEach((p) => {
    const card = document.createElement("article");
    card.className = "product-card";

    /*
      Product image:
      - Use uploaded image when available.
      - Otherwise keep the existing preset emoji for now.
    */
    const iconDisplay = p.imageUrl
  ? `
    <img
      src="${SIT_DATA.escapeHtml(p.imageUrl)}"
      alt="${SIT_DATA.escapeHtml(p.name)}"
      class="product-image"
    >
  `
  : `
    <span class="product-preset-icon lucide-product-icon">
      <i data-lucide="package"></i>
    </span>
  `;

    card.innerHTML = `
      <!-- PRODUCT INFORMATION -->
      <div class="product-card-top">

        <div class="product-icon-box">
          ${iconDisplay}
        </div>

        <div class="product-info-box">

          <span class="product-cat-tag">
            ${SIT_DATA.escapeHtml(p.category || "General")}
          </span>

          <h3 class="product-name">
            ${SIT_DATA.escapeHtml(p.name)}
          </h3>

          ${
            p.description
              ? `
                <p class="product-desc">
                  ${SIT_DATA.escapeHtml(p.description)}
                </p>
              `
              : ""
          }

        </div>

      </div>


      <!-- PRICE + STOCK -->
      <div class="product-card-meta">

        <div class="product-price-display">
          <span class="product-price-label">Price</span>

          <strong>
            ₹${Number(p.price).toFixed(2)}
          </strong>
        </div>

        <button
          type="button"
          class="product-stock-toggle ${
            p.inStock
              ? "product-stock-in"
              : "product-stock-out"
          }"
          aria-label="${
            p.inStock
              ? "Mark product out of stock"
              : "Mark product in stock"
          }"
        >
          <span class="stock-dot"></span>

          <span>
            ${p.inStock ? "In Stock" : "Out of Stock"}
          </span>
        </button>

      </div>


      <!-- ACTIONS -->
      <div class="product-card-actions">

        <button
          type="button"
          class="btn btn-outline btn-xs btn-edit-product"
        >
          <i data-lucide="pencil"></i>
          <span>Edit</span>
        </button>

        <button
          type="button"
          class="btn btn-ghost btn-xs text-danger btn-delete-product"
          aria-label="Delete ${SIT_DATA.escapeHtml(p.name)}"
          title="Delete product"
        >
          <i data-lucide="trash-2"></i>
        </button>

      </div>
    `;


    /* -----------------------------
       STOCK TOGGLE
    ----------------------------- */
    card
      .querySelector(".product-stock-toggle")
      .addEventListener("click", () => {

        p.inStock = !p.inStock;

        SIT_DATA.saveProducts(products);

        SIT_APP?.showToast?.(
          `${p.name} is now ${
            p.inStock ? "in stock" : "out of stock"
          }.`,
          "success"
        );

        renderProducts();
      });


    /* -----------------------------
       EDIT PRODUCT
    ----------------------------- */
    card
      .querySelector(".btn-edit-product")
      .addEventListener("click", () => {
        openEditProductModal(p);
      });


    /* -----------------------------
       DELETE PRODUCT
    ----------------------------- */
    card
      .querySelector(".btn-delete-product")
      .addEventListener("click", () => {

        if (confirm(`Delete "${p.name}"?`)) {

          const remaining = products.filter(
            (item) => item.id !== p.id
          );

          SIT_DATA.saveProducts(remaining);

          SIT_APP?.showToast?.(
            `Deleted "${p.name}".`,
            "default"
          );

          renderProducts();
        }
      });


    grid.appendChild(card);
    if (window.lucide) {
  lucide.createIcons();
}
  });


  /* -----------------------------
     INITIALIZE LUCIDE ICONS
  ----------------------------- */
  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

  function openAddProductModal() {
  $("product-modal-title").textContent = "Add New Product";

  $("modal-product-id").value = "";
  $("modal-product-name").value = "";
  $("modal-product-price").value = "";
  $("modal-product-desc").value = "";
  $("modal-product-instock").checked = true;

  $("product-modal").hidden = false;

  // Focus the first field for faster product entry
  setTimeout(() => {
    $("modal-product-name")?.focus();
  }, 50);
}


function openEditProductModal(p) {
  $("product-modal-title").textContent = "Edit Product";

  $("modal-product-id").value = p.id;
  $("modal-product-name").value = p.name;
  $("modal-product-price").value = p.price;
  $("modal-product-desc").value = p.description || "";
  $("modal-product-instock").checked = p.inStock !== false;

  $("product-modal").hidden = false;

  // Focus product name when editing
  setTimeout(() => {
    $("modal-product-name")?.focus();
  }, 50);
}


function handleProductModalSubmit(e) {
  e.preventDefault();

  const products = SIT_DATA.getProducts();
  const editId = $("modal-product-id").value;

  const name = $("modal-product-name").value.trim();
  const price = parseFloat($("modal-product-price").value);
  const description = $("modal-product-desc").value.trim();
  const inStock = $("modal-product-instock").checked;


  // Validate required fields
  if (!name || isNaN(price) || price < 0) {
    SIT_APP?.showToast?.(
      "Please enter a valid product name and price.",
      "error"
    );
    return;
  }


  // EDIT EXISTING PRODUCT
  if (editId) {

    const prod = products.find(
      (p) => p.id === Number(editId)
    );

    if (!prod) {
      SIT_APP?.showToast?.(
        "Product could not be found.",
        "error"
      );
      return;
    }

    // Only update the simple fields the BO actually manages
    prod.name = name;
    prod.price = price;
    prod.description = description;
    prod.inStock = inStock;

    SIT_APP?.showToast?.(
      `✓ Updated ${name}`,
      "success"
    );

  }

  // ADD NEW PRODUCT
  else {

    const nextId =
      products.reduce(
        (max, p) => Math.max(max, p.id || 0),
        0
      ) + 1;

    products.push({
      id: nextId,
      name: name,
      price: price,
      description: description,
      inStock: inStock,

      // Keep existing product metadata internally.
      // The BO does not need to manage these fields.
      category: "Groceries",
      imagePreset: "📦",
      imageUrl: ""
    });

    SIT_APP?.showToast?.(
      `✓ Added ${name}`,
      "success"
    );
  }


  // Save changes
  SIT_DATA.saveProducts(products);

  // Close modal
  $("product-modal").hidden = true;

  // Refresh product cards
  renderProducts();
}

  /* -----------------------------
     CUSTOMERS CRM
  ----------------------------- */
  function renderCustomers() {
    const customers = SIT_DATA.getCustomers();
    const orders = SIT_DATA.getOrders();
    const grid = $("owner-customers-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const query = ($("customer-search-input")?.value || "").toLowerCase().trim();
    const filtered = customers.filter((c) =>
      c.name.toLowerCase().includes(query) ||
      c.phone.toLowerCase().includes(query) ||
      c.address.toLowerCase().includes(query)
    );

    filtered.forEach((cust) => {
      const custOrders = orders.filter((o) =>
        (o.customerPhone && o.customerPhone === cust.phone) ||
        (o.customerName && o.customerName.toLowerCase() === cust.name.toLowerCase())
      );

      const card = document.createElement("article");
      card.className = "customer-card";

      const initials = cust.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

      card.innerHTML = `
        <div class="customer-card-header">
          <div class="cust-avatar">${initials}</div>
          <div>
            <h3 style="font-size: 0.95rem; font-weight: 700;">${SIT_DATA.escapeHtml(cust.name)}</h3>
            <p class="customer-contact">
  <i data-lucide="phone"></i>
  <span>${SIT_DATA.escapeHtml(cust.phone)}</span>
</p>

<p class="customer-contact customer-address">
  <i data-lucide="map-pin"></i>
  <span>${SIT_DATA.escapeHtml(cust.address)}</span>
</p></div>
        </div>

        <div class="customer-card-stats">
          <div class="customer-stat-item">
            <small>Total Orders</small>
            <strong>${custOrders.length} orders</strong>
          </div>
          <div class="customer-stat-item">
            <small>Total Spent</small>
            <strong class="text-emerald">${SIT_DATA.formatCurrency(custOrders.reduce((sum, o) => sum + (o.total || 0), 0))}</strong>
          </div>
        </div>

        <div class="customer-card-actions">
          <button type="button" class="btn btn-outline btn-xs btn-cust-order-now">
            <i data-lucide="plus"></i>
                     <span>Create Order</span>
          </button>
          <button type="button" class="btn btn-ghost btn-xs btn-toggle-history">
            <i data-lucide="history"></i>
            <span>History (${custOrders.length})</span>
          </button>
        </div>

        <div class="customer-history-box" id="cust-history-${cust.id}" hidden style="margin-top: 0.5rem; background: var(--bg-subtle); padding: 0.5rem; border-radius: var(--radius-xs); font-size: 0.75rem;">
          <strong>Order History:</strong>
          <ul style="padding-left: 1rem; margin-top: 0.25rem;">
            ${custOrders.length === 0 ? `<li>No orders yet</li>` : custOrders.map((o) => `
              <li>#${o.id} — ${SIT_DATA.formatCurrency(o.total)} (${o.status})</li>
            `).join("")}
          </ul>
        </div>
      `;

      card.querySelector(".btn-cust-order-now").addEventListener("click", () => {
        switchView("view-new-order");
        $("select-customer").value = cust.id;
        $("select-customer").dispatchEvent(new Event("change"));
      });

      card.querySelector(".btn-toggle-history").addEventListener("click", () => {
        const h = $(`cust-history-${cust.id}`);
        h.hidden = !h.hidden;
      });

      grid.appendChild(card);
    });

    if (window.lucide) {
  lucide.createIcons();
}
  }

  function handleCustomerModalSubmit(e) {
    e.preventDefault();
    const customers = SIT_DATA.getCustomers();
    const name = $("modal-cust-name").value.trim();
    const phone = $("modal-cust-phone").value.trim();
    const address = $("modal-cust-address").value.trim();

    if (!name || !phone || !address) {
      SIT_APP?.showToast?.("Please fill in customer details.", "error");
      return;
    }

    const nextId = customers.reduce((max, c) => Math.max(max, c.id || 0), 0) + 1;
    customers.push({ id: nextId, name, phone, address, ordersCount: 0, totalSpent: 0 });
    SIT_DATA.saveCustomers(customers);

    SIT_APP?.showToast?.(`✓ Customer "${name}" saved.`, "success");
    $("customer-modal").hidden = true;
    $("customer-modal-form").reset();
    renderCustomers();
  }

  /* -----------------------------
     SALES RECORDS
  ----------------------------- */
  function renderSales() {
    const orders = SIT_DATA.getOrders();
    const tbody = $("sales-records-tbody");
    if (!tbody) return;
    tbody.innerHTML = "";

    const completed = orders.filter((o) => o.status === "completed");
    const now = new Date();

    const filtered = completed.filter((o) => {
      const orderDate = new Date(o.completedAt || o.createdAt);
      if (activeSalesFilter === "today") return orderDate.toDateString() === now.toDateString();
      if (activeSalesFilter === "week") return orderDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      if (activeSalesFilter === "month") return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
      return true;
    });

    const totalRevenue = filtered.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const avgVal = filtered.length > 0 ? totalRevenue / filtered.length : 0;

    if ($("sales-stat-count")) $("sales-stat-count").textContent = filtered.length;
    if ($("sales-stat-revenue")) $("sales-stat-revenue").textContent = SIT_DATA.formatCurrency(totalRevenue);
    if ($("sales-stat-avg")) $("sales-stat-avg").textContent = SIT_DATA.formatCurrency(avgVal);

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding: 1.5rem;">No completed sales for this period.</td></tr>`;
      return;
    }

    filtered.sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt));

    filtered.forEach((order) => {
      const tr = document.createElement("tr");
      const itemsStr = (order.items || []).map((i) => `${i.name} × ${i.quantity}`).join(", ");

      tr.innerHTML = `
        <td class="font-bold">#${order.id}</td>
        <td>${SIT_DATA.formatDate(order.completedAt || order.createdAt)}</td>
        <td class="font-bold">${SIT_DATA.escapeHtml(order.customerName)}</td>
        <td style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${SIT_DATA.escapeHtml(itemsStr)}</td>
        <td class="font-bold text-emerald">${SIT_DATA.formatCurrency(order.total)}</td>
        <td><span class="pay-status-pill pay-status-paid">PAID</span></td>
        <td><button class="btn btn-outline btn-xs btn-open-sales-bill" data-order-id="${order.id}">Invoice</button></td>
      `;

      tr.querySelector(".btn-open-sales-bill").addEventListener("click", () => SIT_BILL.open(order.id));
      tbody.appendChild(tr);
    });
  }

  /* -----------------------------
     BILLS & INVOICES DIRECTORY
  ----------------------------- */
  function renderBills() {
    const orders = SIT_DATA.getOrders();
    const tbody = $("bills-records-tbody");
    if (!tbody) return;
    tbody.innerHTML = "";

    const query = ($("bills-search-input")?.value || "").toLowerCase().trim();
    const statusFilter = $("bills-status-filter")?.value || "all";

    const filtered = orders.filter((o) => {
      const matchSearch =
        String(o.id).includes(query) ||
        o.customerName.toLowerCase().includes(query) ||
        (o.customerPhone && o.customerPhone.includes(query));

      let matchStatus = true;
      if (statusFilter === "paid") matchStatus = o.paymentStatus === "paid";
      else if (statusFilter === "pending") matchStatus = o.paymentStatus !== "paid";

      return matchSearch && matchStatus;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding: 1.5rem;">No bills found matching criteria.</td></tr>`;
      return;
    }

    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    filtered.forEach((order) => {
      const tr = document.createElement("tr");
      const itemsSummary = (order.items || []).map((i) => `${i.name} × ${i.quantity}`).join(", ");
      const isPaid = order.paymentStatus === "paid";

      tr.innerHTML = `
        <td class="font-bold">#${order.id}</td>
        <td>${SIT_DATA.formatDate(order.createdAt)} <small class="text-muted">${SIT_DATA.formatTime(order.createdAt)}</small></td>
        <td>
          <strong>${SIT_DATA.escapeHtml(order.customerName)}</strong>
          <small class="text-muted" style="display: block;">${SIT_DATA.escapeHtml(order.customerPhone || "N/A")}</small>
        </td>
        <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          ${SIT_DATA.escapeHtml(itemsSummary)}
        </td>
        <td class="font-bold text-emerald">${SIT_DATA.formatCurrency(order.total)}</td>
        <td>
          <span class="pay-status-pill pay-status-${order.paymentStatus}">
            ${isPaid ? "PAID" : "PENDING"}
          </span>
        </td>
        <td>
          <button class="btn btn-outline btn-xs btn-open-bill-row" data-order-id="${order.id}">
            🧾 View Bill
          </button>
        </td>
      `;

      tr.querySelector(".btn-open-bill-row").addEventListener("click", () => SIT_BILL.open(order.id));
      tbody.appendChild(tr);
    });
  }

  /* -----------------------------
     MY SHOP & STOREFRONT QR
  ----------------------------- */
function renderMyShop() {
  const profile = SIT_DATA.getStoreProfile();

  if (!profile || !profile.shopId) {
    SIT_APP?.showToast?.(
      "Shop information is not available.",
      "error"
    );
    return;
  }

  /*
    Build the shop-specific customer URL.

    Example:
    shop.html?shop=dryyy
  */
  const baseUrl =
    window.location.origin +
    window.location.pathname.replace(/[^/]*$/, "");

  const storefrontUrl =
    `${baseUrl}shop.html?shop=${encodeURIComponent(profile.shopId)}`;

  // Profile summary
  if ($("myshop-profile-name")) {
    $("myshop-profile-name").textContent =
      profile.shopName || "My Shop";
  }

  if ($("myshop-profile-meta")) {
    $("myshop-profile-meta").textContent =
      `${profile.address || ""} • Ph: ${profile.phone || ""}`;
  }

  if ($("myshop-upi-code")) {
    $("myshop-upi-code").textContent =
      profile.upiId || "Not added";
  }

  // Shop-specific customer URL
  if ($("share-shop-url-input")) {
    $("share-shop-url-input").value = storefrontUrl;
  }

  if ($("btn-myshop-preview-top")) {
    $("btn-myshop-preview-top").href = storefrontUrl;
  }

  if ($("btn-open-customer-storefront")) {
    $("btn-open-customer-storefront").href = storefrontUrl;
  }

  if ($("sidebar-open-shop-link")) {
    $("sidebar-open-shop-link").href = storefrontUrl;
  }

  if ($("mobile-open-shop-link")) {
    $("mobile-open-shop-link").href = storefrontUrl;
  }

  // QR Standee
  if ($("standee-shop-name")) {
    $("standee-shop-name").textContent =
      profile.shopName || "My Shop";
  }

  if ($("standee-shop-meta")) {
    $("standee-shop-meta").textContent =
      "Scan to browse catalog & order";
  }

  // Generate QR from THIS shop's URL
  if ($("share-qr-container")) {
    SIT_BILL.renderQrCode(
      $("share-qr-container"),
      storefrontUrl
    );
  }
}
  function renderSettings() {
    const profile = SIT_DATA.getStoreProfile();
    if ($("settings-shop-name")) $("settings-shop-name").value = profile.shopName || "";
    if ($("settings-owner-name")) $("settings-owner-name").value = profile.ownerName || "";
    if ($("settings-phone")) $("settings-phone").value = profile.phone || "";
    if ($("settings-address")) $("settings-address").value = profile.address || "";
    if ($("settings-upi-id")) $("settings-upi-id").value = profile.upiId || "";
  }

  function renderAll() {
    renderDashboard();
    renderOrders();
    renderProducts();
    renderCustomers();
    renderSales();
    renderBills();
    renderMyShop();
    renderSettings();
  }

  function bindEvents() {
    // Auth
    $("tab-login")?.addEventListener("click", () => {
      $("tab-login").classList.add("active");
      $("tab-signup").classList.remove("active");
      $("owner-login-form").hidden = false;
      $("owner-signup-form").hidden = true;
    });

    $("tab-signup")?.addEventListener("click", () => {
      $("tab-signup").classList.add("active");
      $("tab-login").classList.remove("active");
      $("owner-signup-form").hidden = false;
      $("owner-login-form").hidden = true;
    });

    // Password visibility toggle
$("btn-toggle-login-password")?.addEventListener("click", () => {
  const passwordInput = $("login-password");
  const toggleBtn = $("btn-toggle-login-password");

  if (!passwordInput || !toggleBtn) return;

  const isHidden = passwordInput.type === "password";

  passwordInput.type = isHidden ? "text" : "password";

  toggleBtn.setAttribute(
    "aria-label",
    isHidden ? "Hide password" : "Show password"
  );

  toggleBtn.innerHTML = `
    <i data-lucide="${isHidden ? "eye-off" : "eye"}"></i>
  `;

  if (window.lucide) {
    lucide.createIcons();
  }
});

  $("owner-login-form")?.addEventListener("submit", (e) => {
  e.preventDefault();

  const identifier = $("login-email").value.trim();
  const password = $("login-password").value;

  const result = SIT_DATA.authenticateOwner(identifier, password);

  if (!result.success) {
    SIT_APP?.showToast?.(result.message, "error");
    return;
  }

  SIT_DATA.saveOwnerAuth({
    isLoggedIn: true,
    email: result.shop.email,
    shopId: result.shop.shopId
  });

  SIT_APP?.showToast?.("✓ Logged into Dashboard", "success");
  checkAuth();
});

    $("btn-quick-demo-login")?.addEventListener("click", () => {
      SIT_DATA.saveOwnerAuth({ isLoggedIn: true, email: "aditya@sitmart.com" });
      SIT_APP?.showToast?.("✓ Logged in as Demo Owner", "success");
      checkAuth();
    });

$("owner-signup-form")?.addEventListener("submit", (e) => {
  e.preventDefault();

  const ownerName = $("signup-owner-name").value.trim();
  const shopName = $("signup-business-name").value.trim();
  const phone = $("signup-phone").value.trim();
  const email = $("signup-email").value.trim();
  const password = $("signup-password").value;
  const address = $("signup-address").value.trim();

  const result = SIT_DATA.createShopAccount({
    ownerName,
    shopName,
    phone,
    email,
    password,
    address
  });

  if (!result.success) {
    SIT_APP?.showToast?.(result.message, "error");
    return;
  }

  SIT_DATA.saveOwnerAuth({
    isLoggedIn: true,
    email: result.shop.email,
    shopId: result.shop.shopId
  });

  SIT_APP?.showToast?.(
    `✓ ${result.shop.shopName} account created`,
    "success"
  );

  checkAuth();
});

    $("btn-owner-logout")?.addEventListener("click", () => {
      SIT_DATA.saveOwnerAuth({ isLoggedIn: false, email: "" });
      checkAuth();
    });
    $("btn-mobile-logout")?.addEventListener("click", () => {
      SIT_DATA.saveOwnerAuth({ isLoggedIn: false, email: "" });
      checkAuth();
    });

    // Nav
    document.querySelectorAll("[data-owner-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.ownerView));
    });

    // Orders Filter
    document.querySelectorAll("[data-order-filter]").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("[data-order-filter]").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        activeOrderFilter = tab.dataset.orderFilter;
        renderOrders();
      });
    });

    // Manual Order Form
    document.querySelectorAll("input[name='customer-mode']").forEach((radio) => {
      radio.addEventListener("change", (e) => {
        const isNew = e.target.value === "new";
        $("group-existing-customer").hidden = isNew;
        $("group-new-customer").hidden = !isNew;
        $("selected-customer-summary").hidden = true;
      });
    });

    $("select-customer")?.addEventListener("change", (e) => {
      const custId = Number(e.target.value);
      const summaryBox = $("selected-customer-summary");
      if (!custId) {
        summaryBox.hidden = true;
        return;
      }
      const cust = SIT_DATA.getCustomers().find((c) => c.id === custId);
      if (cust) {
        summaryBox.hidden = false;
        $("summary-cust-name").textContent = cust.name;
        $("summary-cust-phone").textContent = `Phone: ${cust.phone}`;
        $("summary-cust-addr").textContent = `Address: ${cust.address}`;
      }
    });

    $("btn-add-item-row")?.addEventListener("click", () => {
  manualOrderRows.push({
    id: Date.now(),
    productId: null,
    quantity: 1
  });

  renderManualOrderItemsTable();
  updateManualOrderSummary();
});

    $("manual-order-form")?.addEventListener("submit", handleManualOrderSubmit);

    // Products
    $("btn-open-add-product")?.addEventListener("click", openAddProductModal);
    $("btn-close-product-modal")?.addEventListener("click", () => $("product-modal").hidden = true);
    $("btn-cancel-product-modal")?.addEventListener("click", () => $("product-modal").hidden = true);
    $("product-modal-form")?.addEventListener("submit", handleProductModalSubmit);
    $("product-search-input")?.addEventListener("input", renderProducts);

    // Customers
    $("btn-open-add-customer")?.addEventListener("click", () => $("customer-modal").hidden = false);
    $("btn-close-customer-modal")?.addEventListener("click", () => $("customer-modal").hidden = true);
    $("btn-cancel-customer-modal")?.addEventListener("click", () => $("customer-modal").hidden = true);
    $("customer-modal-form")?.addEventListener("submit", handleCustomerModalSubmit);
    $("customer-search-input")?.addEventListener("input", renderCustomers);

    // Sales filter
    document.querySelectorAll("[data-sales-filter]").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("[data-sales-filter]").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        activeSalesFilter = tab.dataset.salesFilter;
        renderSales();
      });
    });

    // Share & Settings
    $("btn-copy-shop-link")?.addEventListener("click", () => {
      const inp = $("share-shop-url-input");
      inp.select();
      navigator.clipboard.writeText(inp.value).then(() => {
        SIT_APP?.showToast?.("✓ Store link copied!", "success");
      });
    });

    $("btn-whatsapp-share")?.addEventListener("click", () => {
      const profile = SIT_DATA.getStoreProfile();
      const url = $("share-shop-url-input").value;
      const text = `Order fresh products directly from *${profile.shopName}*: ${url}`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
    });

    $("btn-print-qr")?.addEventListener("click", () => window.print());



    // Bills & Invoices Listeners
    $("bills-search-input")?.addEventListener("input", renderBills);
    $("bills-status-filter")?.addEventListener("change", renderBills);
    $("store-settings-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const profile = {
        shopName: $("settings-shop-name").value.trim(),
        ownerName: $("settings-owner-name").value.trim(),
        phone: $("settings-phone").value.trim(),
        address: $("settings-address").value.trim(),
        upiId: $("settings-upi-id").value.trim(),
        currency: "₹"
      };
      SIT_DATA.saveStoreProfile(profile);
      SIT_APP?.showToast?.("✓ Settings saved.", "success");
      renderDashboard();
    });

    $("btn-settings-reset")?.addEventListener("click", () => {
      if (confirm("Reset to fresh default sample data?")) {
        SIT_DATA.resetAllDemoData();
        SIT_APP?.showToast?.("✓ Demo data reset.", "success");
        renderAll();
      }
    });

    window.addEventListener("sit:data-sync", () => {
      renderAll();
    });
  }

  function init() {
    bindEvents();
    checkAuth();
  }

  return {
    init,
    renderAll,
    switchView
  };
})();
