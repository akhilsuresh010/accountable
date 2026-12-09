import { Link, NavLink } from 'react-router';
import GlobalSearch from './GlobalSearch';
import UserMenu from './UserMenu';

const TABS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/pipeline', label: 'Pipeline' },
  { to: '/deals', label: 'Deals' },
  { to: '/contacts', label: 'Contacts' },
  { to: '/organizations', label: 'Organizations' },
];

export default function TopBar() {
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
        <div className="topbar-actions">
          <GlobalSearch />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
