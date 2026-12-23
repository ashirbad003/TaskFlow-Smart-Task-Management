import { Check, LayoutDashboard, ListChecks } from 'lucide-react'
import { NavLink } from 'react-router-dom'

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <NavLink className="brand" to="/" aria-label="TaskFlow dashboard">
        <span className="brand-mark"><Check size={19} strokeWidth={3} /></span>
        <span>taskflow<span className="brand-period">.</span></span>
      </NavLink>

      <div className="sidebar-label">Workspace</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <NavLink end to="/" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
          <LayoutDashboard size={18} strokeWidth={1.8} />
          <span>Overview</span>
        </NavLink>
        <NavLink to="/tasks" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
          <ListChecks size={18} strokeWidth={1.8} />
          <span>All tasks</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <span className="workspace-avatar">T</span>
        <span className="workspace-copy">
          <strong>TaskFlow</strong>
          <span>Personal workspace</span>
        </span>
        <span className="workspace-presence" aria-label="Workspace active" />
      </div>
    </aside>
  )
}
