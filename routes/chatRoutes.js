const express = require("express");
const router = express.Router();
const ChatMessage = require("../models/ChatMessage");
const Ticket = require("../models/Ticket");
const axios = require("axios");

// Validation middleware
const validateMessage = (req, res, next) => {
  const { customerId, text } = req.body;
  
  if (!customerId || !text) {
    return res.status(400).json({ 
      error: 'Customer ID and message text are required' 
    });
  }
  
  if (text.length > 2000) {
    return res.status(400).json({ 
      error: 'Message cannot exceed 2000 characters' 
    });
  }
  
  next();
};

// AI response generator
const generateAIResponse = async (message, ticketHistory = []) => {
  try {
    // Simple keyword-based responses (replace with actual AI service)
    const keywords = {
      'password': 'To reset your password, please visit our password reset page or contact support.',
      'billing': 'For billing inquiries, please provide your account number and I\'ll help you.',
      'refund': 'I understand you\'re looking for a refund. Let me connect you with our billing team.',
      'technical': 'I\'m here to help with technical issues. Can you describe the problem in more detail?',
      'cancel': 'I\'m sorry to hear you want to cancel. Let me connect you with our retention team.',
      'hello': 'Hello! I\'m here to help you today. What can I assist you with?',
      'help': 'I\'m here to help! Please describe your issue and I\'ll do my best to assist you.'
    };
    
    const lowerMessage = message.toLowerCase();
    
    for (const [keyword, response] of Object.entries(keywords)) {
      if (lowerMessage.includes(keyword)) {
        return response;
      }
    }
    
    return 'Thank you for your message. I\'m analyzing your request and will provide assistance shortly. If this is urgent, please let me know.';
  } catch (error) {
    console.error('AI response error:', error);
    return 'Thank you for your message. An agent will assist you shortly.';
  }
};

// Send message
router.post("/", validateMessage, async (req, res) => {
  try {
    const { customerId, text, senderName, metadata } = req.body;

    // Find or create ticket
    let ticket = await Ticket.findOne({ 
      customerId, 
      status: { $nin: ["closed", "resolved"] } 
    });
    
    if (!ticket) {
      ticket = await Ticket.create({ 
        customerId,
        title: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
        description: text
      });
    }

    // Save customer message
    const customerMessage = await ChatMessage.create({
      ticketId: ticket._id,
      sender: "customer",
      senderName: senderName || customerId,
      text,
      metadata: metadata || {}
    });

    ticket.messages.push(customerMessage._id);
    
    // Calculate first response time if this is the first customer message
    if (ticket.messages.length === 1) {
      ticket.firstResponseTime = 0; // Will be updated when agent responds
    }
    
    await ticket.save();

    // Generate AI response
    const aiResponseText = await generateAIResponse(text, ticket.messages);
    
    const aiMessage = await ChatMessage.create({
      ticketId: ticket._id,
      sender: "ai",
      senderName: "Support Assistant",
      text: aiResponseText,
      messageType: "text"
    });

    ticket.messages.push(aiMessage._id);
    await ticket.save();

    // Populate messages for response
    await ticket.populate('messages');

    res.status(201).json({
      success: true,
      ticketId: ticket._id,
      customerMessage: customerMessage,
      aiResponse: aiMessage,
      ticket: {
        id: ticket._id,
        status: ticket.status,
        priority: ticket.priority,
        category: ticket.category
      }
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      error: 'Failed to process message',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get chat history for a ticket
router.get("/ticket/:ticketId", async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    const messages = await ChatMessage.find({ ticketId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();
    
    const total = await ChatMessage.countDocuments({ ticketId });
    
    res.json({
      success: true,
      messages: messages.reverse(), // Show oldest first
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ error: 'Failed to retrieve chat history' });
  }
});

// Mark messages as read
router.patch("/messages/:messageId/read", async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const message = await ChatMessage.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    message.markAsRead(userId);
    await message.save();
    
    res.json({ success: true, message });
    
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ error: 'Failed to mark message as read' });
  }
});

// Agent sends message
router.post("/agent", async (req, res) => {
  try {
    const { ticketId, agentId, agentName, text } = req.body;
    
    if (!ticketId || !agentId || !text) {
      return res.status(400).json({ 
        error: 'Ticket ID, agent ID, and message text are required' 
      });
    }
    
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    // Update ticket assignment if not already assigned
    if (!ticket.assignedAgent) {
      ticket.assignedAgent = agentId;
      ticket.status = 'in-progress';
      
      // Calculate first response time
      if (!ticket.firstResponseTime) {
        ticket.firstResponseTime = Math.floor((Date.now() - ticket.createdAt) / (1000 * 60));
      }
    }
    
    const agentMessage = await ChatMessage.create({
      ticketId,
      sender: "agent",
      senderName: agentName || agentId,
      text
    });
    
    ticket.messages.push(agentMessage._id);
    await ticket.save();
    
    res.status(201).json({
      success: true,
      message: agentMessage,
      ticket: {
        id: ticket._id,
        status: ticket.status,
        assignedAgent: ticket.assignedAgent
      }
    });
    
  } catch (error) {
    console.error('Agent message error:', error);
    res.status(500).json({ error: 'Failed to send agent message' });
  }
});

module.exports = router;
