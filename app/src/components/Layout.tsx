import { NavLink, Outlet } from 'react-router-dom'

export function Layout() {
  return (
    <div className="app">
      <Outlet />
      <nav className="tabbar" aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/workouts">Workouts</NavLink>
      </nav>
    </div>
  )
}
