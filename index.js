const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Product = require('./models/Product');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const paymentRoutes = require('./routes/payment');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS allowing credentials and client integrations
app.use(cors({
  origin: '*', // Allows integration from dynamic frontend client origins
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser middleware
app.use(express.json());

// Database connection
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/venova';
mongoose.connect(mongoUri)
  .then(() => {
    console.log('[MDB Success]: Connected to MongoDB database database.');
    seedProductsCatalog(); // Trigger seeder checks on successful boot
  })
  .catch(err => {
    console.error(`[MDB Failed]: Mongoose connection could not be established: ${err.message}`);
    console.log('[Warning]: Running server with standard fallback mocks...');
  });

// Mount modular routing APIs
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/payment', paymentRoutes);

// Root greeting endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    brand: 'Venova Home Systems',
    message: 'Welcome to the luxury interior design storefront API.'
  });
});

// Port listener
app.listen(PORT, () => {
  console.log(`[Server Success]: Venova Home API running in port ${PORT}`);
});

// seeder helper routine to load initial 6 products
async function seedProductsCatalog() {
  try {
    const totalProducts = await Product.countDocuments();
    if (totalProducts > 0) {
      console.log('[Seeder Bypass]: Product collection already initialized with items.');
      return;
    }

    const initialSignatureProducts = [
      {
        name: 'Aurelia Lounge Chair',
        description: 'Terracotta luxury wool upholstery built with organic oak structures.',
        price: 850,
        category: 'Living Room',
        image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?q=80&w=600&auto=format&fit=crop',
        stock: 12
      },
      {
        name: 'Svelta Closet System',
        description: 'Bespoke fluted glass panels and premium bronze wardrobe accents.',
        price: 2450,
        category: 'Wardrobes & Closets',
        image: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?q=80&w=600&auto=format&fit=crop',
        stock: 8
      },
      {
        name: 'Lineas Oak Sideboard',
        description: 'Handcrafted tactile ribbed doors concealing expansive storage chambers.',
        price: 1890,
        category: 'Living Room',
        image: 'https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?q=80&w=600&auto=format&fit=crop',
        stock: 15
      },
      {
        name: 'Talia Travertine Table',
        description: 'Architectural organic statement piece shaped from honed Italian stone.',
        price: 1200,
        category: 'Living Room',
        image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=600&auto=format&fit=crop',
        stock: 10
      },
      {
        name: 'Oasis Bouclé Sofa',
        description: 'Organic crescent-shaped design upholstered in a dense luxury ivory bouclé.',
        price: 3600,
        category: 'Living Room',
        image: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?q=80&w=600&auto=format&fit=crop',
        stock: 5
      },
      {
        name: 'Aris Fluted Nightstand',
        description: 'A compact nightstand featuring a hand-carved drawer face and brass finishes.',
        price: 620,
        category: 'Bedroom',
        image: 'https://images.unsplash.com/photo-1532372320572-cda25653a26d?q=80&w=600&auto=format&fit=crop',
        stock: 20
      }
    ];

    await Product.insertMany(initialSignatureProducts);
    console.log('[Seeder Completed]: Successfully initialized product catalog with 6 signature masterworks.');
    
  } catch (error) {
    console.error(`[Seeder Failed]: Encountered error while seeding products: ${error.message}`);
  }
}
