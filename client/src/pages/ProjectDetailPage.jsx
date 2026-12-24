import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Plus, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';
import TaskCard from '../components/TaskCard';
import Toast from '../components/Toast';
import EmptyState from '../components/EmptyState';

const columns = [
  { id: 'todo', title: 'To do', color: 'slate' },
  { id: 'in_progress', title: 'In progress', color: 'blue' },
  { id: 'review', title: 'Review', color: 'violet' },
  { id: 'done', title: 'Done', color: 'green' },
  { id: 'blocked', title: 'Blocked', color: 'rose' },
];
const blankTask = { title: '', description: '', priority: 'medium', dueDate: '', project: '' };

export default function ProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(blankTask);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    try {
      const [projectResponse, taskResponse] = await Promise.all([api.get(`/projects/${id}`), api.get(`/tasks?project=${id}`)]);
      setProject(projectResponse.data.data);
      setTasks(taskResponse.data.data);
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  const doneCount = useMemo(() => tasks.filter((task) => task.status === 'done').length, [tasks]);
  const completion = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  async function createTask(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, project: id };
      if (payload.dueDate) payload.dueDate = new Date(`${payload.dueDate}T23:59:00`).toISOString();
      else delete payload.dueDate;
      await api.post('/tasks', payload);
      setForm(blankTask);
      setShowModal(false);
      setToast({ type: 'success', message: 'Task added to your project.' });
      await load();
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setSaving(false); }
  }

  async function changeStatus(taskId, status) {
    const payload = { status };
    if (status === 'blocked') {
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

  if (loading) return <div className="loading-state"><span className="spinner" />Loading project…</div>;
  if (!project) return <div className="page-error"><Link to="/projects" className="inline-link"><ArrowLeft size={15} /> Back to projects</Link><p>Project could not be found.</p></div>;

  return (
    <div className="page-stack">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="back-link-row"><Link to="/projects" className="inline-link"><ArrowLeft size={15} /> All projects</Link><button className="icon-button" onClick={load} aria-label="Refresh project"><RefreshCw size={16} /></button></div>
      <section className="project-detail-hero"><div className="project-detail-heading"><div className={`project-color project-color-large color-${project.color}`}><span>{project.name.slice(0, 1).toUpperCase()}</span></div><div><span className="eyebrow">PROJECT WORKSPACE</span><h1>{project.name}</h1><p>{project.description || 'Keep the work clear and the next step visible.'}</p></div></div><button className="button button-primary" onClick={() => setShowModal(true)}><Plus size={17} /> Add task</button></section>
      <section className="project-summary-strip"><div><span className="summary-label">Completion</span><strong>{completion}%</strong></div><div><span className="summary-label">Tasks</span><strong>{tasks.length}</strong></div><div><span className="summary-label">Blocked</span><strong>{tasks.filter((task) => task.status === 'blocked').length}</strong></div><div><span className="summary-label">Target date</span><strong className="summary-date"><CalendarDays size={15} />{formatDate(project.dueDate)}</strong></div><div className="summary-progress"><div className="thin-progress"><span style={{ width: `${completion}%` }} /></div><small>{doneCount} completed</small></div></section>
      <div className="board-heading"><div><span className="section-kicker">WORKFLOW</span><h2>Task board</h2></div><span className="board-count">{tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}</span></div>
      {tasks.length ? <section className="kanban-board">{columns.map((column) => {
        const columnTasks = tasks.filter((task) => task.status === column.id);
        return <div className="kanban-column" key={column.id}><div className="kanban-column-heading"><span className={`column-indicator ${column.color}`} /><strong>{column.title}</strong><span className="column-count">{columnTasks.length}</span></div><div className="kanban-cards">{columnTasks.map((task) => <TaskCard key={task._id} task={task} onStatusChange={changeStatus} onDelete={deleteTask} />)}{!columnTasks.length && <div className="column-empty">No tasks here</div>}</div></div>;
      })}</section> : <EmptyState title="This project is ready for its first task" description="Break the work into clear steps and track each one to done." action={<button className="button button-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add first task</button>} />}
      {showModal && <Modal title="Add a task" onClose={() => setShowModal(false)}>
        <form className="form-stack modal-form" onSubmit={createTask}>
          <label className="field-label">Task title<input autoFocus value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="What needs to get done?" minLength={2} maxLength={160} required /></label>
          <label className="field-label">Details <span className="optional-label">Optional</span><textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add useful context for this task" maxLength={2000} /></label>
          <div className="form-two-col"><label className="field-label">Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label className="field-label">Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label></div>
          <div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setShowModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Adding…' : 'Add task'}</button></div>
        </form>
      </Modal>}
    </div>
  );
}
