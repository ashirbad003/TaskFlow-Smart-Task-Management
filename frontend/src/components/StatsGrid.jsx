import { CheckCircle2, Clock3, Flame, ListTodo } from 'lucide-react'
import AnimatedCounter from './AnimatedCounter'

export default function StatsGrid({ stats, loading, error }) {
  const total = stats?.total || 0
  const completed = stats?.completed || 0
  const pending = stats?.pending || 0
  const overdue = stats?.overdue || 0

  const metrics = [
    {
      label: 'Total Tasks',
      value: total,
      sub: `${stats?.inProgress || 0} in progress`,
      icon: ListTodo,
      tone: 'blue',
    },
    {
      label: 'Completed',
      value: completed,
      sub: total > 0 ? `${Math.round((completed / total) * 100)}% done` : '0% done',
      icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      label: 'Pending',
      value: pending,
      sub: `${stats?.highPriority || 0} high priority`,
      icon: Clock3,
      tone: 'amber',
    },
    {
      label: 'Overdue',
      value: overdue,
      sub: overdue === 0 ? 'All on track' : 'Needs attention',
      icon: Flame,
      tone: 'purple',
    },
  ]

  return (
    <section className="stats-grid" aria-label="Task summary">
      {error && (
        <div className="stats-error-banner" role="alert">
          Workspace statistics are unavailable.
        </div>
      )}
      {metrics.map(({ label, value, sub, icon: Icon, tone }) => (
        <article className={`stat-item stat-${tone}`} key={label}>
          <div className="stat-topline">
            <span className="stat-icon"><Icon size={18} strokeWidth={2.2} /></span>
          </div>
          <strong className="stat-value" aria-live="polite">
            <AnimatedCounter value={value} loading={loading} error={error} />
          </strong>
          <span className="stat-label">{label}</span>
          <span className="stat-sub">{loading || error ? '—' : sub}</span>
        </article>
      ))}
    </section>
  )
}
