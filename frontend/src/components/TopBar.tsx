import { Moon, Sun } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { useTheme } from '../theme/theme';

const TABS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/pipeline', label: 'Pipeline' },
  { to: '/deals', label: 'Deals' },
  { to: '/contacts', label: 'Contacts' },
  { to: '/organizations', label: 'Organizations' },
];

export default function TopBar() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <header className="topbar">
      <div className="topbar-in">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
          </span>
          Accountable
        </Link>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          className="icon-btn theme-toggle"
          onClick={toggleTheme}
          aria-label={label}
          title={label}
        >
          {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
