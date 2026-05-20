require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const prisma = require('./config/prisma');
const app = require('./app');

const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

// Store online users
const onlineUsers = new Map();

// Socket authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: {
        id: decoded.userId,
      },
    });

    if (!user) {
      return next(new Error('User not found'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
});

// Socket connection
io.on('connection', (socket) => {
  console.log(`🟢 User connected: ${socket.user.displayName || socket.user.email}`);

  // Mark user online
  onlineUsers.set(socket.user.id, socket.id);

  // Send online users list
  io.emit('online-users', Array.from(onlineUsers.keys()));

  // Send message event
  socket.on('send-message', async ({ receiverId, content }) => {
    try {
      if (!receiverId || !content) return;

      // Save message
      const message = await prisma.message.create({
        data: {
          senderId: socket.user.id,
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

      // Send to sender
      socket.emit('new-message', message);

      // Send to receiver if online
      const receiverSocketId = onlineUsers.get(receiverId);

      if (receiverSocketId) {
        io.to(receiverSocketId).emit('new-message', message);
      }
    } catch (error) {
      socket.emit('socket-error', {
        message: error.message,
      });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`🔴 User disconnected: ${socket.user.displayName || socket.user.email}`);

    onlineUsers.delete(socket.user.id);

    // Update online users list
    io.emit('online-users', Array.from(onlineUsers.keys()));
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});