import { CircleCheck, Clock3, ListTodo, Loader2, TriangleAlert } from 'lucide-react'

export default function StatsGrid({ stats, loading, error }) {
  const metrics = [
    { label: 'Total tasks', value: stats?.total, icon: ListTodo, tone: 'slate' },
    { label: 'Completed', value: stats?.completed, icon: CircleCheck, tone: 'emerald' },
    { label: 'In progress', value: stats?.inProgress, icon: Loader2, tone: 'blue' },
    { label: 'Pending', value: stats?.pending, icon: Clock3, tone: 'amber' },
    { label: 'Overdue', value: stats?.overdue, icon: TriangleAlert, tone: 'rose' },
  ]

  return (
    <section className="stats-grid" aria-label="Task summary">
      {error && <p className="form-error stats-error" role="alert">Workspace statistics are unavailable. Refresh the page to try again.</p>}
      {metrics.map(({ label, value, icon: Icon, tone }) => (
        <article className={`stat-item stat-${tone}`} key={label}>
          <div className="stat-topline">
            <span className="stat-label">{label}</span>
            <span className="stat-icon"><Icon size={16} strokeWidth={2} /></span>
          </div>
          <strong className="stat-value" aria-live="polite">{loading || error || value === undefined ? '—' : value}</strong>
        </article>
      ))}
    </section>
  )
}
