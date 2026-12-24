import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, FolderKanban, Plus, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';

const initialForm = { name: '', description: '', color: 'violet', dueDate: '' };

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data.data);
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProjects(); }, [loadProjects]);

  async function createProject(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.dueDate) payload.dueDate = new Date(`${payload.dueDate}T23:59:00`).toISOString();
      else delete payload.dueDate;
      await api.post('/projects', payload);
      setForm(initialForm);
      setShowModal(false);
      setToast({ type: 'success', message: 'Project created successfully.' });
      await loadProjects();
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(id) {
    if (!window.confirm('Delete this project and all of its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects((current) => current.filter((project) => project._id !== id));
      setToast({ type: 'success', message: 'Project deleted.' });
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    }
  }

  const visible = projects.filter((project) => `${project.name} ${project.description}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="page-stack">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <section className="page-intro intro-row"><div><span className="eyebrow">YOUR WORK, ORGANIZED</span><h1>Projects with a <span>purpose.</span></h1><p>Give every client engagement a clear home and a finish line.</p></div><button className="button button-primary" onClick={() => setShowModal(true)}><Plus size={17} /> New project</button></section>
      <div className="list-toolbar"><div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects…" aria-label="Search projects" /></div><span className="toolbar-count">{visible.length} {visible.length === 1 ? 'project' : 'projects'}</span></div>
      {loading ? <div className="loading-state"><span className="spinner" />Loading projects…</div> : visible.length ? <div className="projects-grid">{visible.map((project) => {
        const percent = project.taskCount ? Math.round((project.completedTaskCount / project.taskCount) * 100) : 0;
        return <article className="project-card" key={project._id}>
          <div className="project-card-top"><div className={`project-color color-${project.color}`}><FolderKanban size={18} /></div><div className="project-card-menu"><span className={`project-status project-status-${project.status}`}>{project.status}</span><button className="icon-button subtle-danger" title="Delete project" onClick={() => deleteProject(project._id)} aria-label={`Delete ${project.name}`}><Trash2 size={15} /></button></div></div>
          <Link to={`/projects/${project._id}`} className="project-card-title"><h3>{project.name}</h3><ArrowUpRight size={17} /></Link>
          <p className="project-card-description">{project.description || 'No description added yet.'}</p>
          <div className="project-card-progress"><div className="progress-caption"><span>Progress</span><strong>{percent}%</strong></div><div className="thin-progress"><span style={{ width: `${percent}%` }} /></div></div>
          <div className="project-card-footer"><span><FolderKanban size={14} /> {project.completedTaskCount || 0}/{project.taskCount || 0} tasks</span><span><CalendarDays size={14} /> {formatDate(project.dueDate)}</span></div>
        </article>;
      })}</div> : <EmptyState title={search ? 'No matching projects' : 'No projects yet'} description={search ? 'Try a different search term.' : 'Create your first project and start turning plans into progress.'} action={!search && <button className="button button-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Create project</button>} />}
      {showModal && <Modal title="Create a project" onClose={() => setShowModal(false)}>
        <form className="form-stack modal-form" onSubmit={createProject}>
          <label className="field-label">Project name<input autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Acme website redesign" minLength={2} maxLength={100} required /></label>
          <label className="field-label">Description <span className="optional-label">Optional</span><textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What does this project aim to deliver?" maxLength={1000} /></label>
          <div className="form-two-col"><label className="field-label">Project color<select value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })}><option value="violet">Violet</option><option value="blue">Blue</option><option value="emerald">Emerald</option><option value="amber">Amber</option><option value="rose">Rose</option></select></label><label className="field-label">Target date <span className="optional-label">Optional</span><input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label></div>
          <div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setShowModal(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Creating…' : 'Create project'}</button></div>
        </form>
      </Modal>}
    </div>
  );
}
