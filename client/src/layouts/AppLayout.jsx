import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, FolderKanban, Github, LayoutDashboard, LogOut, ListTodo } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'My tasks', icon: ListTodo },
  { to: '/integrations', label: 'GitHub', icon: Github },
];

function getHeading(pathname) {
  if (pathname.startsWith('/projects/')) return 'Project workspace';
  if (pathname === '/projects') return 'Projects';
  if (pathname === '/tasks') return 'My tasks';
  if (pathname === '/integrations') return 'GitHub integration';
  return 'Overview';
}

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const heading = getHeading(location.pathname);

  function handleSignOut() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand"><span className="brand-mark"><Activity size={19} /></span><span>devtrack<span className="brand-period">.</span></span></NavLink>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
              {label === 'My tasks' && <span className="nav-hint">⌘ 2</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><div className="tip-spark">✳</div><strong>Make progress visible.</strong><p>Small steps add up to shipped work.</p></div>
          <button className="profile-button" onClick={handleSignOut} title="Sign out">
            <span className="avatar">{initials(user?.name)}</span>
            <span className="profile-copy"><strong>{user?.name || 'Developer'}</strong><small>{user?.email}</small></span>
            <LogOut size={16} className="profile-logout" />
          </button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div><span className="breadcrumb-muted">Workspace</span><span className="breadcrumb-divider">/</span><strong>{heading}</strong></div>
          <div className="topbar-actions"><span className="today-label">Your work, in focus</span><span className="topbar-avatar">{initials(user?.name)}</span></div>
        </header>
        <div className="page-content"><Outlet /></div>
        <footer className="app-footer"><span>© {new Date().getFullYear()} DevTrack</span><span>Build steadily. Ship confidently.</span></footer>
      </main>
    </div>
  );
}
