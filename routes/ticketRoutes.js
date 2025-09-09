const express = require("express");
const router = express.Router();
const Ticket = require("../models/Ticket");
const ChatMessage = require("../models/ChatMessage");
const nodemailer = require("nodemailer");

// Add agent note
router.post("/:id/notes", async (req, res) => {
  const { body } = req.body;
  const ticket = await Ticket.findById(req.params.id);
  ticket.agentNotes.push({ body });
  await ticket.save();
  res.json(ticket);
});

// Add tags
router.post("/:id/tags", async (req, res) => {
  const { tags } = req.body;
  const ticket = await Ticket.findById(req.params.id);
  ticket.tags.push(...tags);
  await ticket.save();
  res.json(ticket);
});

// Reopen ticket
router.post("/:id/reopen", async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  ticket.status = "open";
  await ticket.save();
  res.json(ticket);
});

// Send transcript
router.post("/:id/transcript", async (req, res) => {
  const { email } = req.body;
  const ticket = await Ticket.findById(req.params.id).populate("messages");

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const transcript = ticket.messages.map(m => `${m.sender}: ${m.text}`).join("\n");

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: `Support Transcript (Ticket #${ticket._id})`,
    text: transcript,
  });

  res.json({ success: true });
});

module.exports = router;
