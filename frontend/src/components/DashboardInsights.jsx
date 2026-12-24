export default function DashboardInsights({ stats, loading, error }) {
  const total = stats?.total || 0
  const completed = stats?.completed || 0
  const inProgress = stats?.inProgress || 0
  const pending = stats?.pending || 0
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

  const radius = 38
  const circumference = 2 * Math.PI * radius
  const dashOffset = loading || error
    ? circumference
    : circumference - (completionRate / 100) * circumference

  const highCount = stats?.highPriority || 0
  const mediumCount = stats?.mediumPriority || 0
  const lowCount = stats?.lowPriority || 0
  const maxPriority = Math.max(highCount, mediumCount, lowCount, 1)

  return (
    <article className="overview-card" aria-label="Task overview">
      <div className="overview-card-head">
        <h3>Task Overview</h3>
        <span className="overview-pill">{loading || error ? '—' : `${completed} of ${total} tasks`}</span>
      </div>

      <div className="overview-card-body">
        <div className="ring-wrap">
          <svg className="progress-ring" viewBox="0 0 96 96" aria-hidden="true">
            <defs>
              <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <circle className="ring-track" cx="48" cy="48" r={radius} strokeWidth="9" fill="none" />
            <circle
              className="ring-fill"
              cx="48"
              cy="48"
              r={radius}
              strokeWidth="9"
              fill="none"
              stroke="url(#ringGrad)"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform="rotate(-90 48 48)"
            />
          </svg>
          <div className="ring-center">
            <strong>{loading || error ? '—' : `${completionRate}%`}</strong>
          </div>
          <span className="ring-caption">Completed</span>
        </div>

        <div className="overview-chart-col">
          <div className="mini-chart-bars" aria-label="Priority breakdown">
            {[
              { label: 'High', count: highCount, cls: 'bar-high' },
              { label: 'Med', count: mediumCount, cls: 'bar-med' },
              { label: 'Low', count: lowCount, cls: 'bar-low' },
              { label: 'Prog', count: inProgress, cls: 'bar-prog' },
              { label: 'Pend', count: pending, cls: 'bar-pend' },
            ].map(({ label, count, cls }) => {
              const heightPct = total > 0 ? Math.max(Math.round((count / maxPriority) * 100), 12) : 12
              return (
                <div className="mini-bar-item" key={label} title={`${label}: ${count}`}>
                  <div className="mini-bar-track">
                    <div className={`mini-bar-fill ${cls}`} style={{ height: `${loading || error ? 12 : heightPct}%` }} />
                  </div>
                  <span>{label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </article>
  )
}
