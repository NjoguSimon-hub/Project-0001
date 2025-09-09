const sequelize = require('../config/database');
const User = require('./User');
const Ticket = require('./Ticket');
const ChatMessage = require('./ChatMessage');

// Define associations
Ticket.hasMany(ChatMessage, { foreignKey: 'ticketId', as: 'messages' });
ChatMessage.belongsTo(Ticket, { foreignKey: 'ticketId', as: 'ticket' });

module.exports = {
  sequelize,
  User,
  Ticket,
  ChatMessage
};