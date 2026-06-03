import React from 'react'
import { Link } from 'react-router-dom'
import { GitPullRequest, Clock, CheckCircle2, XCircle, Loader2, ChevronRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import ResultBadge from './ResultBadge.jsx'

const statusConfig = {
  PENDING:    { icon: Clock,         className: 'badge-pending',    label: 'Pending' },
  PROCESSING: { icon: Loader2,       className: 'badge-processing', label: 'Processing', spin: true },
  COMPLETED:  { icon: CheckCircle2,  className: 'badge-completed',  label: 'Completed' },
  FAILED:     { icon: XCircle,       className: 'badge-failed',     label: 'Failed' },
}

const ReviewCard = ({ review }) => {
  const config = statusConfig[review.status] || statusConfig.PENDING
  const StatusIcon = config.icon

  const criticalCount = review.results?.filter(r => r.severity === 'CRITICAL').length ?? 0
  const warningCount  = review.results?.filter(r => r.severity === 'WARNING').length ?? 0
  const totalCount    = review.results?.length ?? 0

  const timeAgo = review.createdAt
    ? formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })
    : 'Unknown time'

  return (
    <Link
      to={`/reviews/${review.id}`}
      id={`review-card-${review.id}`}
      className="card-hover group animate-fade-in flex flex-col gap-3"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 p-1.5 rounded-md bg-primary-900/40 border border-primary-800/30 flex-shrink-0">
            <GitPullRequest size={15} className="text-primary-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-dark-50 truncate">{review.repoName}</p>
            <p className="text-xs text-dark-300">PR #{review.prNumber}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={config.className}>
            <StatusIcon size={11} className={config.spin ? 'animate-spin' : ''} />
            {config.label}
          </span>
          <ChevronRight size={15} className="text-dark-400 group-hover:text-primary-400 transition-colors" />
        </div>
      </div>

      {/* PR URL */}
      <p className="text-xs text-dark-300 truncate font-mono bg-dark-700 px-2 py-1.5 rounded-md">
        {review.prUrl}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {review.status === 'COMPLETED' && totalCount > 0 ? (
            <>
              {criticalCount > 0 && (
                <ResultBadge severity="CRITICAL" count={criticalCount} compact />
              )}
              {warningCount > 0 && (
                <ResultBadge severity="WARNING" count={warningCount} compact />
              )}
              {criticalCount === 0 && warningCount === 0 && (
                <span className="text-xs text-green-400">✓ No critical issues</span>
              )}
            </>
          ) : review.status === 'COMPLETED' && totalCount === 0 ? (
            <span className="text-xs text-green-400">✓ No issues found</span>
          ) : null}
        </div>
        <span className="text-xs text-dark-300">{timeAgo}</span>
      </div>
    </Link>
  )
}

export default ReviewCard
