import { CircleCheck, Clock3, ListTodo, Loader2, TriangleAlert } from 'lucide-react'
import { isTaskOverdue } from '../utils/taskDates'

export default function StatsGrid({ tasks, loading, error }) {
  const metrics = [
    { label: 'Total tasks', value: tasks.length, icon: ListTodo, tone: 'slate' },
    { label: 'Completed', value: tasks.filter((task) => task.status === 'Completed').length, icon: CircleCheck, tone: 'emerald' },
    { label: 'In progress', value: tasks.filter((task) => task.status === 'In Progress').length, icon: Loader2, tone: 'blue' },
    { label: 'Pending', value: tasks.filter((task) => task.status === 'Pending').length, icon: Clock3, tone: 'amber' },
    { label: 'Overdue', value: tasks.filter(isTaskOverdue).length, icon: TriangleAlert, tone: 'rose' },
  ]

  return (
    <section className="stats-grid" aria-label="Task summary">
      {metrics.map(({ label, value, icon: Icon, tone }) => (
        <article className={`stat-item stat-${tone}`} key={label}>
          <div className="stat-topline">
            <span className="stat-label">{label}</span>
            <span className="stat-icon"><Icon size={16} strokeWidth={2} /></span>
          </div>
          <strong className="stat-value" aria-live="polite">{loading || error ? '—' : value}</strong>
        </article>
      ))}
    </section>
  )
}
