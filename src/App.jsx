import { useState } from 'react'
import AgentDashboard from './Components/AgentDashboard'
import AnalyticsDashboard from './Components/AnalyticsDashboard'
import ChatWindow from './Components/ChatWindow'
import './App.css'

function App() {
  const [activeTab, setActiveTab] = useState('chat')
  
  const getButtonClass = (tab) => 
    `px-4 py-2 rounded transition-colors ${
      activeTab === tab ? 'bg-blue-500 text-white' : 'bg-gray-200 hover:bg-gray-300'
    }`

  return (
    <div className="min-h-screen bg-gray-100" style={{
      backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <nav className="bg-white/90 backdrop-blur-sm shadow-sm p-4">
        <div className="max-w-6xl mx-auto flex space-x-4">
          <button onClick={() => setActiveTab('chat')} className={getButtonClass('chat')}>
            💬 Chat
          </button>
          <button onClick={() => setActiveTab('agent')} className={getButtonClass('agent')}>
            🧑💼 Agent Dashboard
          </button>
          <button onClick={() => setActiveTab('analytics')} className={getButtonClass('analytics')}>
            📊 Analytics
          </button>
        </div>
      </nav>
      
      <main className="py-8">
        {activeTab === 'chat' && <ChatWindow />}
        {activeTab === 'agent' && <AgentDashboard />}
        {activeTab === 'analytics' && <AnalyticsDashboard />}
      </main>
    </div>
  )
}

export default App
