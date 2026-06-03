import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Code2, LogOut, PlusCircle, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import NotificationBell from './NotificationBell.jsx'

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-50 glass border-b border-dark-400/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 group"
            id="nav-logo"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-blue-600
                            flex items-center justify-center shadow-lg shadow-primary-900/30
                            group-hover:shadow-primary-900/50 transition-shadow">
              <Code2 size={18} className="text-white" />
            </div>
            <span className="font-bold text-white text-lg tracking-tight">
              CodeSense <span className="text-gradient">AI</span>
            </span>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              id="nav-dashboard"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-dark-100
                         hover:text-white hover:bg-dark-500 transition-all duration-150"
            >
              <LayoutDashboard size={15} />
              Dashboard
            </Link>
            <Link
              to="/reviews/submit"
              id="nav-new-review"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-dark-100
                         hover:text-white hover:bg-dark-500 transition-all duration-150"
            >
              <PlusCircle size={15} />
              New Review
            </Link>
          </nav>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            <NotificationBell />

            {/* User avatar + logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-dark-400">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-dark-50 leading-tight">{user?.name}</p>
                <p className="text-xs text-dark-300 leading-tight">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                id="nav-logout"
                title="Logout"
                className="p-2 rounded-lg text-dark-200 hover:text-red-400 hover:bg-red-900/20
                           transition-all duration-150"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
