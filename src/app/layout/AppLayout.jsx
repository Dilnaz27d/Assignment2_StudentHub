import { NavLink, Outlet } from 'react-router-dom';

const LINKS = [
  { to: '/students', label: 'Students' },
  { to: '/analytics', label: 'Analytics' },
];

// Каркас страницы: верхняя панель с навигацией и текущая страница.
export function AppLayout({ version = 'initial' }) {
  return (
    <div className="app">
      <header className="topbar">
        <span className="topbar__logo">StudentHub</span>
        <nav className="topbar__nav">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `topbar__link ${isActive ? 'topbar__link--active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <span className={`version version--${version}`}>{version} version</span>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
