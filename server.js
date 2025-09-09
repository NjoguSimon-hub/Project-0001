const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const { sequelize, Ticket } = require('./models');
const chatRoutes = require("./routes/chatRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const authRoutes = require("./routes/authRoutes");
const rateLimit = require('express-rate-limit');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { 
  cors: { 
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  } 
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', generalLimiter);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/analytics", analyticsRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// SQLite database initialization
const initDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ SQLite database connected');
    
    // Sync database (create tables if they don't exist)
    await sequelize.sync({ alter: true });
    console.log('✅ Database tables synchronized');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
};

initDatabase();

// WebSocket connection handling
io.on("connection", (socket) => {
  console.log("🔌 User connected:", socket.id);
  
  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
  });
  
  socket.on('send-message', async (data) => {
    try {
      io.to(data.roomId).emit('new-message', data);
    } catch (error) {
      console.error('Socket message error:', error);
    }
  });
  
  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

// Auto-close stale tickets (7 days inactivity)
const autoCloseTickets = async () => {
  try {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [affectedCount] = await Ticket.update(
      { status: 'closed' },
      { 
        where: { 
          status: { [require('sequelize').Op.ne]: 'closed' },
          updatedAt: { [require('sequelize').Op.lt]: cutoff }
        }
      }
    );
    if (affectedCount > 0) {
      console.log(`⏳ Auto-closed ${affectedCount} stale tickets`);
    }
  } catch (error) {
    console.error('Error auto-closing tickets:', error);
  }
};

// Run auto-close every 24 hours
setInterval(autoCloseTickets, 24 * 60 * 60 * 1000);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(async () => {
    await sequelize.close();
    console.log('Database connection closed');
    process.exit(0);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

// Export io for use in routes
module.exports = { io };
