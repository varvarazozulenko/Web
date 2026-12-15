import { BookOpen, ChevronRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { navigation, workloadPath } from '../app/routes';

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const activePath = pathname.replace(/\/+$/, '');
  const group = navigation.find(({ items }) => items.some(({ path }) => path === activePath));
  const page = group?.items.find(({ path }) => path === activePath);

  useEffect(() => {
    document.title = page ? `${page.title} · Кафедра` : 'Кафедра';
  }, [page]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">Перейти к содержимому</a>
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link className="brand" to={workloadPath} onClick={() => setMenuOpen(false)}>
            <span className="brand-mark" aria-hidden="true"><BookOpen size={19} /></span>
            <span>Кафедра</span>
          </Link>
          <button
            className="icon-button menu-button"
            type="button"
            aria-controls="main-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        <nav id="main-navigation" className={`navigation${menuOpen ? ' navigation-open' : ''}`} aria-label="Разделы кафедры">
          {navigation.map(({ title, items }, index) => (
            <div className="nav-group" key={title} aria-labelledby={`nav-group-${index}`}>
              <h2 id={`nav-group-${index}`}>{title}</h2>
              <ul>
                {items.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <NavLink to={path} onClick={() => setMenuOpen(false)}>
                      <Icon aria-hidden="true" size={18} />
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        {group && page && (
          <div className="topbar">
            <div className="topbar-inner">
              <span>{group.title}</span>
              <span className="crumb-slash">/</span>
              <strong>{page.label}</strong>
            </div>
          </div>
        )}
        <main className="main-content" id="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
