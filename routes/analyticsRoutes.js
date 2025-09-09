const express = require("express");
const router = express.Router();
const Ticket = require("../models/Ticket");

// Submit CSAT
router.post("/:id/csat", async (req, res) => {
  const { score } = req.body;
  const ticket = await Ticket.findById(req.params.id);
  ticket.csatScore = score;
  await ticket.save();
  res.json(ticket);
});

module.exports = router;
