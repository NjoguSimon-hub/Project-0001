const express = require("express");
const router = express.Router();
const Ticket = require("../models/Ticket");
const ChatMessage = require("../models/ChatMessage");

// Submit CSAT score and feedback
router.post("/:id/csat", async (req, res) => {
  try {
    const { score, feedback } = req.body;
    
    if (!score || score < 1 || score > 5) {
      return res.status(400).json({ 
        error: 'CSAT score must be between 1 and 5' 
      });
    }
    
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    ticket.csatScore = score;
    if (feedback) {
      ticket.csatFeedback = feedback;
    }
    
    await ticket.save();
    
    res.json({
      success: true,
      ticket: {
        id: ticket._id,
        csatScore: ticket.csatScore,
        csatFeedback: ticket.csatFeedback
      }
    });
    
  } catch (error) {
    console.error('CSAT submission error:', error);
    res.status(500).json({ error: 'Failed to submit CSAT score' });
  }
});

// Get overall analytics dashboard
router.get("/dashboard", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    // Build date filter
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }
    
    const [ticketStats, csatStats, responseTimeStats, volumeStats] = await Promise.all([
      // Ticket status distribution
      Ticket.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      
      // CSAT statistics
      Ticket.aggregate([
        { $match: { ...dateFilter, csatScore: { $ne: null } } },
        {
          $group: {
            _id: null,
            avgScore: { $avg: '$csatScore' },
            totalResponses: { $sum: 1 },
            distribution: {
              $push: '$csatScore'
            }
          }
        }
      ]),
      
      // Response time statistics
      Ticket.aggregate([
        { $match: { ...dateFilter, firstResponseTime: { $ne: null } } },
        {
          $group: {
            _id: null,
            avgFirstResponse: { $avg: '$firstResponseTime' },
            avgResolution: { $avg: '$resolutionTime' }
          }
        }
      ]),
      
      // Volume trends (daily)
      Ticket.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ])
    ]);
    
    // Process CSAT distribution
    let csatDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    if (csatStats[0]?.distribution) {
      csatStats[0].distribution.forEach(score => {
        csatDistribution[score]++;
      });
    }
    
    res.json({
      success: true,
      analytics: {
        ticketStats: ticketStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        csat: {
          averageScore: csatStats[0]?.avgScore || 0,
          totalResponses: csatStats[0]?.totalResponses || 0,
          distribution: csatDistribution
        },
        responseTimes: {
          averageFirstResponse: responseTimeStats[0]?.avgFirstResponse || 0,
          averageResolution: responseTimeStats[0]?.avgResolution || 0
        },
        volumeTrends: volumeStats
      }
    });
    
  } catch (error) {
    console.error('Analytics dashboard error:', error);
    res.status(500).json({ error: 'Failed to retrieve analytics' });
  }
});

// Get agent performance metrics
router.get("/agents", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }
    
    const agentStats = await Ticket.aggregate([
      { $match: { ...dateFilter, assignedAgent: { $ne: null } } },
      {
        $group: {
          _id: '$assignedAgent',
          totalTickets: { $sum: 1 },
          resolvedTickets: {
            $sum: {
              $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0]
            }
          },
          avgCsat: { $avg: '$csatScore' },
          avgResolutionTime: { $avg: '$resolutionTime' },
          avgFirstResponseTime: { $avg: '$firstResponseTime' }
        }
      },
      {
        $addFields: {
          resolutionRate: {
            $multiply: [
              { $divide: ['$resolvedTickets', '$totalTickets'] },
              100
            ]
          }
        }
      },
      { $sort: { totalTickets: -1 } }
    ]);
    
    res.json({
      success: true,
      agentPerformance: agentStats
    });
    
  } catch (error) {
    console.error('Agent analytics error:', error);
    res.status(500).json({ error: 'Failed to retrieve agent analytics' });
  }
});

// Get category and priority analytics
router.get("/categories", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }
    
    const [categoryStats, priorityStats] = await Promise.all([
      Ticket.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            avgResolutionTime: { $avg: '$resolutionTime' },
            avgCsat: { $avg: '$csatScore' }
          }
        },
        { $sort: { count: -1 } }
      ]),
      
      Ticket.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: '$priority',
            count: { $sum: 1 },
            avgResolutionTime: { $avg: '$resolutionTime' },
            avgCsat: { $avg: '$csatScore' }
          }
        },
        { $sort: { count: -1 } }
      ])
    ]);
    
    res.json({
      success: true,
      categoryAnalytics: categoryStats,
      priorityAnalytics: priorityStats
    });
    
  } catch (error) {
    console.error('Category analytics error:', error);
    res.status(500).json({ error: 'Failed to retrieve category analytics' });
  }
});

// Get real-time metrics
router.get("/realtime", async (req, res) => {
  try {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
    
    const [currentStats, recentActivity] = await Promise.all([
      Promise.all([
        Ticket.countDocuments({ status: 'open' }),
        Ticket.countDocuments({ status: 'in-progress' }),
        Ticket.countDocuments({ 
          createdAt: { $gte: last24Hours },
          status: { $in: ['resolved', 'closed'] }
        }),
        Ticket.countDocuments({ createdAt: { $gte: lastHour } }),
        ChatMessage.countDocuments({ createdAt: { $gte: lastHour } })
      ]),
      
      Ticket.find({ updatedAt: { $gte: lastHour } })
        .select('_id customerId status priority updatedAt')
        .sort({ updatedAt: -1 })
        .limit(10)
    ]);
    
    res.json({
      success: true,
      realtime: {
        openTickets: currentStats[0],
        inProgressTickets: currentStats[1],
        resolvedLast24h: currentStats[2],
        newTicketsLastHour: currentStats[3],
        messagesLastHour: currentStats[4],
        recentActivity
      }
    });
    
  } catch (error) {
    console.error('Realtime analytics error:', error);
    res.status(500).json({ error: 'Failed to retrieve realtime metrics' });
  }
});

module.exports = router;
