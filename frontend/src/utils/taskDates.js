export function localDateFromValue(value) {
  if (!value) return null

  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/)
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDueDate(value) {
  const date = localDateFromValue(value)
  if (!date) return 'No due date'

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(date)
}

export function isTaskOverdue(task) {
  if (!task.dueDate || task.status === 'Completed') return false

  const dueDate = localDateFromValue(task.dueDate)
  if (!dueDate) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  dueDate.setHours(0, 0, 0, 0)
  return dueDate < today
}
