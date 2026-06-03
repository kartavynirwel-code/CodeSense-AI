import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  PlusCircle, GitPullRequest, CheckCircle2, XCircle,
  Clock, Loader2, BarChart3, TrendingUp
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { reviewService } from '../services/reviewService.js'
import ReviewCard from '../components/ReviewCard.jsx'

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="card flex items-center gap-4">
    <div className={`p-3 rounded-xl ${color}`}>
      <Icon size={20} className="text-white" />
    </div>
    <div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-dark-300">{label}</p>
    </div>
  </div>
)

const Dashboard = () => {
  const { user } = useAuth()
  const [reviews, setReviews] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await reviewService.getMyReviews()
        setReviews(res.data || [])
      } catch {
        setError('Failed to load reviews. Please refresh.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchReviews()
  }, [])

  const stats = {
    total:      reviews.length,
    completed:  reviews.filter(r => r.status === 'COMPLETED').length,
    pending:    reviews.filter(r => r.status === 'PENDING' || r.status === 'PROCESSING').length,
    failed:     reviews.filter(r => r.status === 'FAILED').length,
  }

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {greeting()}, {user?.name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-dark-300 text-sm mt-1">Here's an overview of your code reviews.</p>
        </div>
        <Link
          to="/reviews/submit"
          id="dashboard-new-review"
          className="btn-primary flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle size={16} />
          New Review
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-slide-up">
        <StatCard icon={BarChart3}    label="Total Reviews"  value={stats.total}     color="bg-primary-700" />
        <StatCard icon={CheckCircle2} label="Completed"      value={stats.completed} color="bg-green-700" />
        <StatCard icon={Clock}        label="In Progress"    value={stats.pending}   color="bg-yellow-700" />
        <StatCard icon={XCircle}      label="Failed"         value={stats.failed}    color="bg-red-700" />
      </div>

      {/* Reviews Grid */}
      <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <GitPullRequest size={18} className="text-primary-400" />
            Recent Reviews
          </h2>
          {reviews.length > 6 && (
            <span className="text-xs text-dark-300">{reviews.length} total</span>
          )}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 size={28} className="animate-spin text-primary-400" />
            <p className="text-dark-300 text-sm">Loading reviews…</p>
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <XCircle size={32} className="mx-auto text-red-400 mb-3" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="card text-center py-16 border-dashed">
            <div className="w-16 h-16 rounded-2xl bg-dark-600 flex items-center justify-center mx-auto mb-4">
              <TrendingUp size={28} className="text-dark-300" />
            </div>
            <h3 className="text-white font-medium mb-2">No reviews yet</h3>
            <p className="text-dark-300 text-sm mb-6 max-w-xs mx-auto">
              Submit your first GitHub PR to get AI-powered code review feedback.
            </p>
            <Link to="/reviews/submit" className="btn-primary inline-flex items-center gap-2">
              <PlusCircle size={15} />
              Submit a PR
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map(review => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
