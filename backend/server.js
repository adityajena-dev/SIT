const express = require("express");

const app = express();

const PORT = 3000;


// ===============================
// MIDDLEWARE
// ===============================

app.use(express.json());


app.use((req, res, next) => {

  res.setHeader(
    "Access-Control-Allow-Origin",
    "*"
  );

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type"
  );


  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }


  next();

});


// ===============================
// IN-MEMORY DATA
// ===============================

const products = [];

let nextProductId = 1;


const orders = [];

let nextOrderId = 1;


// ===============================
// HEALTH
// ===============================

app.get("/api/health", (req, res) => {

  res.json({
    status: "ok",
    message: "SIT server is running"
  });

});


// ===============================
// PRODUCTS
// ===============================

// GET products

app.get("/api/products", (req, res) => {

  res.json(products);

});


// POST product

app.post("/api/products", (req, res) => {

  const {
    name,
    price
  } = req.body || {};


  if (
    !name ||
    typeof name !== "string" ||
    !name.trim()
  ) {

    return res.status(400).json({
      error: "Product name is required"
    });

  }


  const parsedPrice = Number(price);


  if (
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {

    return res.status(400).json({
      error: "A valid product price is required"
    });

  }


  const product = {

    id: nextProductId++,

    name: name.trim(),

    price: parsedPrice

  };


  products.push(product);


  res.status(201).json(product);

});


// PATCH product price

app.patch("/api/products/:id", (req, res) => {

  const productId =
    Number(req.params.id);

  const parsedPrice =
    Number(req.body?.price);


  if (
    !Number.isInteger(productId) ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {

    return res.status(400).json({
      error: "A valid product price is required"
    });

  }


  const product =
    products.find(
      (item) => item.id === productId
    );


  if (!product) {

    return res.status(404).json({
      error: "Product not found"
    });

  }


  product.price = parsedPrice;


  res.json(product);

});


// ===============================
// ORDERS
// ===============================

// GET orders

app.get("/api/orders", (req, res) => {

  res.json(orders);

});


// POST order

app.post("/api/orders", (req, res) => {

  const {
    customerName,
    productId,
    quantity
  } = req.body || {};


  const parsedProductId =
    Number(productId);

  const parsedQuantity =
    Number(quantity);


  // Customer validation

  if (
    !customerName ||
    typeof customerName !== "string" ||
    !customerName.trim()
  ) {

    return res.status(400).json({
      error: "Customer name is required"
    });

  }


  // Product validation

  if (
    !Number.isInteger(parsedProductId)
  ) {

    return res.status(400).json({
      error: "A valid product is required"
    });

  }


  const product =
    products.find(
      (item) => item.id === parsedProductId
    );


  if (!product) {

    return res.status(400).json({
      error: "Selected product does not exist"
    });

  }


  // Quantity validation

  if (
    !Number.isInteger(parsedQuantity) ||
    parsedQuantity <= 0
  ) {

    return res.status(400).json({
      error:
        "Quantity must be a positive whole number"
    });

  }


  // Calculate total

  const totalPrice =
    product.price * parsedQuantity;


  // Create order

  const order = {

    id: nextOrderId++,

    customerName:
      customerName.trim(),

    productId:
      product.id,

    productName:
      product.name,

    quantity:
      parsedQuantity,

    totalPrice,

    status:
      "pending"

  };


  orders.push(order);


  res.status(201).json(order);

});


// PATCH order status

app.patch(
  "/api/orders/:id/status",
  (req, res) => {

    const orderId =
      Number(req.params.id);

    const {
      status
    } = req.body || {};


    if (status !== "completed") {

      return res.status(400).json({
        error:
          "Order status can only be set to completed"
      });

    }


    const order =
      orders.find(
        (item) => item.id === orderId
      );


    if (!order) {

      return res.status(404).json({
        error: "Order not found"
      });

    }


    order.status = "completed";


    res.json(order);

  }
);


// ===============================
// START SERVER
// ===============================

app.listen(
  PORT,
  () => {

    console.log(
      `SIT server listening on port ${PORT}`
    );

  }
);