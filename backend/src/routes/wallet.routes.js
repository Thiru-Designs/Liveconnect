const router = require('express').Router();
const authMiddleware = require('../middleware/auth.middleware');
const prisma = require('../config/prisma');

// Get wallet balance
router.get('/balance', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id,
      },
      select: {
        id: true,
        coinBalance: true,
      },
    });

    res.json({
      success: true,
      wallet: {
        userId: user.id,
        coinBalance: user.coinBalance,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Purchase coins (simulation)
router.post('/purchase', authMiddleware, async (req, res) => {
  try {
    const { coins } = req.body;

    if (!coins || coins <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid coin amount is required',
      });
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data: {
        coinBalance: {
          increment: coins,
        },
      },
    });

    res.json({
      success: true,
      message: `${coins} coins added successfully`,
      wallet: {
        userId: updatedUser.id,
        coinBalance: updatedUser.coinBalance,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Deduct coins
router.post('/deduct', authMiddleware, async (req, res) => {
  try {
    const { coins } = req.body;

    if (!coins || coins <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid coin amount is required',
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id,
      },
    });

    if (user.coinBalance < coins) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient coin balance',
      });
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data: {
        coinBalance: {
          decrement: coins,
        },
      },
    });

    res.json({
      success: true,
      message: `${coins} coins deducted successfully`,
      wallet: {
        userId: updatedUser.id,
        coinBalance: updatedUser.coinBalance,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;