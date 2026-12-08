import { Link, NavLink, Outlet } from 'react-router-dom'
import { Icon } from './Icon'

/** Detail screens: no tab bar, only back. */
export function BareLayout() {
  return (
    <div className="app">
      <Outlet />
    </div>
  )
}

/** Tab screens (Home, Workouts): floating tab bar with Home, Workouts and a gradient "+". */
export function TabLayout() {
  return (
    <div className="app">
      <Outlet />
      <div className="dock dock-tabs">
        <nav className="tabbar" aria-label="Main">
          <NavLink to="/" end className="tab">
            <Icon name="home" stroke={2.2} />
            <span>Home</span>
          </NavLink>
          <NavLink to="/workouts" className="tab">
            <Icon name="dumbbell" stroke={2.2} />
            <span>Workouts</span>
          </NavLink>
          <NavLink to="/workouts/new" className="tab-plus" aria-label="New workout">
            <Icon name="plus" size={24} stroke={2.8} />
          </NavLink>
        </nav>
      </div>
    </div>
  )
}

export function BackLink({ to, label = 'Back' }: { to: string; label?: string }) {
  return (
    <Link to={to} className="icon-btn" aria-label={label}>
      <Icon name="back" />
    </Link>
  )
}
