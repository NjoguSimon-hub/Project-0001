const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Ticket = sequelize.define('Ticket', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  customerId: {
    type: DataTypes.STRING,
    allowNull: false
  },
  title: {
    type: DataTypes.STRING,
    defaultValue: 'Support Request',
    validate: {
      len: [1, 200]
    }
  },
  description: {
    type: DataTypes.TEXT,
    validate: {
      len: [0, 1000]
    }
  },
  status: {
    type: DataTypes.ENUM('open', 'in-progress', 'resolved', 'closed'),
    defaultValue: 'open'
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium'
  },
  category: {
    type: DataTypes.ENUM('technical', 'billing', 'general', 'complaint', 'feature-request'),
    defaultValue: 'general'
  },
  assignedAgent: {
    type: DataTypes.STRING,
    allowNull: true
  },
  csatScore: {
    type: DataTypes.INTEGER,
    validate: {
      min: 1,
      max: 5
    },
    allowNull: true
  },
  csatFeedback: {
    type: DataTypes.TEXT,
    validate: {
      len: [0, 500]
    }
  },
  tags: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  agentNotes: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  lastActivity: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  resolutionTime: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  firstResponseTime: {
    type: DataTypes.INTEGER,
    allowNull: true
  }
});

Ticket.prototype.calculateResolutionTime = function() {
  if (this.status === 'closed' || this.status === 'resolved') {
    this.resolutionTime = Math.floor((Date.now() - this.createdAt) / (1000 * 60));
  }
};

module.exports = Ticket;