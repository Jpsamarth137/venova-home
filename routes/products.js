const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

// @route   GET /api/products
// @desc    Retrieve all products, optional filtering by category
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    let queryFilter = {};

    if (category) {
      // Direct exact match
      queryFilter.category = category;
    }

    const products = await Product.find(queryFilter).sort({ createdAt: -1 });
    
    return res.status(200).json({
      success: true,
      count: products.length,
      products
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error encountered while retrieving catalog products.',
      error: error.message
    });
  }
});

// @route   GET /api/products/:id
// @desc    Retrieve a single product by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const productId = req.params.id;

    // Check if ID satisfies basic ObjectId formatting
    if (!productId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID format.' });
    }

    const product = await Product.findById(productId);
    
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found in catalog.' });
    }

    return res.status(200).json({
      success: true,
      product
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error encountered while retrieving single product details.',
      error: error.message
    });
  }
});

module.exports = router;
