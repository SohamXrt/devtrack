import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, CircleAlert, Clock3, FolderKanban, ListTodo, Plus, Target, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { formatDate, isOverdue, titleCase } from '../utils/format';
import EmptyState from '../components/EmptyState';

function StatCard({ icon: Icon, label, value, detail, tone }) {
  return <article className={`stat-card stat-${tone}`}><div className="stat-top"><span className="stat-icon"><Icon size={18} /></span><span className="stat-detail">{detail}</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div></article>;
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => setDashboard(data.data)).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-state"><span className="spinner" />Loading your workspace…</div>;
  if (error) return <div className="page-error">{error} <button className="text-button" onClick={() => window.location.reload()}>Retry</button></div>;
  const stats = dashboard?.stats || {};
  const completion = stats.completionRate || 0;

  return (
    <div className="page-stack">
      <section className="page-intro intro-row"><div><span className="eyebrow">{new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date()).toUpperCase()}, YOUR WORK AT A GLANCE</span><h1>Good work starts with <span>clarity.</span></h1><p>Here’s what’s moving, what’s next and where you might need to step in.</p></div><Link to="/projects" className="button button-primary"><Plus size={17} /> New project</Link></section>
      <section className="stats-grid">
        <StatCard icon={FolderKanban} label="Active projects" value={stats.activeProjectCount ?? 0} detail={`${stats.projectCount ?? 0} total`} tone="violet" />
        <StatCard icon={ListTodo} label="Open tasks" value={Math.max(0, (stats.total || 0) - (stats.completed || 0))} detail={`${stats.total || 0} tracked`} tone="blue" />
        <StatCard icon={CircleAlert} label="Blocked tasks" value={stats.blocked ?? 0} detail="Need attention" tone="rose" />
        <StatCard icon={Clock3} label="Overdue tasks" value={stats.overdue ?? 0} detail="Past due date" tone="amber" />
      </section>
      <section className="dashboard-grid">
        <div className="panel progress-panel">
          <div className="section-heading"><div><span className="section-kicker">YOUR MOMENTUM</span><h2>Task completion</h2></div><span className="tiny-badge"><TrendingUp size={13} /> Overall</span></div>
          <div className="completion-layout"><div className="completion-ring" style={{ '--progress': `${completion}%` }}><div><strong>{completion}%</strong><span>completed</span></div></div><div className="completion-copy"><strong>{stats.completed || 0} <span>of {stats.total || 0} tasks done</span></strong><p>{completion >= 75 ? 'You’re close to the finish line. Keep the momentum going.' : completion >= 35 ? 'Steady progress. A little focus goes a long way.' : 'Every completed task is a step forward. Start with one.'}</p><Link to="/tasks" className="inline-link">View all tasks <ArrowRight size={14} /></Link></div></div>
          <div className="progress-legend"><span><i className="legend-complete" /> Completed</span><span><i className="legend-open" /> In progress / open</span></div>
        </div>
        <div className="panel focus-panel"><div className="section-heading"><div><span className="section-kicker">LOOK AHEAD</span><h2>Coming up</h2></div><span className="panel-icon"><Target size={17} /></span></div>
          {dashboard?.dueSoon?.length ? <div className="upcoming-list">{dashboard.dueSoon.map((task) => <div className="upcoming-item" key={task._id}><span className={`upcoming-dot ${task.priority}`} /><div className="upcoming-copy"><strong>{task.title}</strong><small>{task.project?.name || 'Unassigned project'}</small></div><span className="upcoming-date">{formatDate(task.dueDate)}</span></div>)}</div> : <p className="muted-paragraph">Nothing due in the next seven days. A little breathing room.</p>}
        </div>
      </section>
      <section className="panel project-panel"><div className="section-heading"><div><span className="section-kicker">KEEP THE BIG PICTURE</span><h2>Active projects</h2></div><Link to="/projects" className="inline-link">All projects <ArrowRight size={14} /></Link></div>
        {dashboard?.recentProjects?.length ? <div className="project-mini-grid">{dashboard.recentProjects.map((project) => <Link to={`/projects/${project._id}`} className="project-mini-card" key={project._id}><div className={`project-color color-${project.color}`}><FolderKanban size={17} /></div><div className="project-mini-copy"><strong>{project.name}</strong><small>{project.dueDate ? `Due ${formatDate(project.dueDate, { month: 'short', day: 'numeric', year: 'numeric' })}` : 'No deadline set'}</small></div><ArrowUpRight size={16} className="muted-icon" /></Link>)}</div> : <EmptyState title="Your next project starts here" description="Create a project to give your work a home." action={<Link to="/projects" className="button button-secondary"><Plus size={15} /> Create project</Link>} />}
      </section>
      <section className="panel recent-panel"><div className="section-heading"><div><span className="section-kicker">LATEST ACTIVITY</span><h2>Recently updated tasks</h2></div><Link to="/tasks" className="inline-link">Open task list <ArrowRight size={14} /></Link></div>
        {dashboard?.recentTasks?.length ? <div className="recent-table-wrap"><table className="recent-table"><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Due date</th></tr></thead><tbody>{dashboard.recentTasks.map((task) => <tr key={task._id}><td><strong>{task.title}</strong>{task.status === 'blocked' && <span className="table-flag">Blocked</span>}</td><td>{task.project?.name || '—'}</td><td><span className={`status-pill status-${task.status}`}>{titleCase(task.status)}</span></td><td className={isOverdue(task.dueDate, task.status) ? 'overdue' : ''}>{formatDate(task.dueDate)}</td></tr>)}</tbody></table></div> : <p className="muted-paragraph">Your latest task updates will appear here.</p>}
      </section>
    </div>
  );
}
