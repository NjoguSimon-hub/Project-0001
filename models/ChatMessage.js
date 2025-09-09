const mongoose = require("mongoose");

const ChatMessageSchema = new mongoose.Schema(
  {
    sender: { type: String, required: true }, // "customer", "agent", "AI"
    text: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChatMessage", ChatMessageSchema);
