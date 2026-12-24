import { Check, LayoutDashboard, ListChecks, LogOut } from 'lucide-react'
import { NavLink } from 'react-router-dom'

export default function Sidebar({ user, onLogout }) {
  return (
    <aside className="sidebar">
      <NavLink className="brand" to="/" aria-label="TaskFlow dashboard">
        <span className="brand-mark"><Check size={19} strokeWidth={3} /></span>
        <span>taskflow<span className="brand-period">.</span></span>
      </NavLink>

      <div className="sidebar-label"><span className="sidebar-label-rule" />Workspace</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <NavLink end to="/" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
          <LayoutDashboard size={18} strokeWidth={1.8} />
          <span>Overview</span>
          <span className="nav-active-indicator" aria-hidden="true" />
        </NavLink>
        <NavLink to="/tasks" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
          <ListChecks size={18} strokeWidth={1.8} />
          <span>All tasks</span>
          <span className="nav-active-indicator" aria-hidden="true" />
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <span className="workspace-avatar">{user.email.slice(0, 1).toUpperCase()}</span>
        <span className="workspace-copy">
          <strong>Your workspace</strong>
          <span>{user.email}</span>
        </span>
        <button className="icon-button sidebar-signout" type="button" onClick={onLogout} aria-label="Sign out" title="Sign out">
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  )
}
