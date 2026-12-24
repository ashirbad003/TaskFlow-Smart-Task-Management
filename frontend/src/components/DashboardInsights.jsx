import { BarChart3, CheckCircle2 } from 'lucide-react'

export default function DashboardInsights({ stats, loading, error }) {
  const total = stats?.total || 0
  const completed = stats?.completed || 0
  const inProgress = stats?.inProgress || 0
  const pending = stats?.pending || 0
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

  const highCount = stats?.highPriority || 0
  const mediumCount = stats?.mediumPriority || 0
  const lowCount = stats?.lowPriority || 0

  const priorityRows = [
    { label: 'High priority', count: highCount, tone: 'high' },
    { label: 'Medium priority', count: mediumCount, tone: 'medium' },
    { label: 'Low priority', count: lowCount, tone: 'low' },
  ]

  return (
    <section className="insights-grid" aria-label="Task analytics">
      <article className="insight-card">
        <div className="insight-header">
          <div className="insight-title-group">
            <span className="insight-icon insight-icon-emerald"><CheckCircle2 size={17} /></span>
            <div>
              <h3>Task completion overview</h3>
              <p>Overall progress across your workspace</p>
            </div>
          </div>
          <strong className="insight-metric">{loading || error ? '—' : `${completionRate}%`}</strong>
        </div>

        <div className="progress-track" role="progressbar" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100} aria-label="Task completion percentage">
          <div className="progress-fill" style={{ width: `${loading || error ? 0 : completionRate}%` }} />
        </div>

        <div className="insight-breakdown">
          <span><i className="dot dot-emerald" />Completed: <strong>{loading || error ? '—' : completed}</strong></span>
          <span><i className="dot dot-blue" />In Progress: <strong>{loading || error ? '—' : inProgress}</strong></span>
          <span><i className="dot dot-amber" />Pending: <strong>{loading || error ? '—' : pending}</strong></span>
        </div>
      </article>

      <article className="insight-card">
        <div className="insight-header">
          <div className="insight-title-group">
            <span className="insight-icon insight-icon-indigo"><BarChart3 size={17} /></span>
            <div>
              <h3>Priority overview</h3>
              <p>Distribution by urgency level</p>
            </div>
          </div>
          <strong className="insight-metric">{loading || error ? '—' : total}</strong>
        </div>

        <div className="priority-bars">
          {priorityRows.map(({ label, count, tone }) => {
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <div className="priority-bar-row" key={label}>
                <div className="priority-bar-meta">
                  <span>{label}</span>
                  <span>{loading || error ? '—' : `${count} (${pct}%)`}</span>
                </div>
                <div className="priority-track">
                  <div className={`priority-fill priority-fill-${tone}`} style={{ width: `${loading || error ? 0 : pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </article>
    </section>
  )
}
