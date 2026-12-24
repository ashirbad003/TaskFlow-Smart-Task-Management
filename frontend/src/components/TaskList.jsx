import { CalendarDays, CircleAlert, Inbox, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { formatDueDate, isTaskOverdue } from '../utils/taskDates'

function LoadingRows() {
  return (
    <div className="loading-rows" aria-label="Loading tasks" role="status">
      {[0, 1, 2, 3].map((row) => (
        <div className="loading-row" key={row}>
          <span className="skeleton skeleton-title" />
          <span className="skeleton skeleton-short" />
          <span className="skeleton skeleton-medium" />
          <span className="skeleton skeleton-short" />
        </div>
      ))}
    </div>
  )
}

function TaskRow({ task, onEdit, onDelete, deleting }) {
  const overdue = isTaskOverdue(task)

  return (
    <article className="task-row">
      <div className="task-main">
        <span className={`task-marker${task.status === 'Completed' ? ' is-complete' : ''}`} aria-hidden="true" />
        <div className="task-copy">
          <button className="task-title" type="button" onClick={() => onEdit(task)}>{task.title}</button>
          <p>{task.description || 'No description added'}</p>
        </div>
      </div>
      <div className={`task-date${overdue ? ' is-overdue' : ''}`}>
        <span className="mobile-cell-label">Due date</span>
        <CalendarDays size={15} aria-hidden="true" />
        <span>{formatDueDate(task.dueDate)}</span>
      </div>
      <div className="task-status-cell">
        <span className="mobile-cell-label">Status</span>
        <span className={`status-badge status-${task.status?.toLowerCase().replaceAll(' ', '-') || 'pending'}`}>
          <span className="badge-dot" />{task.status || 'Pending'}
        </span>
      </div>
      <div className="task-priority-cell">
        <span className="mobile-cell-label">Priority</span>
        <span className={`priority-label priority-${task.priority?.toLowerCase() || 'medium'}`}>
          <span className="priority-mark" />{task.priority || 'Medium'}
        </span>
      </div>
      <div className="task-actions">
        <button className="icon-button" type="button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} title="Edit task">
          <Pencil size={16} />
        </button>
        <button className="icon-button danger-hover" type="button" onClick={() => onDelete(task)} disabled={deleting} aria-label={`Delete ${task.title}`} title="Delete task">
          {deleting ? <RefreshCw className="spin" size={16} /> : <Trash2 size={16} />}
        </button>
      </div>
    </article>
  )
}

export default function TaskList({
  tasks, loading, error, onRetry, onEdit, onDelete, deletingId, emptyTitle, emptyMessage,
  loadingMore, loadMoreError, onLoadMore, hasMore, loadedCount, totalCount, showPagination,
}) {
  if (loading) return <LoadingRows />

  if (error) {
    return (
      <div className="list-state list-error" role="alert">
        <span className="state-icon"><CircleAlert size={20} /></span>
        <div><strong>Tasks are unavailable</strong><p>{error}</p></div>
        <button className="secondary-button state-retry" type="button" onClick={onRetry}><RefreshCw size={15} />Try again</button>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="list-state list-empty">
        <span className="state-icon"><Inbox size={21} /></span>
        <div><strong>{emptyTitle}</strong><p>{emptyMessage}</p></div>
      </div>
    )
  }

  return (
    <div className="task-list" role="list" aria-label="Tasks">
      <div className="task-grid-head" aria-hidden="true">
        <span>Task</span><span>Due date</span><span>Status</span><span>Priority</span><span />
      </div>
      {tasks.map((task) => (
        <div role="listitem" key={task._id || task.id}>
          <TaskRow
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
            deleting={deletingId === (task._id || task.id)}
          />
        </div>
      ))}
      {loadMoreError && <p className="form-error" role="alert">{loadMoreError}</p>}
      {showPagination && (
        <div className="task-pagination">
          <span aria-live="polite">Showing {loadedCount} of {totalCount}</span>
          {hasMore && (
            <button className="secondary-button" type="button" onClick={onLoadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading…' : 'Load more tasks'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
