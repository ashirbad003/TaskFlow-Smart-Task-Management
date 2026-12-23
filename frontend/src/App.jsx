import { useEffect, useState } from 'react'
import { ArrowRight, Check, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { tasksApi } from './api/tasks'
import Sidebar from './components/Sidebar'
import StatsGrid from './components/StatsGrid'
import DashboardInsights from './components/DashboardInsights'
import TaskFormModal from './components/TaskFormModal'
import TaskList from './components/TaskList'
import Footer from './components/Footer'
import './App.css'

function Workspace() {
  const location = useLocation()
  const tasksPage = location.pathname === '/tasks'
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [priorityFilter, setPriorityFilter] = useState('All priorities')
  const [editor, setEditor] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    let active = true
    tasksApi.list()
      .then((items) => {
        if (active) setTasks(items)
      })
      .catch((error) => {
        if (active) setLoadError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [reloadKey])

  const normalizedSearch = search.trim().toLowerCase()
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = !normalizedSearch
      || `${task.title || ''} ${task.description || ''}`.toLowerCase().includes(normalizedSearch)
    const matchesStatus = statusFilter === 'All statuses' || task.status === statusFilter
    const matchesPriority = priorityFilter === 'All priorities' || task.priority === priorityFilter
    return matchesSearch && matchesStatus && matchesPriority
  })
  const visibleTasks = tasksPage ? filteredTasks : filteredTasks.slice(0, 5)
  const hasFilters = Boolean(normalizedSearch || statusFilter !== 'All statuses' || priorityFilter !== 'All priorities')
  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  const saveTask = async (values) => {
    if (!editor) return
    const savedTask = editor.task
      ? await tasksApi.update(editor.task._id || editor.task.id, values)
      : await tasksApi.create(values)

    setTasks((current) => editor.task
      ? current.map((task) => (task._id || task.id) === (savedTask._id || savedTask.id) ? savedTask : task)
      : [savedTask, ...current])
    setEditor(null)
    setNotice({ type: 'success', text: editor.task ? 'Task updated.' : 'Task created.' })
  }

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return
    const id = task._id || task.id
    setDeletingId(id)
    setNotice(null)
    try {
      await tasksApi.remove(id)
      setTasks((current) => current.filter((item) => (item._id || item.id) !== id))
      setNotice({ type: 'success', text: 'Task deleted.' })
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setDeletingId(null)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('All statuses')
    setPriorityFilter('All priorities')
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-context">
            <span className="topbar-kicker">MY WORKSPACE</span>
            <span className="topbar-date">{today}</span>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} aria-hidden="true" />
              <input aria-label="Search tasks" placeholder="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} />
              {search && <button className="search-clear" type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
            </label>
            <button className="primary-button topbar-add" type="button" onClick={() => setEditor({ task: null })} aria-label="New task">
              <Plus size={17} strokeWidth={2.2} /><span>New task</span>
            </button>
          </div>
        </header>

        <div className="main-content">
          {notice && (
            <div className={`notice notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
              {notice.type === 'success' ? <Check size={16} /> : <SlidersHorizontal size={16} />}
              <span>{notice.text}</span>
              <button type="button" className="notice-dismiss" onClick={() => setNotice(null)} aria-label="Dismiss message"><X size={15} /></button>
            </div>
          )}

          <section className="welcome-row">
            <div>
              <span className="eyebrow">{tasksPage ? 'TASK MANAGEMENT' : `${greeting.toUpperCase()}`}</span>
              <h1>{tasksPage ? 'All tasks' : 'Workspace overview'}</h1>
              <p>{tasksPage ? 'Search, filter, and manage every task in your workspace.' : 'Track progress, priorities, and upcoming deadlines at a glance.'}</p>
            </div>
            {!tasksPage && <div className="live-indicator"><span className="live-dot" aria-hidden="true" />Live MongoDB Sync</div>}
          </section>

          {!tasksPage && (
            <>
              <StatsGrid tasks={tasks} loading={loading} error={Boolean(loadError)} />
              <DashboardInsights tasks={tasks} loading={loading} error={Boolean(loadError)} />
            </>
          )}

          <section className="tasks-section" aria-labelledby="tasks-heading">
            <div className="section-heading">
              <div>
                <div className="section-title-line">
                  <h2 id="tasks-heading">{tasksPage ? 'Task list' : 'Recent tasks'}</h2>
                  {!loading && <span className="result-count">{tasksPage ? filteredTasks.length : Math.min(filteredTasks.length, 5)}{tasksPage ? '' : ` of ${tasks.length}`}</span>}
                </div>
                <p>{tasksPage ? 'The details, priorities, and due dates that keep work moving.' : 'A quick look at what’s on your plate.'}</p>
              </div>
              {tasksPage ? (
                hasFilters && <button className="text-button clear-filters" type="button" onClick={clearFilters}><X size={14} />Clear filters</button>
              ) : (
                <Link className="text-button view-all" to="/tasks">View all tasks <ArrowRight size={15} /></Link>
              )}
            </div>

            {tasksPage && (
              <div className="filter-bar" aria-label="Filter tasks">
                <span className="filter-label"><SlidersHorizontal size={15} />Filter by</span>
                <label className="filter-select">
                  <span className="sr-only">Filter by status</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option>All statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option>
                  </select>
                </label>
                <label className="filter-select">
                  <span className="sr-only">Filter by priority</span>
                  <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
                    <option>All priorities</option><option>Low</option><option>Medium</option><option>High</option>
                  </select>
                </label>
              </div>
            )}

            <TaskList
              tasks={visibleTasks}
              loading={loading}
              error={loadError}
              onRetry={() => {
                setLoadError('')
                setLoading(true)
                setReloadKey((key) => key + 1)
              }}
              onEdit={(task) => setEditor({ task })}
              onDelete={deleteTask}
              deletingId={deletingId}
              emptyTitle={hasFilters ? 'No matching tasks' : 'Nothing on your list yet'}
              emptyMessage={hasFilters ? 'Try adjusting your search or filters.' : 'Add a task to give your next good idea a place to land.'}
            />
          </section>
        </div>
        <Footer />
      </main>
      {editor && <TaskFormModal key={editor.task?._id || editor.task?.id || 'new'} task={editor.task} onClose={() => setEditor(null)} onSubmit={saveTask} />}
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Workspace />} />
      <Route path="/tasks" element={<Workspace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
