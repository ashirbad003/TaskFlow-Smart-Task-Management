import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CalendarDays, Check, LogOut, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { authApi, tasksApi } from './api/tasks'
import Sidebar from './components/Sidebar'
import StatsGrid from './components/StatsGrid'
import DashboardInsights from './components/DashboardInsights'
import TaskFormModal from './components/TaskFormModal'
import TaskList from './components/TaskList'
import Footer from './components/Footer'
import AuthForm from './components/AuthForm'
import ThemeToggle from './components/ThemeToggle'
import {
  AstronautIllustration,
  MountainIllustration,
  PlanetIllustration,
  TargetIllustration,
} from './components/Illustrations'
import './App.css'

function getInitialTheme() {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  try {
    const savedTheme = window.localStorage.getItem('taskflow-theme')
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
  } catch {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : systemTheme
  }
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : systemTheme
}

function Workspace({ user, onLogout, onUnauthenticated, theme, onToggleTheme }) {
  const location = useLocation()
  const tasksPage = location.pathname === '/tasks'
  const [tasks, setTasks] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 100, total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [loadMoreError, setLoadMoreError] = useState('')
  const [summary, setSummary] = useState(null)
  const [summaryError, setSummaryError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [priorityFilter, setPriorityFilter] = useState('All priorities')
  const [page, setPage] = useState(1)
  const [loadMoreRetryKey, setLoadMoreRetryKey] = useState(0)
  const [editor, setEditor] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    let active = true
    const requestPage = page === 1
    tasksApi.list({
      page,
      search: search.trim(),
      status: statusFilter === 'All statuses' ? undefined : statusFilter,
      priority: priorityFilter === 'All priorities' ? undefined : priorityFilter,
    })
      .then(({ items, pagination: resultPagination }) => {
        if (active) {
          setTasks((current) => requestPage
            ? items
            : [...current, ...items.filter((item) => !current.some((existing) => (existing._id || existing.id) === (item._id || item.id)))])
          setPagination(resultPagination)
        }
      })
      .catch((error) => {
        if (active) {
          if (requestPage) setLoadError(error.message)
          else setLoadMoreError(error.message)
          if (error.status === 401) onUnauthenticated()
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
          setLoadingMore(false)
        }
      })

    return () => { active = false }
  }, [loadMoreRetryKey, page, priorityFilter, reloadKey, onUnauthenticated, search, statusFilter])

  useEffect(() => {
    let active = true
    tasksApi.stats()
      .then((stats) => {
        if (active) {
          setSummary(stats)
          setSummaryError(false)
        }
      })
      .catch((error) => {
        if (active) {
          setSummaryError(true)
          if (error.status === 401) onUnauthenticated()
        }
      })
    return () => { active = false }
  }, [reloadKey, onUnauthenticated])

  const hasFilters = Boolean(search.trim() || statusFilter !== 'All statuses' || priorityFilter !== 'All priorities')
  const visibleTasks = tasksPage ? tasks : tasks.slice(0, 5)
  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())

  const saveTask = async (values) => {
    if (!editor) return
    if (editor.task) {
      await tasksApi.update(editor.task._id || editor.task.id, values)
    } else {
      await tasksApi.create(values)
    }
    setEditor(null)
    setPage(1)
    setLoading(true)
    setLoadError('')
    setReloadKey((key) => key + 1)
    setNotice({ type: 'success', text: editor.task ? 'Task updated.' : 'Task created.' })
  }

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return
    const id = task._id || task.id
    setDeletingId(id)
    setNotice(null)
    try {
      await tasksApi.remove(id)
      setPage(1)
      setLoading(true)
      setLoadError('')
      setReloadKey((key) => key + 1)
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
    setPage(1)
    setTasks([])
    setLoading(true)
    setLoadError('')
    setLoadMoreError('')
  }
  const updateTaskQuery = (update) => {
    update()
    setPage(1)
    setTasks([])
    setLoading(true)
    setLoadError('')
    setLoadMoreError('')
  }
  const loadMore = () => {
    if (!loadingMore && pagination.page < pagination.pages) {
      setLoadingMore(true)
      setLoadMoreError('')
      setPage(pagination.page + 1)
      setLoadMoreRetryKey((key) => key + 1)
    }
  }

  const displayName = user?.email ? user.email.split('@')[0].replace(/^./, (c) => c.toUpperCase()) : 'there'

  return (
    <div className="app-shell">
      <div className="workspace-atmosphere" aria-hidden="true">
        <span className="ambient-shape ambient-shape-one" />
        <span className="ambient-shape ambient-shape-two" />
        <span className="ambient-shape ambient-shape-three" />
      </div>
      <Sidebar user={user} onLogout={onLogout} />
      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-context">
            <span className="topbar-kicker"><span className="topbar-live-dot" />MY WORKSPACE</span>
            <span className="topbar-date"><CalendarDays size={15} aria-hidden="true" />{today}</span>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} aria-hidden="true" />
              <input aria-label="Search tasks" placeholder="Search tasks" value={search} onChange={(event) => updateTaskQuery(() => setSearch(event.target.value))} />
              {search && <button className="search-clear" type="button" onClick={() => updateTaskQuery(() => setSearch(''))} aria-label="Clear search"><X size={15} /></button>}
            </label>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button className="primary-button topbar-add" type="button" onClick={() => setEditor({ task: null })} aria-label="New task">
              <Plus size={17} strokeWidth={2.2} /><span>New task</span>
            </button>
            <div className="account-chip" title={user.email}>
              <span className="account-avatar" aria-hidden="true">{user.email.slice(0, 1).toUpperCase()}</span>
              <span className="account-email">{user.email}</span>
            </div>
            <button className="secondary-button signout-button" type="button" onClick={onLogout} aria-label={`Sign out ${user.email}`} title="Sign out">
              <LogOut size={16} /><span>Sign out</span>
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
            <div className="welcome-copy">
              <span className="eyebrow">{tasksPage ? 'YOUR TASK LIBRARY' : `WELCOME BACK, ${displayName.toUpperCase()}`}</span>
              <h1>{tasksPage ? 'All tasks' : 'Workspace overview'}</h1>
              <p>{tasksPage ? 'Search, filter, and manage every task in your workspace.' : (theme === 'dark' ? 'Let’s achieve more together.' : 'Let’s get more things done today.')}</p>
            </div>
            {!tasksPage && (
              <div className="welcome-hero-art">
                {theme === 'dark' ? <PlanetIllustration /> : <AstronautIllustration />}
              </div>
            )}
          </section>

          {!tasksPage && (
            <>
              <StatsGrid stats={summary} loading={loading} error={summaryError} />
              <section className="productivity-banner" aria-label="Productivity highlight">
                <div className="banner-copy">
                  <h2>{theme === 'dark' ? 'Dream Big, Plan Better!' : 'Stay Productive!'}</h2>
                  <p>{theme === 'dark' ? 'Your productivity journey continues..' : 'You’re doing great! Keep going!'}</p>
                </div>
                <div className="banner-art">
                  {theme === 'dark' ? <MountainIllustration /> : <TargetIllustration />}
                </div>
                <Link className="banner-cta" to="/tasks">
                  View Insights <ArrowRight size={15} />
                </Link>
              </section>
            </>
          )}

          <div className={!tasksPage ? 'dashboard-lower-grid' : undefined}>
            {!tasksPage && <DashboardInsights stats={summary} loading={loading} error={summaryError} />}

          <section className="tasks-section" aria-labelledby="tasks-heading">
            <div className="section-heading">
              <div>
                <div className="section-title-line">
                  <h2 id="tasks-heading">{tasksPage ? 'Task list' : 'Recent tasks'}</h2>
                  {!loading && <span className="result-count">{tasksPage ? `${tasks.length} of ${pagination.total}` : `${Math.min(tasks.length, 5)} of ${pagination.total}`}</span>}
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
                  <select value={statusFilter} onChange={(event) => updateTaskQuery(() => setStatusFilter(event.target.value))}>
                    <option>All statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option>
                  </select>
                </label>
                <label className="filter-select">
                  <span className="sr-only">Filter by priority</span>
                  <select value={priorityFilter} onChange={(event) => updateTaskQuery(() => setPriorityFilter(event.target.value))}>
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
                setPage(1)
                setReloadKey((key) => key + 1)
              }}
              loadingMore={loadingMore}
              loadMoreError={loadMoreError}
              onLoadMore={loadMore}
              hasMore={tasksPage && pagination.page < pagination.pages}
              loadedCount={tasks.length}
              totalCount={pagination.total}
              showPagination={tasksPage}
              onEdit={(task) => setEditor({ task })}
              onDelete={deleteTask}
              deletingId={deletingId}
              emptyTitle={hasFilters ? 'No matching tasks' : 'Nothing on your list yet'}
              emptyMessage={hasFilters ? 'Try adjusting your search or filters.' : 'Add a task to give your next good idea a place to land.'}
            />
          </section>
          </div>
        </div>
        <Footer />
      </main>
      {editor && <TaskFormModal key={editor.task?._id || editor.task?.id || 'new'} task={editor.task} onClose={() => setEditor(null)} onSubmit={saveTask} />}
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [authStatus, setAuthStatus] = useState('loading')
  const [authError, setAuthError] = useState('')
  const [authRetryKey, setAuthRetryKey] = useState(0)
  const [theme, setTheme] = useState(getInitialTheme)
  const toggleTheme = useCallback(() => {
    setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark')
  }, [])
  const handleUnauthenticated = useCallback(() => {
    setUser(null)
    setAuthStatus('unauthenticated')
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    const themeColor = document.querySelector('meta[name="theme-color"]')
    if (themeColor) themeColor.content = theme === 'dark' ? '#10131d' : '#f4f5f8'
    try {
      window.localStorage.setItem('taskflow-theme', theme)
    } catch {
      return
    }
  }, [theme])

  useEffect(() => {
    let active = true
    authApi.currentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
          setAuthStatus('authenticated')
        }
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          setUser(null)
          setAuthStatus('unauthenticated')
        } else {
          setAuthError(error.message)
          setAuthStatus('error')
        }
      })

    return () => { active = false }
  }, [authRetryKey])

  useEffect(() => {
    const handleUnauthorized = () => {
      handleUnauthenticated()
    }
    window.addEventListener('taskflow:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('taskflow:unauthorized', handleUnauthorized)
  }, [handleUnauthenticated])

  const handleLogout = async () => {
    try {
      await authApi.logout()
      setUser(null)
      setAuthStatus('unauthenticated')
      setAuthError('')
    } catch (error) {
      setAuthError(error.message)
    }
  }

  if (authStatus === 'loading') {
    return (
      <main className="auth-page auth-state-page">
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
        <div className="auth-loading-panel" role="status">
          <span className="loading-orbit" aria-hidden="true" />
          <span>Checking your session…</span>
        </div>
      </main>
    )
  }
  if (authStatus === 'error') {
    return (
      <main className="auth-page auth-state-page">
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
        <section className="auth-card auth-error-card" role="alert">
          <span className="eyebrow">CONNECTION ISSUE</span>
          <h1>TaskFlow is unavailable</h1>
          <p className="form-error">{authError}</p>
          <button className="secondary-button" type="button" onClick={() => {
            setAuthError('')
            setAuthStatus('loading')
            setAuthRetryKey((key) => key + 1)
          }}>Try again</button>
        </section>
      </main>
    )
  }
  if (!user) {
    return <AuthForm theme={theme} onToggleTheme={toggleTheme} onAuthenticated={(authenticatedUser) => {
      setUser(authenticatedUser)
      setAuthStatus('authenticated')
      setAuthError('')
    }} />
  }

  return (
    <Routes>
      <Route path="/" element={<Workspace user={user} onLogout={handleLogout} onUnauthenticated={handleUnauthenticated} theme={theme} onToggleTheme={toggleTheme} />} />
      <Route path="/tasks" element={<Workspace user={user} onLogout={handleLogout} onUnauthenticated={handleUnauthenticated} theme={theme} onToggleTheme={toggleTheme} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
