const express = require("express");
const router = express.Router();
const ChatMessage = require("../models/ChatMessage");
const Ticket = require("../models/Ticket");

router.post("/", async (req, res) => {
  const { customerId, text } = req.body;

  // Save message
  const msg = await ChatMessage.create({ sender: "customer", text });

  // Create/find ticket
  let ticket = await Ticket.findOne({ customerId, status: { $ne: "closed" } });
  if (!ticket) ticket = await Ticket.create({ customerId, messages: [msg._id] });
  else {
    ticket.messages.push(msg._id);
    await ticket.save();
  }

  // Simple AI reply (placeholder)
  const aiReply = await ChatMessage.create({
    sender: "AI",
    text: "🤖 Thanks for your message. An agent will assist if needed.",
  });
  ticket.messages.push(aiReply._id);
  await ticket.save();

  res.json({ ticketId: ticket._id, reply: aiReply.text });
});

module.exports = router;
