import { Bell, Search, Menu } from 'lucide-react'
import { useState, useEffect } from 'react'
import api from '../../api/client'

export default function Header({ onToggleSidebar, pageTitle }) {
  const [anomalyCount, setAnomalyCount] = useState(0)

  useEffect(() => {
    api.get('/transactions/anomalies')
      .then(r => setAnomalyCount(r.data.length))
      .catch(() => {})
  }, [])

  return (
    <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <button onClick={onToggleSidebar} className="text-gray-400 hover:text-gray-600 transition-colors">
          <Menu size={20} />
        </button>
        <h1 className="text-lg font-semibold text-gray-800">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            placeholder="Search transactions..."
            className="pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 w-64"
          />
        </div>

        {/* Anomaly bell */}
        <button className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <Bell size={18} className="text-gray-500" />
          {anomalyCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-amber-400 text-white
                             text-xs rounded-full flex items-center justify-center font-bold">
              {anomalyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}