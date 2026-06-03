import React, { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, GitPullRequest, CheckCircle2, XCircle,
  Clock, Loader2, AlertCircle, AlertTriangle, Info,
  ExternalLink, RefreshCw
} from 'lucide-react'
import { reviewService } from '../services/reviewService.js'
import ResultBadge from '../components/ResultBadge.jsx'
import { formatDistanceToNow } from 'date-fns'

const statusConfig = {
  PENDING:    { icon: Clock,        color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-800/40' },
  PROCESSING: { icon: Loader2,      color: 'text-blue-400',   bg: 'bg-blue-900/20 border-blue-800/40',  spin: true },
  COMPLETED:  { icon: CheckCircle2, color: 'text-green-400',  bg: 'bg-green-900/20 border-green-800/40' },
  FAILED:     { icon: XCircle,      color: 'text-red-400',    bg: 'bg-red-900/20 border-red-800/40' },
}

const severityIcons = {
  CRITICAL: AlertCircle,
  WARNING:  AlertTriangle,
  INFO:     Info,
}

const ResultItem = ({ result, index }) => {
  const Icon = severityIcons[result.severity] || Info
  return (
    <div
      className="card animate-fade-in"
      style={{ animationDelay: `${index * 60}ms` }}
      id={`result-item-${result.id}`}
    >
      <div className="flex items-start gap-3">
        <ResultBadge severity={result.severity} />
        {result.filePath && (
          <code className="text-xs text-dark-300 bg-dark-700 px-2 py-0.5 rounded-md ml-auto">
            {result.filePath}{result.lineNumber ? `:${result.lineNumber}` : ''}
          </code>
        )}
      </div>
      <p className="text-sm text-dark-100 mt-3 leading-relaxed">{result.message}</p>
      {result.suggestion && (
        <div className="mt-3 p-3 rounded-lg bg-dark-700/60 border-l-2 border-primary-600">
          <p className="text-xs text-dark-300 uppercase tracking-wider font-semibold mb-1">Suggestion</p>
          <p className="text-sm text-dark-100">{result.suggestion}</p>
        </div>
      )}
    </div>
  )
}

const ReviewDetail = () => {
  const { id } = useParams()
  const [review, setReview] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const pollRef = useRef(null)

  const fetchReview = async () => {
    try {
      const res = await reviewService.getReviewById(id)
      const data = res.data
      setReview(data)

      // Stop polling once terminal state is reached
      if (data.status === 'COMPLETED' || data.status === 'FAILED') {
        clearInterval(pollRef.current)
      }
    } catch {
      setError('Failed to load review details.')
      clearInterval(pollRef.current)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchReview()
    pollRef.current = setInterval(fetchReview, 5000)
    return () => clearInterval(pollRef.current)
  }, [id])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <Loader2 size={28} className="animate-spin text-primary-400" />
        <p className="text-dark-300 text-sm">Loading review…</p>
      </div>
    )
  }

  if (error || !review) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <XCircle size={40} className="mx-auto text-red-400 mb-3" />
        <p className="text-red-300">{error || 'Review not found.'}</p>
        <Link to="/" className="btn-secondary mt-6 inline-flex items-center gap-2">
          <ArrowLeft size={15} /> Back to Dashboard
        </Link>
      </div>
    )
  }

  const config = statusConfig[review.status] || statusConfig.PENDING
  const StatusIcon = config.icon
  const isProcessing = review.status === 'PENDING' || review.status === 'PROCESSING'

  const criticals = review.results?.filter(r => r.severity === 'CRITICAL') || []
  const warnings  = review.results?.filter(r => r.severity === 'WARNING') || []
  const infos     = review.results?.filter(r => r.severity === 'INFO') || []

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      {/* Back */}
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-dark-300 hover:text-white transition-colors mb-6">
        <ArrowLeft size={15} />
        Back to Dashboard
      </Link>

      {/* Header Card */}
      <div className={`card border ${config.bg} mb-6`}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-dark-600 flex-shrink-0">
              <GitPullRequest size={20} className="text-primary-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-white">{review.repoName}</h1>
              <p className="text-dark-300 text-sm">Pull Request #{review.prNumber}</p>
              <a
                href={review.prUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary-400 hover:text-primary-300 inline-flex items-center gap-1 mt-1 font-mono transition-colors"
              >
                {review.prUrl}
                <ExternalLink size={11} />
              </a>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2">
            <div className={`flex items-center gap-1.5 text-sm font-medium ${config.color}`}>
              <StatusIcon size={16} className={config.spin ? 'animate-spin' : ''} />
              {review.status}
            </div>
            <span className="text-xs text-dark-400">
              {review.createdAt
                ? formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })
                : ''}
            </span>
          </div>
        </div>

        {/* Processing State */}
        {isProcessing && (
          <div className="mt-5 flex items-center gap-3 p-4 rounded-xl bg-dark-700/50 border border-dark-500">
            <Loader2 size={16} className="animate-spin text-primary-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-white">AI review in progress…</p>
              <p className="text-xs text-dark-300 mt-0.5">This page auto-refreshes every 5 seconds.</p>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {review.status === 'COMPLETED' && (
        <>
          {/* Summary Bar */}
          <div className="flex items-center gap-3 mb-5 flex-wrap">
            <span className="text-sm text-dark-200 font-medium">
              {review.results?.length || 0} issue{review.results?.length !== 1 ? 's' : ''} found
            </span>
            <div className="flex items-center gap-2">
              {criticals.length > 0 && <ResultBadge severity="CRITICAL" count={criticals.length} compact />}
              {warnings.length  > 0 && <ResultBadge severity="WARNING"  count={warnings.length}  compact />}
              {infos.length     > 0 && <ResultBadge severity="INFO"     count={infos.length}     compact />}
            </div>
          </div>

          {review.results?.length === 0 ? (
            <div className="card text-center py-12">
              <CheckCircle2 size={40} className="mx-auto text-green-400 mb-3" />
              <h3 className="text-white font-semibold text-lg">Looks great!</h3>
              <p className="text-dark-300 text-sm mt-1">No issues found in this pull request.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...criticals, ...warnings, ...infos].map((result, idx) => (
                <ResultItem key={result.id} result={result} index={idx} />
              ))}
            </div>
          )}
        </>
      )}

      {review.status === 'FAILED' && (
        <div className="card text-center py-12 border-red-800/30 bg-red-900/10">
          <XCircle size={40} className="mx-auto text-red-400 mb-3" />
          <h3 className="text-white font-semibold">Review Failed</h3>
          <p className="text-dark-300 text-sm mt-1 max-w-md mx-auto">
            {review.errorMessage || 'An error occurred while processing this review. Please try submitting again.'}
          </p>
          <Link to="/reviews/submit" className="btn-primary mt-6 inline-flex items-center gap-2">
            <RefreshCw size={14} />
            Try Again
          </Link>
        </div>
      )}
    </div>
  )
}

export default ReviewDetail
