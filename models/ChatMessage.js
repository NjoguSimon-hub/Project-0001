const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ChatMessage = sequelize.define('ChatMessage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  ticketId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Tickets',
      key: 'id'
    }
  },
  sender: {
    type: DataTypes.ENUM('customer', 'agent', 'ai', 'system'),
    allowNull: false
  },
  senderName: {
    type: DataTypes.STRING,
    validate: {
      len: [0, 100]
    }
  },
  text: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      len: [1, 2000]
    }
  },
  messageType: {
    type: DataTypes.ENUM('text', 'image', 'file', 'system'),
    defaultValue: 'text'
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  readBy: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
});

ChatMessage.prototype.markAsRead = function(userId) {
  const readBy = this.readBy || [];
  if (!readBy.some(read => read.userId === userId)) {
    readBy.push({ userId, readAt: new Date() });
    this.readBy = readBy;
    this.isRead = true;
  }
};

module.exports = ChatMessage;