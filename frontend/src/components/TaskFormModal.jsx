import { useEffect, useRef, useState } from 'react'
import { CalendarDays, X } from 'lucide-react'

const emptyTask = {
  title: '',
  description: '',
  status: 'Pending',
  priority: 'Medium',
  dueDate: '',
}

function initialValues(task) {
  if (!task) return emptyTask
  return {
    title: task.title || '',
    description: task.description || '',
    status: task.status || 'Pending',
    priority: task.priority || 'Medium',
    dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : '',
  }
}

export default function TaskFormModal({ task, onClose, onSubmit }) {
  const [values, setValues] = useState(() => initialValues(task))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dialogRef = useRef(null)
  const openerRef = useRef(document.activeElement)
  const onCloseRef = useRef(onClose)
  const savingRef = useRef(saving)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    savingRef.current = saving
  }, [saving])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const opener = openerRef.current
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !savingRef.current) onCloseRef.current()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus()
      }
    }
  }, [])

  const containFocus = (event) => {
    if (event.key !== 'Tab') return
    const focusable = [...dialogRef.current.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
    )]
    if (focusable.length === 0) {
      event.preventDefault()
      return
    }

    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
      event.preventDefault()
      first.focus()
    }
  }

  const updateField = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSubmit({ ...values, title: values.title.trim(), dueDate: values.dueDate || null })
    } catch (submitError) {
      setError(submitError.message || 'The task could not be saved. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section
        ref={dialogRef}
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        aria-describedby={error ? 'task-form-error' : undefined}
        onKeyDown={containFocus}
      >
        <header className="modal-header">
          <div>
            <span className="eyebrow">TASK DETAILS</span>
            <h2 id="task-form-title">{task ? 'Edit task' : 'Create a task'}</h2>
            <p>{task ? 'Make an update to keep work moving.' : 'Capture the next thing you want to get done.'}</p>
          </div>
          <button className="icon-button modal-close" type="button" onClick={onClose} disabled={saving} aria-label="Close task form"><X size={19} /></button>
        </header>

        <form className="task-form" onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Task title <b aria-hidden="true">*</b></span>
            <input autoFocus disabled={saving} name="title" value={values.title} onChange={updateField} maxLength={140} placeholder="e.g. Prepare the launch brief" required />
          </label>
          <label className="form-field">
            <span>Description</span>
            <textarea disabled={saving} name="description" value={values.description} onChange={updateField} rows={3} maxLength={1200} placeholder="Add context, notes, or a helpful next step" />
          </label>
          <div className="form-grid">
            <label className="form-field">
              <span>Status</span>
              <select disabled={saving} name="status" value={values.status} onChange={updateField}>
                <option>Pending</option><option>In Progress</option><option>Completed</option>
              </select>
            </label>
            <label className="form-field">
              <span>Priority</span>
              <select disabled={saving} name="priority" value={values.priority} onChange={updateField}>
                <option>Low</option><option>Medium</option><option>High</option>
              </select>
            </label>
          </div>
          <label className="form-field">
            <span>Due date</span>
            <span className="date-input-wrap"><CalendarDays size={16} aria-hidden="true" /><input disabled={saving} type="date" name="dueDate" value={values.dueDate} onChange={updateField} /></span>
          </label>
          {error && <p className="form-error" id="task-form-error" role="alert">{error}</p>}
          <footer className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="primary-button" type="submit" disabled={saving || !values.title.trim()}>
              {saving && <span className="button-spinner" aria-hidden="true" />}
              {saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}
