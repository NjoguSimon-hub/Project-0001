const express = require("express");
const router = express.Router();
const Ticket = require("../models/Ticket");
const ChatMessage = require("../models/ChatMessage");
const nodemailer = require("nodemailer");

// Validation middleware
const validateTicketId = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    req.ticket = ticket;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid ticket ID' });
  }
};

// Get all tickets with filtering and pagination
router.get("/", async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      priority,
      category,
      assignedAgent,
      customerId,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (assignedAgent) filter.assignedAgent = assignedAgent;
    if (customerId) filter.customerId = customerId;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tickets = await Ticket.find(filter)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('messages', 'sender text createdAt', null, { limit: 1, sort: { createdAt: -1 } })
      .exec();

    const total = await Ticket.countDocuments(filter);

    res.json({
      success: true,
      tickets,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      },
      filters: filter
    });

  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ error: 'Failed to retrieve tickets' });
  }
});

// Get single ticket with full details
router.get("/:id", validateTicketId, async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('messages')
      .exec();

    res.json({
      success: true,
      ticket
    });

  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ error: 'Failed to retrieve ticket' });
  }
});

// Create new ticket
router.post("/", async (req, res) => {
  try {
    const {
      customerId,
      title,
      description,
      priority = 'medium',
      category = 'general'
    } = req.body;

    if (!customerId || !title) {
      return res.status(400).json({
        error: 'Customer ID and title are required'
      });
    }

    const ticket = await Ticket.create({
      customerId,
      title,
      description,
      priority,
      category
    });

    res.status(201).json({
      success: true,
      ticket
    });

  } catch (error) {
    console.error('Create ticket error:', error);
    res.status(500).json({ 
      error: 'Failed to create ticket',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update ticket
router.patch("/:id", validateTicketId, async (req, res) => {
  try {
    const allowedUpdates = ['title', 'description', 'status', 'priority', 'category', 'assignedAgent'];
    const updates = {};
    
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Calculate resolution time if closing ticket
    if (updates.status === 'closed' || updates.status === 'resolved') {
      req.ticket.calculateResolutionTime();
    }

    Object.assign(req.ticket, updates);
    await req.ticket.save();

    res.json({
      success: true,
      ticket: req.ticket
    });

  } catch (error) {
    console.error('Update ticket error:', error);
    res.status(500).json({ error: 'Failed to update ticket' });
  }
});

// Add agent note
router.post("/:id/notes", validateTicketId, async (req, res) => {
  try {
    const { body, agentId } = req.body;
    
    if (!body || !agentId) {
      return res.status(400).json({ 
        error: 'Note body and agent ID are required' 
      });
    }

    req.ticket.agentNotes.push({ body, agentId });
    await req.ticket.save();

    res.json({
      success: true,
      ticket: req.ticket
    });

  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ error: 'Failed to add note' });
  }
});

// Add/remove tags
router.post("/:id/tags", validateTicketId, async (req, res) => {
  try {
    const { tags, action = 'add' } = req.body;
    
    if (!Array.isArray(tags)) {
      return res.status(400).json({ 
        error: 'Tags must be an array' 
      });
    }

    if (action === 'add') {
      const newTags = tags.filter(tag => !req.ticket.tags.includes(tag));
      req.ticket.tags.push(...newTags);
    } else if (action === 'remove') {
      req.ticket.tags = req.ticket.tags.filter(tag => !tags.includes(tag));
    } else {
      return res.status(400).json({ 
        error: 'Action must be "add" or "remove"' 
      });
    }

    await req.ticket.save();

    res.json({
      success: true,
      ticket: req.ticket
    });

  } catch (error) {
    console.error('Update tags error:', error);
    res.status(500).json({ error: 'Failed to update tags' });
  }
});

// Assign ticket to agent
router.post("/:id/assign", validateTicketId, async (req, res) => {
  try {
    const { agentId } = req.body;
    
    if (!agentId) {
      return res.status(400).json({ 
        error: 'Agent ID is required' 
      });
    }

    req.ticket.assignedAgent = agentId;
    if (req.ticket.status === 'open') {
      req.ticket.status = 'in-progress';
    }
    
    await req.ticket.save();

    res.json({
      success: true,
      ticket: req.ticket
    });

  } catch (error) {
    console.error('Assign ticket error:', error);
    res.status(500).json({ error: 'Failed to assign ticket' });
  }
});

// Reopen ticket
router.post("/:id/reopen", validateTicketId, async (req, res) => {
  try {
    if (req.ticket.status !== 'closed' && req.ticket.status !== 'resolved') {
      return res.status(400).json({ 
        error: 'Only closed or resolved tickets can be reopened' 
      });
    }

    req.ticket.status = "open";
    req.ticket.resolutionTime = null;
    await req.ticket.save();

    res.json({
      success: true,
      ticket: req.ticket
    });

  } catch (error) {
    console.error('Reopen ticket error:', error);
    res.status(500).json({ error: 'Failed to reopen ticket' });
  }
});

// Send transcript via email
router.post("/:id/transcript", validateTicketId, async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ 
        error: 'Email address is required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Invalid email format' 
      });
    }

    const ticket = await Ticket.findById(req.params.id).populate("messages");

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      return res.status(500).json({ 
        error: 'Email service not configured' 
      });
    }

    const transporter = nodemailer.createTransporter({
      service: "gmail",
      auth: { 
        user: process.env.EMAIL_USER, 
        pass: process.env.EMAIL_PASS 
      },
    });

    // Format transcript
    const transcript = ticket.messages
      .map(m => {
        const timestamp = new Date(m.createdAt).toLocaleString();
        return `[${timestamp}] ${m.senderName || m.sender}: ${m.text}`;
      })
      .join("\n\n");

    const emailContent = `
Support Ticket Transcript
========================

Ticket ID: ${ticket._id}
Customer: ${ticket.customerId}
Status: ${ticket.status}
Priority: ${ticket.priority}
Category: ${ticket.category}
Created: ${new Date(ticket.createdAt).toLocaleString()}

Conversation:
${transcript}

---
This transcript was generated automatically.
    `;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Support Transcript - Ticket #${ticket._id}`,
      text: emailContent,
    });

    res.json({ 
      success: true,
      message: 'Transcript sent successfully'
    });

  } catch (error) {
    console.error('Send transcript error:', error);
    res.status(500).json({ error: 'Failed to send transcript' });
  }
});

// Get ticket statistics
router.get("/stats/overview", async (req, res) => {
  try {
    const stats = await Promise.all([
      Ticket.countDocuments({ status: 'open' }),
      Ticket.countDocuments({ status: 'in-progress' }),
      Ticket.countDocuments({ status: 'resolved' }),
      Ticket.countDocuments({ status: 'closed' }),
      Ticket.aggregate([
        { $match: { csatScore: { $ne: null } } },
        { $group: { _id: null, avgCsat: { $avg: '$csatScore' } } }
      ]),
      Ticket.aggregate([
        { $match: { resolutionTime: { $ne: null } } },
        { $group: { _id: null, avgResolutionTime: { $avg: '$resolutionTime' } } }
      ])
    ]);

    res.json({
      success: true,
      stats: {
        open: stats[0],
        inProgress: stats[1],
        resolved: stats[2],
        closed: stats[3],
        averageCsat: stats[4][0]?.avgCsat || 0,
        averageResolutionTime: stats[5][0]?.avgResolutionTime || 0
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to retrieve statistics' });
  }
});

module.exports = router;