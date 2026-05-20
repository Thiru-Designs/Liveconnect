const router = require('express').Router();
const authMiddleware = require('../middleware/auth.middleware');
const prisma = require('../config/prisma');

// Get current user profile
router.get('/me', authMiddleware, async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user.id,
      email: req.user.email,
      phone: req.user.phone,
      displayName: req.user.displayName,
      gender: req.user.gender,
      dateOfBirth: req.user.dateOfBirth,
      age: req.user.age,
      bio: req.user.bio,
      country: req.user.country,
      profilePhoto: req.user.profilePhoto,
      coinBalance: req.user.coinBalance,
      createdAt: req.user.createdAt,
    },
  });
});

// Update profile (gender and dateOfBirth cannot be changed)
router.put('/me', authMiddleware, async (req, res) => {
  try {
    const {
      displayName,
      bio,
      age,
      country,
      profilePhoto,
    } = req.body;

    const updatedUser = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data: {
        displayName,
        bio,
        age,
        country,
        profilePhoto,
      },
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        displayName: updatedUser.displayName,
        gender: updatedUser.gender,
        dateOfBirth: updatedUser.dateOfBirth,
        age: updatedUser.age,
        bio: updatedUser.bio,
        country: updatedUser.country,
        profilePhoto: updatedUser.profilePhoto,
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

// Discover other users
router.get('/discover', authMiddleware, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        id: {
          not: req.user.id,
        },
      },
      select: {
        id: true,
        displayName: true,
        gender: true,
        age: true,
        bio: true,
        country: true,
        profilePhoto: true,
        createdAt: true,
      },
      take: 20,
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Random match
router.get('/random-match', authMiddleware, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        id: {
          not: req.user.id,
        },
      },
      select: {
        id: true,
        displayName: true,
        gender: true,
        age: true,
        bio: true,
        country: true,
        profilePhoto: true,
      },
    });

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No users available for matching',
      });
    }

    const randomIndex = Math.floor(Math.random() * users.length);
    const matchedUser = users[randomIndex];

    res.json({
      success: true,
      matchedUser,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;