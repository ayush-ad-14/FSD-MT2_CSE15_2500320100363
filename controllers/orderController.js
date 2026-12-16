const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');

// @desc    Place a new order
// @route   POST /api/orders
// Note: Accepts { userName, products: [{ productId, quantity }] }
//       OR just { userName } to automatically place an order from the user's cart.
const placeOrder = async (req, res, next) => {
  try {
    const { userName, products } = req.body;

    if (!userName || !userName.trim()) {
      return res.status(400).json({ message: 'userName is required' });
    }

    let requestedItems = products;
    let orderedFromCart = false;

    // If products array is not provided, fall back to the user's cart
    if (!requestedItems || requestedItems.length === 0) {
      const cartItems = await Cart.find({ userName: userName.trim() });
      if (cartItems.length === 0) {
        return res.status(400).json({
          message: 'No products provided and user cart is empty',
        });
      }
      requestedItems = cartItems.map((item) => ({
        productId: item.productId.toString(),
        quantity: item.quantity,
      }));
      orderedFromCart = true;
    }

    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return res.status(400).json({
        message: 'products must be a non-empty array of { productId, quantity }',
      });
    }

    // Aggregate quantities in case the same productId appears multiple times
    const aggregatedMap = new Map();
    for (const item of requestedItems) {
      if (!item.productId || !mongoose.Types.ObjectId.isValid(item.productId)) {
        return res.status(400).json({
          message: `Invalid or missing productId: ${item.productId}`,
        });
      }

      if (
        typeof item.quantity !== 'number' ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return res.status(400).json({
          message: 'Each product quantity must be an integer greater than zero',
        });
      }

      const key = item.productId.toString();
      aggregatedMap.set(key, (aggregatedMap.get(key) || 0) + item.quantity);
    }

    // Verify existence, stock availability, and calculate totalAmount dynamically
    const orderProducts = [];
    const productsToUpdate = [];
    let totalAmount = 0;

    for (const [productId, quantity] of aggregatedMap.entries()) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          message: `Product not found with ID: ${productId}`,
        });
      }

      if (product.stock < quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.productName}". Available: ${product.stock}, Requested: ${quantity}`,
        });
      }

      totalAmount += product.price * quantity;
      orderProducts.push({
        productId: product._id,
        productName: product.productName,
        price: product.price,
        quantity,
      });

      productsToUpdate.push({ product, quantity });
    }

    // Create the order with default status "Placed"
    const order = await Order.create({
      userName: userName.trim(),
      products: orderProducts,
      totalAmount,
      orderStatus: 'Placed',
    });

    // Deduct stock after successful order creation
    for (const { product, quantity } of productsToUpdate) {
      product.stock -= quantity;
      await product.save();
    }

    // Clear user's cart if the order was placed from cart
    if (orderedFromCart) {
      await Cart.deleteMany({ userName: userName.trim() });
    }

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

// @desc    Retrieve all orders
// @route   GET /api/orders
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('products.productId')
      .sort({ orderDate: -1 });
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
};

// @desc    Retrieve order by ID
// @route   GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid order ID format' });
    }

    const order = await Order.findById(id).populate('products.productId');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (Shipped or Delivered)
// @route   PUT /api/orders/:id/status
const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid order ID format' });
    }

    const allowedUpdates = ['Shipped', 'Delivered'];
    if (!orderStatus || !allowedUpdates.includes(orderStatus)) {
      return res.status(400).json({
        message: 'Invalid orderStatus. Allowed updates are "Shipped" or "Delivered"',
      });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.orderStatus = orderStatus;
    await order.save();

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
