import React, { useState, useEffect } from "react";
import api from "../utils/api";

export default function AnalyticsDashboard() {
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    async function fetchTickets() {
      try {
        const res = await api.get("/tickets"); 
        setTickets(res.data);
      } catch (error) {
        console.error('Failed to fetch tickets:', error);
      }
    }
    fetchTickets();
  }, []);

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-2">📊 Analytics Dashboard</h2>
      <table className="border w-full">
        <thead>
          <tr className="bg-gray-200">
            <th className="border p-1">Ticket ID</th>
            <th className="border p-1">Status</th>
            <th className="border p-1">CSAT</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t._id}>
              <td className="border p-1">{t._id}</td>
              <td className="border p-1">{t.status}</td>
              <td className="border p-1">{t.csatScore ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
