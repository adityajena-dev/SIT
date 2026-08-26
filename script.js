/* -----------------------------
   LOCALSTORAGE KEYS
----------------------------- */

const STORAGE_KEY_PRODUCTS = "sit_products";
const STORAGE_KEY_ORDERS = "sit_orders";
const STORAGE_KEY_NEXT_PRODUCT_ID = "sit_next_product_id";
const STORAGE_KEY_NEXT_ORDER_ID = "sit_next_order_id";

/* -----------------------------
   DOM ELEMENTS & HELPERS
----------------------------- */

const $ = (id) => document.getElementById(id);

const views = document.querySelectorAll(".view");
const productForm = $("product-form");
const orderForm = $("order-form");
const orderProduct = $("order-product");

function msg(element, text, error = false, success = false) {
  element.hidden = false;
  element.textContent = text;

  element.classList.toggle("error", error);
  element.classList.toggle("success", success);
}

function hide(element) {
  element.hidden = true;
  element.textContent = "";
  element.className = "message";
}

/* -----------------------------
   PAGE NAVIGATION
----------------------------- */

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    const targetView = button.dataset.view;

    views.forEach((view) => {
      view.hidden = view.id !== targetView;
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });
});

/* -----------------------------
   LOCALSTORAGE DATA LAYER
----------------------------- */

function getProducts() {
  try {
    const data = localStorage.getItem(STORAGE_KEY_PRODUCTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error reading products from localStorage:", error);
    return [];
  }
}

function saveProducts(products) {
  try {
    localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products));
  } catch (error) {
    console.error("Error saving products to localStorage:", error);
  }
}

function getNextProductId() {
  const products = getProducts();
  const maxId = products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0);
  const raw = localStorage.getItem(STORAGE_KEY_NEXT_PRODUCT_ID);
  let nextId = raw ? parseInt(raw, 10) : maxId + 1;

  if (isNaN(nextId) || nextId <= maxId) {
    nextId = maxId + 1;
  }

  localStorage.setItem(STORAGE_KEY_NEXT_PRODUCT_ID, String(nextId + 1));
  return nextId;
}

function getOrders() {
  try {
    const data = localStorage.getItem(STORAGE_KEY_ORDERS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error reading orders from localStorage:", error);
    return [];
  }
}

function saveOrders(orders) {
  try {
    localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
  } catch (error) {
    console.error("Error saving orders to localStorage:", error);
  }
}

function getNextOrderId() {
  const orders = getOrders();
  const maxId = orders.reduce((max, o) => Math.max(max, Number(o.id) || 0), 0);
  const raw = localStorage.getItem(STORAGE_KEY_NEXT_ORDER_ID);
  let nextId = raw ? parseInt(raw, 10) : maxId + 1;

  if (isNaN(nextId) || nextId <= maxId) {
    nextId = maxId + 1;
  }

  localStorage.setItem(STORAGE_KEY_NEXT_ORDER_ID, String(nextId + 1));
  return nextId;
}

/* -----------------------------
   PRODUCTS BUSINESS LOGIC
----------------------------- */

function addProduct(name, price) {
  const trimmedName = String(name || "").trim();

  if (!trimmedName) {
    throw new Error("Product name is required.");
  }

  const parsedPrice = Number(price);

  if (
    price === "" ||
    price === null ||
    price === undefined ||
    isNaN(parsedPrice) ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {
    throw new Error("A valid product price is required.");
  }

  const products = getProducts();

  const newProduct = {
    id: getNextProductId(),
    name: trimmedName,
    price: parsedPrice
  };

  products.push(newProduct);
  saveProducts(products);
  loadProducts();

  return newProduct;
}

function updateProductPrice(id, price) {
  const productId = Number(id);
  const parsedPrice = Number(price);

  if (
    price === "" ||
    price === null ||
    price === undefined ||
    isNaN(parsedPrice) ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {
    throw new Error("A valid product price is required.");
  }

  const products = getProducts();
  const product = products.find((item) => Number(item.id) === productId);

  if (!product) {
    throw new Error("Product not found.");
  }

  product.price = parsedPrice;
  saveProducts(products);
  loadProducts();

  return product;
}

/* -----------------------------
   ORDERS BUSINESS LOGIC
----------------------------- */

function createOrder(customerName, productId, quantity) {
  const trimmedName = String(customerName || "").trim();

  if (!trimmedName) {
    throw new Error("Customer name is required.");
  }

  const parsedProductId = Number(productId);

  if (!parsedProductId || !Number.isInteger(parsedProductId)) {
    throw new Error("Please select a valid product.");
  }

  const products = getProducts();
  const product = products.find((item) => Number(item.id) === parsedProductId);

  if (!product) {
    throw new Error("Selected product does not exist.");
  }

  const parsedQuantity = Number(quantity);

  if (
    quantity === "" ||
    quantity === null ||
    quantity === undefined ||
    isNaN(parsedQuantity) ||
    !Number.isInteger(parsedQuantity) ||
    parsedQuantity <= 0
  ) {
    throw new Error("Quantity must be a positive whole number.");
  }

  const totalPrice = Number((product.price * parsedQuantity).toFixed(2));
  const orders = getOrders();

  const newOrder = {
    id: getNextOrderId(),
    customerName: trimmedName,
    productId: product.id,
    productName: product.name,
    quantity: parsedQuantity,
    totalPrice: totalPrice,
    status: "pending",
    createdAt: new Date().toISOString(),
    completedAt: null
  };

  orders.push(newOrder);
  saveOrders(orders);
  loadOrders();

  return newOrder;
}

function completeOrder(orderId) {
  const parsedId = Number(orderId);
  const orders = getOrders();
  const order = orders.find((item) => Number(item.id) === parsedId);

  if (!order) {
    throw new Error("Order not found.");
  }

  order.status = "completed";
  order.completedAt = new Date().toISOString();

  saveOrders(orders);
  loadOrders();

  return order;
}

/* -----------------------------
   PRODUCT DROPDOWN
----------------------------- */

function productOptions(products) {
  const selected = orderProduct.value;

  orderProduct.innerHTML = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = products.length
    ? "Select a product"
    : "No products available";

  orderProduct.appendChild(defaultOption);

  products.forEach((product) => {
    const option = new Option(
      `${product.name} (${Number(product.price).toFixed(2)})`,
      product.id
    );

    if (String(product.id) === selected) {
      option.selected = true;
    }

    orderProduct.appendChild(option);
  });

  orderProduct.disabled = !products.length;
}

/* -----------------------------
   RENDER PRODUCTS
----------------------------- */

function renderProducts(products) {
  const list = $("products-list");
  const message = $("products-message");

  list.innerHTML = "";

  if (!products.length) {
    list.hidden = true;
    msg(message, "No products yet. Add your first product.");
    return;
  }

  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "item";

    card.innerHTML = `
      <strong>${product.name}</strong>

      <div class="price-edit">
        <input
          aria-label="Price for ${product.name}"
          type="number"
          min="0"
          step="0.01"
          value="${Number(product.price).toFixed(2)}"
        >

        <button type="button">
          Update price
        </button>
      </div>
    `;

    const input = card.querySelector("input");
    const button = card.querySelector("button");

    button.addEventListener("click", () => {
      try {
        updateProductPrice(product.id, input.value);
        msg(
          $("products-message"),
          "Price updated.",
          false,
          true
        );
      } catch (error) {
        msg(
          $("products-message"),
          error.message || "Could not update price.",
          true
        );
      }
    });

    list.appendChild(card);
  });

  hide(message);
  list.hidden = false;
}

function loadProducts() {
  const products = getProducts();
  renderProducts(products);
  productOptions(products);
}

/* -----------------------------
   RENDER ORDERS
----------------------------- */

function orderCard(order, pending) {
  const card = document.createElement("article");
  card.className = "item order";

  card.innerHTML = `
    <div class="row">
      <strong>${order.customerName}</strong>
      <span>Order #${order.id}</span>
    </div>

    <p>
      ${order.productName} × ${order.quantity}
    </p>

    <strong class="total">
      Total ${Number(order.totalPrice).toFixed(2)}
    </strong>
  `;

  if (pending) {
    const button = document.createElement("button");
    button.textContent = "✓ Completed";
    button.className = "complete";

    button.addEventListener("click", () => {
      try {
        completeOrder(order.id);
      } catch (error) {
        msg(
          $("pending-message"),
          error.message || "Could not complete order.",
          true
        );
      }
    });

    card.appendChild(button);
  }

  return card;
}

function renderOrderList(
  orders,
  listId,
  messageId,
  emptyMessage,
  pending
) {
  const list = $(listId);
  const message = $(messageId);

  list.innerHTML = "";

  if (!orders.length) {
    list.hidden = true;
    msg(message, emptyMessage);
    return;
  }

  [...orders]
    .reverse()
    .forEach((order) => {
      list.appendChild(orderCard(order, pending));
    });

  hide(message);
  list.hidden = false;
}

function renderOrders(orders) {
  const pending = orders.filter(
    (order) => order.status !== "completed"
  );

  const completed = orders.filter(
    (order) => order.status === "completed"
  );

  $("pending-action-label").textContent =
    `⏳ REMAINING ORDERS (${pending.length})`;

  renderOrderList(
    pending,
    "pending-list",
    "pending-message",
    "No remaining orders.",
    true
  );

  renderOrderList(
    completed,
    "completed-list",
    "completed-message",
    "No completed sales yet.",
    false
  );
}

function loadOrders() {
  const orders = getOrders();
  renderOrders(orders);
}

/* -----------------------------
   FORM SUBMISSION LISTENERS
----------------------------- */

productForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(productForm);
  const name = String(formData.get("name") || "").trim();
  const price = formData.get("price");

  try {
    addProduct(name, price);
    productForm.reset();
    msg(
      $("form-message"),
      "Product added.",
      false,
      true
    );
  } catch (error) {
    msg(
      $("form-message"),
      error.message || "Could not add product.",
      true
    );
  }
});

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(orderForm);
  const customerName = String(formData.get("customerName") || "").trim();
  const productId = formData.get("productId");
  const quantity = formData.get("quantity");

  try {
    const createdOrder = createOrder(customerName, productId, quantity);
    orderForm.reset();
    msg(
      $("order-form-message"),
      `Order #${createdOrder.id} added to Remaining Orders.`,
      false,
      true
    );
  } catch (error) {
    msg(
      $("order-form-message"),
      error.message || "Could not create order.",
      true
    );
  }
});

/* -----------------------------
   START APP
----------------------------- */

loadProducts();
loadOrders();