import React from 'react'
import { AlertTriangle, AlertCircle, Info } from 'lucide-react'

const configs = {
  CRITICAL: {
    className: 'badge-critical',
    icon: AlertCircle,
    label: 'Critical',
  },
  WARNING: {
    className: 'badge-warning',
    icon: AlertTriangle,
    label: 'Warning',
  },
  INFO: {
    className: 'badge-info',
    icon: Info,
    label: 'Info',
  },
}

const ResultBadge = ({ severity, count, compact = false }) => {
  const config = configs[severity] || configs.INFO
  const Icon = config.icon

  return (
    <span className={config.className}>
      <Icon size={10} />
      {compact && count !== undefined ? `${count} ${config.label}` : config.label}
    </span>
  )
}

export default ResultBadge
