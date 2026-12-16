const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// @desc    Add a product to cart
// @route   POST /api/cart
const addToCart = async (req, res, next) => {
  try {
    const { userName, productId, quantity } = req.body;

    if (!userName || !productId || quantity === undefined) {
      return res.status(400).json({
        message: 'userName, productId, and quantity are required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid productId format' });
    }

    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        message: 'Quantity must be an integer greater than zero',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if the item is already in this user's cart
    const existingItem = await Cart.findOne({ userName: userName.trim(), productId });

    if (existingItem) {
      const updatedQuantity = existingItem.quantity + quantity;
      if (updatedQuantity > product.stock) {
        return res.status(400).json({
          message: `Insufficient stock. Available stock: ${product.stock}, requested total: ${updatedQuantity}`,
        });
      }

      existingItem.quantity = updatedQuantity;
      await existingItem.save();
      await existingItem.populate('productId');

      return res.status(200).json({
        message: 'Cart item quantity updated',
        cartItem: existingItem,
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        message: `Insufficient stock. Available stock: ${product.stock}`,
      });
    }

    const cartItem = await Cart.create({
      userName: userName.trim(),
      productId,
      quantity,
    });

    await cartItem.populate('productId');
    res.status(201).json(cartItem);
  } catch (error) {
    next(error);
  }
};

// @desc    Retrieve cart items of a user
// @route   GET /api/cart/:userName
const getCartByUser = async (req, res, next) => {
  try {
    const { userName } = req.params;

    const cartItems = await Cart.find({ userName })
      .populate('productId')
      .sort({ addedAt: -1 });

    res.status(200).json(cartItems);
  } catch (error) {
    next(error);
  }
};

// @desc    Update product quantity in cart
// @route   PUT /api/cart/:id
const updateCartItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid cart item ID format' });
    }

    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        message: 'Quantity must be an integer greater than zero',
      });
    }

    const cartItem = await Cart.findById(id);
    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    const product = await Product.findById(cartItem.productId);
    if (!product) {
      return res.status(404).json({ message: 'Associated product no longer exists' });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        message: `Insufficient stock. Available stock: ${product.stock}`,
      });
    }

    cartItem.quantity = quantity;
    await cartItem.save();
    await cartItem.populate('productId');

    res.status(200).json(cartItem);
  } catch (error) {
    next(error);
  }
};

// @desc    Remove an item from cart
// @route   DELETE /api/cart/:id
const removeCartItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid cart item ID format' });
    }

    const deletedItem = await Cart.findByIdAndDelete(id);
    if (!deletedItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    res.status(200).json({
      message: 'Item removed from cart successfully',
      cartItem: deletedItem,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addToCart,
  getCartByUser,
  updateCartItem,
  removeCartItem,
};
