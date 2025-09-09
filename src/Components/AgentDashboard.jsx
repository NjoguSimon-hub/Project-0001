import React, { useState } from "react";
import axios from "axios";

export default function AgentDashboard() {
  const [ticketId, setTicketId] = useState("");
  const [note, setNote] = useState("");
  const [tags, setTags] = useState("");
  const [email, setEmail] = useState("");

  const addNote = async () => {
    await axios.post(`http://localhost:5000/api/tickets/${ticketId}/notes`, { body: note });
    alert("Note added!");
  };

  const addTags = async () => {
    await axios.post(`http://localhost:5000/api/tickets/${ticketId}/tags`, { tags: tags.split(",") });
    alert("Tags added!");
  };

  const sendTranscript = async () => {
    await axios.post(`http://localhost:5000/api/tickets/${ticketId}/transcript`, { email });
    alert("Transcript sent!");
  };

  return (
    <div className="p-4 max-w-lg mx-auto">
      <h2 className="text-xl font-bold mb-2">🧑‍💼 Agent Dashboard</h2>
      
      <input
        placeholder="Ticket ID"
        value={ticketId}
        onChange={(e) => setTicketId(e.target.value)}
        className="border p-1 w-full mb-2"
      />

      <textarea
        placeholder="Add internal note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="border p-2 w-full mb-2"
      />
      <button onClick={addNote} className="bg-blue-500 text-white px-2 py-1 mb-3">Add Note</button>

      <input
        placeholder="Add tags (comma separated)"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        className="border p-1 w-full mb-2"
      />
      <button onClick={addTags} className="bg-green-500 text-white px-2 py-1 mb-3">Add Tags</button>

      <input
        placeholder="Customer email for transcript"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="border p-1 w-full mb-2"
      />
      <button onClick={sendTranscript} className="bg-purple-500 text-white px-2 py-1">
        Send Transcript
      </button>
    </div>
  );
}
