const authRoutes = require('./routes/auth.routes');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const prisma = require('./config/prisma');
const app = express();
const userRoutes = require('./routes/user.routes');
const walletRoutes = require('./routes/wallet.routes');
const messageRoutes = require('./routes/message.routes');
// Security middleware
app.use(helmet());
app.use(cors());

// Body parser
app.use(express.json());

// Rate limiting
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000,
  })
);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'LiveConnect API is running',
  });
});

// Database connection test route
app.get('/api/test-db', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: 'Database connection successful',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed',
      error: error.message,
    });
  }
});
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/messages', messageRoutes);
module.exports = app;
