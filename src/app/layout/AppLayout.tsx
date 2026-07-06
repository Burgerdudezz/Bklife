import { NavLink, Outlet } from 'react-router-dom'
import './AppLayout.css'

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/calendar', label: 'Calendar' },
  { to: '/budget', label: 'Budget' },
  { to: '/calories', label: 'Calories' },
  { to: '/settings', label: 'Settings' }
]

export const AppLayout = () => {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>Bklife</h1>
        <p className="subtitle">Personal life OS</p>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
