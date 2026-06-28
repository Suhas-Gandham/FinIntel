import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, CreditCard, ArrowLeftRight,
  PiggyBank, Brain, LogOut, TrendingUp
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'

const links = [
  { to: '/',             icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/accounts',     icon: CreditCard,      label: 'Accounts'        },
  { to: '/transactions', icon: ArrowLeftRight,  label: 'Transactions'    },
  { to: '/budgets',      icon: PiggyBank,       label: 'Budgets'         },
  { to: '/intelligence', icon: Brain,           label: 'Intelligence Hub'},
]

export default function Sidebar({ collapsed }) {
  const { logout } = useAuth()
  return (
    <aside className={`
      fixed left-0 top-0 h-full bg-[#0A1628] text-white flex flex-col z-40
      transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}
    `}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg bg-[#0056D2] flex items-center justify-center flex-shrink-0">
          <TrendingUp size={16} className="text-white" />
        </div>
        {!collapsed && <span className="font-bold text-lg tracking-tight">FinIntel</span>}
      </div>

      {/* Nav links */}
      <nav className="flex-1 py-4 space-y-1 px-2">
        {links.map(({ to, icon, label }) => {
          const LinkIcon = icon

          return (
            <NavLink
              key={to} to={to} end={to === '/'}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                transition-all duration-150 group
                ${isActive
                  ? 'bg-[#0056D2] text-white shadow-lg'
                  : 'text-gray-400 hover:bg-white/10 hover:text-white'}
              `}
            >
              <LinkIcon size={18} className="flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-2 border-t border-white/10">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-sm
                     text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-all"
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}