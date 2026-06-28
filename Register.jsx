import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import ChatWidget from '../ui/ChatWidget'

const titles = {
  '/':             'Dashboard',
  '/accounts':     'Accounts',
  '/transactions': 'Transactions',
  '/budgets':      'Budgets',
  '/intelligence': 'Intelligence Hub',
}

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const title = titles[location.pathname] || 'FinIntel'

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <Sidebar collapsed={collapsed} />
      <div className={`transition-all duration-300 ${collapsed ? 'ml-16' : 'ml-64'}`}>
        <Header onToggleSidebar={() => setCollapsed(c => !c)} pageTitle={title} />
        <main className="p-6">{children}</main>
      </div>
      <ChatWidget />
    </div>
  )
}