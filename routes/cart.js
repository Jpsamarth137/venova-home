const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');

// @route   GET /api/cart
// @desc    Get current user's populated cart
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('cart.productId');
    return res.status(200).json({
      success: true,
      cart: user.cart
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching your cart.',
      error: error.message
    });
  }
});

// @route   POST /api/cart
// @desc    Add product to cart or update its quantity
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const { productId, quantity = 1, setQuantity = false } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, message: 'Please provide a product ID.' });
    }

    if (!productId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format.' });
    }

    // Verify product exists in db
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found in our catalog.' });
    }

    const user = await User.findById(req.user.id);
    
    // Find index of item if already in user's cart
    const itemIndex = user.cart.findIndex(item => item.productId.toString() === productId);

    if (itemIndex > -1) {
      if (setQuantity) {
        user.cart[itemIndex].quantity = Math.max(1, parseInt(quantity));
      } else {
        user.cart[itemIndex].quantity += parseInt(quantity);
      }
    } else {
      user.cart.push({
        productId,
        quantity: Math.max(1, parseInt(quantity))
      });
    }

    await user.save();
    
    // Populate product details for client sync
    const populatedUser = await User.findById(user._id).populate('cart.productId');

    return res.status(200).json({
      success: true,
      message: 'Cart synchronized successfully.',
      cart: populatedUser.cart
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while modifying cart.',
      error: error.message
    });
  }
});

// @route   DELETE /api/cart/:productId
// @desc    Remove an item completely from user's cart
// @access  Private
router.delete('/:productId', auth, async (req, res) => {
  try {
    const productId = req.params.productId;

    if (!productId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format.' });
    }

    const user = await User.findById(req.user.id);
    
    // Filter out target item
    user.cart = user.cart.filter(item => item.productId.toString() !== productId);
    
    await user.save();

    // Populate for client response
    const populatedUser = await User.findById(user._id).populate('cart.productId');

    return res.status(200).json({
      success: true,
      message: 'Item removed from your cart.',
      cart: populatedUser.cart
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting item from cart.',
      error: error.message
    });
  }
});

module.exports = router;
