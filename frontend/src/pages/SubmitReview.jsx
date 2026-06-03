import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GitPullRequest, Send, Loader2, Link2, Info } from 'lucide-react'
import { reviewService } from '../services/reviewService.js'

const PR_REGEX = /^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+$/

const SubmitReview = () => {
  const [prUrl, setPrUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const isValid = PR_REGEX.test(prUrl.trim())

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isValid) {
      setError('Please enter a valid GitHub PR URL.')
      return
    }
    setIsLoading(true)
    setError('')
    try {
      const res = await reviewService.submitReview({ prUrl: prUrl.trim() })
      navigate(`/reviews/${res.data.id}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-600 to-blue-700
                        flex items-center justify-center mx-auto mb-4 shadow-xl shadow-primary-900/30">
          <GitPullRequest size={28} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-white">Submit a PR for Review</h1>
        <p className="text-dark-300 mt-2 text-sm">
          Our AI analyzes your pull request diff and surfaces issues, suggestions, and best-practice violations.
        </p>
      </div>

      {/* Card */}
      <div className="glass rounded-2xl p-8 border border-dark-400">
        {error && (
          <div className="mb-6 p-3.5 rounded-lg bg-red-900/20 border border-red-800/50 text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="pr-url" className="label flex items-center gap-1.5">
              <Link2 size={13} />
              GitHub Pull Request URL
            </label>
            <input
              id="pr-url"
              type="url"
              value={prUrl}
              onChange={(e) => { setPrUrl(e.target.value); setError('') }}
              placeholder="https://github.com/owner/repo/pull/123"
              className={`input font-mono text-sm ${prUrl && !isValid ? 'ring-1 ring-red-500' : ''}`}
              required
            />
            {prUrl && !isValid && (
              <p className="text-xs text-red-400 mt-1.5">
                URL must be in the format: https://github.com/owner/repo/pull/123
              </p>
            )}
          </div>

          {/* Info Box */}
          <div className="flex gap-3 p-4 rounded-xl bg-dark-700/60 border border-dark-500 text-sm text-dark-200">
            <Info size={16} className="text-primary-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-dark-100 mb-1">What happens next?</p>
              <ol className="space-y-1 text-dark-300 list-decimal list-inside text-xs">
                <li>We fetch the PR diff from GitHub's API</li>
                <li>GPT-4 analyzes the code for bugs, security issues, and code quality</li>
                <li>Results appear here automatically — usually within 30–60 seconds</li>
              </ol>
            </div>
          </div>

          <button
            id="submit-review-btn"
            type="submit"
            disabled={isLoading || !prUrl}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Submitting…
              </>
            ) : (
              <>
                <Send size={16} />
                Start AI Review
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}

export default SubmitReview
