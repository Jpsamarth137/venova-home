const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required.'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Product description is required.'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Product price is required.'],
    min: [0, 'Price must be a non-negative number.']
  },
  category: {
    type: String,
    required: [true, 'Product category is required.'],
    trim: true
  },
  image: {
    type: String,
    required: [true, 'Product image URL is required.']
  },
  stock: {
    type: Number,
    required: [true, 'Product stock is required.'],
    min: [0, 'Stock cannot be less than 0.'],
    default: 10
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Product', productSchema);
