const router = require('express').Router();
const authMiddleware = require('../middleware/auth.middleware');
const prisma = require('../config/prisma');

// Send a message
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const { receiverId, content } = req.body;

    // Validation
    if (!receiverId || !content) {
      return res.status(400).json({
        success: false,
        message: 'receiverId and content are required',
      });
    }

    // Prevent sending message to self
    if (receiverId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot send a message to yourself',
      });
    }

    // Check receiver exists
    const receiver = await prisma.user.findUnique({
      where: {
        id: receiverId,
      },
    });

    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Receiver not found',
      });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        senderId: req.user.id,
        receiverId,
        content,
      },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            profilePhoto: true,
          },
        },
        receiver: {
          select: {
            id: true,
            displayName: true,
            profilePhoto: true,
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get conversation with another user
router.get('/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          {
            senderId: req.user.id,
            receiverId: userId,
          },
          {
            senderId: userId,
            receiverId: req.user.id,
          },
        ],
      },
      orderBy: {
        createdAt: 'asc',
      },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            profilePhoto: true,
          },
        },
        receiver: {
          select: {
            id: true,
            displayName: true,
            profilePhoto: true,
          },
        },
      },
    });

    res.json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});
// Get conversation list
router.get('/conversations/list', authMiddleware, async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: req.user.id },
          { receiverId: req.user.id },
        ],
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            profilePhoto: true,
          },
        },
        receiver: {
          select: {
            id: true,
            displayName: true,
            profilePhoto: true,
          },
        },
      },
    });

    const conversationMap = new Map();

    for (const message of messages) {
      const otherUser =
        message.senderId === req.user.id
          ? message.receiver
          : message.sender;

      if (!conversationMap.has(otherUser.id)) {
        conversationMap.set(otherUser.id, {
          user: otherUser,
          lastMessage: {
            id: message.id,
            content: message.content,
            createdAt: message.createdAt,
            senderId: message.senderId,
          },
        });
      }
    }

    const conversations = Array.from(conversationMap.values());

    res.json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});
module.exports = router;