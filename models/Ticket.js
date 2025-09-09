const mongoose = require("mongoose");

const TicketSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true },
    status: { type: String, enum: ["open", "in-progress", "closed"], default: "open" },
    assignedAgent: { type: String, default: null },
    messages: [{ type: mongoose.Schema.Types.ObjectId, ref: "ChatMessage" }],
    csatScore: { type: Number, min: 1, max: 5, default: null },
    tags: [{ type: String }],
    agentNotes: [{ body: String, createdAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ticket", TicketSchema);
