import React, { useState } from "react";
import api from "../utils/api";

export default function ChatWindow() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [ticketId, setTicketId] = useState(null);
  const [csat, setCsat] = useState(null);

  const sendMessage = async () => {
    if (!input.trim()) return;

    try {
      const res = await api.post("/chat", {
        customerId: "cust-123",
        text: input,
      });

      setTicketId(res.data.ticketId);
      setMessages(prev => [...prev, 
        { sender: "You", text: input }, 
        { sender: "AI", text: res.data.reply }
      ]);
      setInput("");
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const submitCsat = async (score) => {
    if (!ticketId) return;
    try {
      await api.post(`/analytics/${ticketId}/csat`, { score });
      setCsat(score);
    } catch (error) {
      console.error('Failed to submit CSAT:', error);
    }
  };

  const reopenTicket = async () => {
    if (!ticketId) return;
    try {
      await api.post(`/tickets/${ticketId}/reopen`);
      alert("Ticket reopened!");
    } catch (error) {
      console.error('Failed to reopen ticket:', error);
    }
  };

  return (
    <div className="p-4 max-w-lg mx-auto">
      <h2 className="text-xl font-bold mb-2">💬 Customer Support Chat</h2>
      <div className="border p-2 h-64 overflow-y-auto">
        {messages.map((m, i) => (
          <p key={i}><b>{m.sender}:</b> {m.text}</p>
        ))}
      </div>

      <div className="flex mt-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="border p-1 flex-grow"
        />
        <button onClick={sendMessage} className="bg-blue-500 text-white px-2 ml-2">Send</button>
      </div>

      {ticketId && !csat && (
        <div className="mt-3">
          <p className="font-semibold">Rate our support:</p>
          {[1,2,3,4,5].map(n => (
            <button
              key={n}
              onClick={() => submitCsat(n)}
              className="px-2 py-1 border m-1"
            >
              {n} ⭐
            </button>
          ))}
        </div>
      )}

      {ticketId && (
        <button onClick={reopenTicket} className="mt-3 bg-green-500 text-white px-2 py-1">
          Reopen Ticket
        </button>
      )}
    </div>
  );
}
