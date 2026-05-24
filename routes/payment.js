const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');

// Initialize Razorpay SDK using environment credentials
// If keys are missing, we fall back to dummy credentials to prevent crashes on startup
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_fallbackKey123',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'fallbackSecret123'
});

// Exchange rate mapping: 1 USD = 80 INR (Razorpay test keys require INR for seamless card parsing)
const USD_TO_INR_RATE = 80;

// @route   POST /api/payment/create-order
// @desc    Initiate a transaction order with Razorpay in INR (converted from USD)
// @access  Private
router.post('/create-order', auth, async (req, res) => {
  try {
    const { amount } = req.body; // Total price in USD

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid payment amount specified.' });
    }

    // Convert USD to INR and then to paise (cents)
    const amountInINR = Math.round(amount * USD_TO_INR_RATE);
    const amountInPaise = amountInINR * 100;

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_order_${Date.now()}`
    };

    // Create Razorpay order
    razorpay.orders.create(options, (err, order) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Razorpay order creation failed.',
          error: err.message
        });
      }

      return res.status(200).json({
        success: true,
        order_id: order.id,
        amount: order.amount,
        key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_fallbackKey123'
      });
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error encountered during payment initiation.',
      error: error.message
    });
  }
});

// @route   POST /api/payment/verify
// @desc    Cryptographically verify payment signature, log order, deduct stock, clear cart, send confirmation email
// @access  Private
router.post('/verify', auth, async (req, res) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      address
    } = req.body;

    // Field Validador
    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature || !address) {
      return res.status(400).json({ success: false, message: 'Missing transaction details for validation.' });
    }

    const { street, city, postalCode, country } = address;
    if (!street || !city || !postalCode || !country) {
      return res.status(400).json({ success: false, message: 'Please provide complete shipping address details.' });
    }

    // 1. Signature check using HMAC SHA-256
    const text = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'fallbackSecret123')
      .update(text)
      .digest('hex');

    const isSignatureValid = expectedSignature === razorpay_signature;

    if (!isSignatureValid) {
      return res.status(400).json({ success: false, message: 'Payment signature verification failed. Transaction rejected.' });
    }

    // 2. Fetch User & populate cart details
    const user = await User.findById(req.user.id).populate('cart.productId');
    
    if (!user.cart || user.cart.length === 0) {
      return res.status(400).json({ success: false, message: 'Your shopping cart is empty.' });
    }

    // 3. Double-check stock allocations before completing transaction
    const orderItems = [];
    let totalUSD = 0;

    for (const item of user.cart) {
      const product = item.productId;
      
      if (!product) {
        return res.status(404).json({ success: false, message: 'One of the items in your cart no longer exists in our catalog.' });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Only ${product.stock} items are remaining in inventory.`
        });
      }

      orderItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity
      });

      totalUSD += product.price * item.quantity;
    }

    // 4. Deduct inventory stocks safely
    for (const item of user.cart) {
      const product = await Product.findById(item.productId._id);
      product.stock = Math.max(0, product.stock - item.quantity);
      await product.save();
    }

    // 5. Build Transaction Order document
    const order = new Order({
      userId: user._id,
      items: orderItems,
      totalAmount: totalUSD,
      status: 'paid', // Verified signature ensures transaction completed successfully
      address: { street, city, postalCode, country },
      razorpayPaymentId: razorpay_payment_id,
      razorpayOrderId: razorpay_order_id
    });

    await order.save();

    // 6. Synchronize user cart array back to clean state
    user.cart = [];
    await user.save();

    // 7. Dispatch beautiful styled HTML invoice email to client
    // Captured in try/catch internally in sendEmail to prevent flow crashes
    await sendEmail({
      to: user.email,
      subject: `Order Confirmation — Venova Home Systems (${order._id})`,
      userName: user.name,
      orderId: order._id,
      items: orderItems,
      totalAmount: totalUSD,
      address: { street, city, postalCode, country }
    });

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully and order has been logged.',
      orderId: order._id
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error encountered during payment verification.',
      error: error.message
    });
  }
});

module.exports = router;
