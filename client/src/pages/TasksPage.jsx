import { useCallback, useEffect, useState } from 'react';
import { Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { formatDate, isOverdue, titleCase } from '../utils/format';
import Toast from '../components/Toast';
import EmptyState from '../components/EmptyState';

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [project, setProject] = useState('all');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'all') params.set('status', status);
      if (priority !== 'all') params.set('priority', priority);
      if (project !== 'all') params.set('project', project);
      const [{ data: taskResponse }, { data: projectResponse }] = await Promise.all([
        api.get(`/tasks?${params.toString()}`), api.get('/projects'),
      ]);
      setTasks(taskResponse.data);
      setProjects(projectResponse.data);
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setLoading(false); }
  }, [search, status, priority, project]);

  useEffect(() => { const timer = window.setTimeout(load, 250); return () => window.clearTimeout(timer); }, [load]);

  async function changeStatus(taskId, nextStatus) {
    const payload = { status: nextStatus };
    if (nextStatus === 'blocked') {
      const reason = window.prompt('Why is this task blocked?');
      if (!reason?.trim()) return;
      payload.blockedReason = reason.trim();
    }
    try {
      await api.patch(`/tasks/${taskId}`, payload);
      setToast({ type: 'success', message: 'Task status updated.' });
      await load();
    } catch (error) { setToast({ type: 'error', message: getErrorMessage(error) }); }
  }

  async function deleteTask(taskId) {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((current) => current.filter((task) => task._id !== taskId));
      setToast({ type: 'success', message: 'Task deleted.' });
    } catch (error) { setToast({ type: 'error', message: getErrorMessage(error) }); }
  }

  return (
    <div className="page-stack">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="page-intro"><span className="eyebrow">ONE LIST, CLEAR PRIORITIES</span><h1>All your tasks, <span>in focus.</span></h1><p>Find the next useful action and keep work moving.</p></section>
      <section className="panel task-list-panel">
        <div className="task-filter-bar"><div className="search-field task-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks…" aria-label="Search tasks" /></div><div className="filter-controls"><label className="sr-only" htmlFor="status-filter">Filter by status</label><select id="status-filter" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="todo">To do</option><option value="in_progress">In progress</option><option value="review">Review</option><option value="done">Done</option><option value="blocked">Blocked</option></select><label className="sr-only" htmlFor="priority-filter">Filter by priority</label><select id="priority-filter" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="all">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select><label className="sr-only" htmlFor="project-filter">Filter by project</label><select id="project-filter" value={project} onChange={(event) => setProject(event.target.value)}><option value="all">All projects</option>{projects.map((item) => <option value={item._id} key={item._id}>{item.name}</option>)}</select></div></div>
        {loading ? <div className="loading-state"><span className="spinner" />Loading tasks…</div> : tasks.length ? <div className="task-table-wrap"><table className="task-table"><thead><tr><th>Task</th><th>Project</th><th>Priority</th><th>Due date</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>{tasks.map((task) => <tr key={task._id}><td><strong>{task.title}</strong>{task.description && <small>{task.description}</small>}{task.status === 'blocked' && task.blockedReason && <small className="blocked-inline">Blocked: {task.blockedReason}</small>}</td><td>{task.project?.name || '—'}</td><td><span className={`priority-cell priority-text-${task.priority}`}><i className={`priority-dot priority-${task.priority}`} />{titleCase(task.priority)}</span></td><td className={isOverdue(task.dueDate, task.status) ? 'overdue' : ''}>{formatDate(task.dueDate)}</td><td><select className={`table-status-select status-select-${task.status}`} value={task.status} onChange={(event) => changeStatus(task._id, event.target.value)} aria-label={`Change status for ${task.title}`}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="review">Review</option><option value="done">Done</option><option value="blocked">Blocked</option></select></td><td><button className="icon-button subtle-danger" onClick={() => deleteTask(task._id)} aria-label={`Delete ${task.title}`}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div> : <EmptyState title="No tasks match these filters" description="Try changing your search or filters, or add tasks from a project workspace." />}
        <div className="table-bottom-note"><SlidersHorizontal size={14} /> Showing {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} matching your filters</div>
      </section>
    </div>
  );
}
