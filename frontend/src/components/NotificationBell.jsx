import React, { useState, useEffect, useRef } from 'react'
import { Bell, Check, Inbox } from 'lucide-react'
import { notificationService } from '../services/reviewService.js'
import { formatDistanceToNow } from 'date-fns'

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const dropdownRef = useRef(null)

  const fetchNotifications = async () => {
    try {
      const res = await notificationService.getUnreadNotifications()
      setNotifications(res.data || [])
      setUnreadCount((res.data || []).length)
    } catch {
      // silently fail
    }
  }

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleMarkAsRead = async (id) => {
    setIsLoading(true)
    try {
      await notificationService.markAsRead(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch {
      // silently fail
    } finally {
      setIsLoading(false)
    }
  }

  const handleMarkAllRead = async () => {
    setIsLoading(true)
    try {
      await Promise.all(notifications.map(n => notificationService.markAsRead(n.id)))
      setNotifications([])
      setUnreadCount(0)
      setIsOpen(false)
    } catch {
      // silently fail
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        id="notification-bell"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-dark-200 hover:text-white hover:bg-dark-500
                   transition-all duration-150"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 text-[10px] font-bold
                           bg-primary-600 text-white rounded-full flex items-center justify-center
                           leading-none animate-pulse-slow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 glass rounded-xl border border-dark-400
                        shadow-2xl shadow-dark-900/50 animate-fade-in z-50">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-dark-400">
            <h3 className="text-sm font-semibold text-white">Notifications</h3>
            {notifications.length > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={isLoading}
                className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-dark-300">
                <Inbox size={28} />
                <p className="text-sm">No new notifications</p>
              </div>
            ) : (
              notifications.map(notification => (
                <div
                  key={notification.id}
                  className="flex items-start gap-3 px-4 py-3 border-b border-dark-500/50
                             hover:bg-dark-500/30 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-dark-100 leading-relaxed">{notification.message}</p>
                    <p className="text-xs text-dark-400 mt-1">
                      {notification.createdAt
                        ? formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })
                        : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => handleMarkAsRead(notification.id)}
                    title="Mark as read"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-dark-300
                               hover:text-green-400 transition-all"
                  >
                    <Check size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
