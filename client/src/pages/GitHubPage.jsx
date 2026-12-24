import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, CheckCircle2, ExternalLink, GitBranch, GitPullRequest,
  Github, Link2, RefreshCw, ShieldCheck, Unplug,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import Toast from '../components/Toast';
import EmptyState from '../components/EmptyState';

function formatRelativeDate(value) {
  if (!value) return 'Recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export default function GitHubPage() {
  const location = useLocation();
  const [connection, setConnection] = useState({ connected: false, account: null });
  const [projects, setProjects] = useState([]);
  const [repositories, setRepositories] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedRepository, setSelectedRepository] = useState('');
  const [pullRequests, setPullRequests] = useState([]);
  const [branches, setBranches] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [taskSelections, setTaskSelections] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState(null);

  const selectedProject = useMemo(
    () => projects.find((project) => project._id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const loadTasks = useCallback(async (projectId) => {
    const { data } = await api.get(`/tasks?project=${encodeURIComponent(projectId)}`);
    setTasks(data.data);
  }, []);

  const loadProjectGitHub = useCallback(async (projectId, project) => {
    if (!project?.githubRepository?.fullName) {
      setPullRequests([]);
      setBranches([]);
      setTasks([]);
      return;
    }
    const [githubResponse] = await Promise.all([
      api.get(`/github/projects/${projectId}/pull-requests`),
      loadTasks(projectId),
    ]);
    setPullRequests(githubResponse.data.data.pullRequests);
    setBranches(githubResponse.data.data.branches);
  }, [loadTasks]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [statusResponse, projectsResponse] = await Promise.all([
        api.get('/github/status'),
        api.get('/projects'),
      ]);
      const nextConnection = statusResponse.data.data;
      const nextProjects = projectsResponse.data.data;
      setConnection(nextConnection);
      setProjects(nextProjects);
      setSelectedProjectId((current) => current || nextProjects[0]?._id || '');
      if (nextConnection.connected) {
        const { data } = await api.get('/github/repositories');
        setRepositories(data.data);
      } else {
        setRepositories([]);
      }
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadWorkspace(); }, [loadWorkspace]);

  useEffect(() => {
    const result = new URLSearchParams(location.search).get('github');
    if (!result) return;
    const messages = {
      connected: { type: 'success', message: 'GitHub account connected successfully.' },
      denied: { type: 'error', message: 'GitHub authorization was cancelled.' },
      invalid_state: { type: 'error', message: 'The GitHub authorization expired or could not be verified. Try again.' },
      configuration_error: { type: 'error', message: 'GitHub OAuth is not configured on the server.' },
      token_exchange_failed: { type: 'error', message: 'GitHub authorization could not be completed. Try again.' },
      connection_failed: { type: 'error', message: 'GitHub connection failed. Please try again.' },
    };
    setToast(messages[result] || { type: 'error', message: 'GitHub connection did not complete.' });
    if (result === 'connected') loadWorkspace();
  }, [location.search, loadWorkspace]);

  useEffect(() => {
    if (!selectedProjectId) return;
    const project = projects.find((item) => item._id === selectedProjectId);
    if (!connection.connected || !project?.githubRepository?.fullName) {
      setPullRequests([]);
      setBranches([]);
      setTasks([]);
      return;
    }
    loadProjectGitHub(selectedProjectId, project).catch((error) => {
      setToast({ type: 'error', message: getErrorMessage(error) });
    });
  }, [connection.connected, projects, selectedProjectId, loadProjectGitHub]);

  async function connectGitHub() {
    setBusy('connect');
    try {
      const { data } = await api.get('/github/connect');
      window.location.assign(data.data.authorizationUrl);
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
      setBusy('');
    }
  }

  async function disconnectGitHub() {
    if (!window.confirm('Disconnect your GitHub account from DevTrack? Project repository links will remain saved, but syncing will stop.')) return;
    setBusy('disconnect');
    try {
      await api.delete('/github/disconnect');
      setConnection({ connected: false, account: null });
      setRepositories([]);
      setPullRequests([]);
      setBranches([]);
      setToast({ type: 'success', message: 'GitHub account disconnected.' });
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setBusy(''); }
  }

  async function connectRepository() {
    if (!selectedProjectId || !selectedRepository) return;
    setBusy('repository');
    try {
      const { data } = await api.put(`/github/projects/${selectedProjectId}/repository`, { fullName: selectedRepository });
      setProjects((current) => current.map((project) => project._id === selectedProjectId
        ? { ...project, githubRepository: data.data }
        : project));
      setToast({ type: 'success', message: `${data.data.fullName} connected to the project.` });
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setBusy(''); }
  }

  async function disconnectRepository() {
    if (!window.confirm('Remove the GitHub repository from this project? Existing task-to-PR links will also be cleared.')) return;
    setBusy('repository');
    try {
      await api.delete(`/github/projects/${selectedProjectId}/repository`);
      setProjects((current) => current.map((project) => project._id === selectedProjectId
        ? { ...project, githubRepository: null }
        : project));
      setPullRequests([]);
      setBranches([]);
      setTasks([]);
      setToast({ type: 'success', message: 'Repository disconnected from this project.' });
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setBusy(''); }
  }

  async function linkPullRequest(pullRequest) {
    const taskId = taskSelections[pullRequest.number];
    if (!taskId) {
      setToast({ type: 'error', message: 'Choose a DevTrack task before linking this pull request.' });
      return;
    }
    setBusy(`link-${pullRequest.number}`);
    try {
      await api.post(`/github/projects/${selectedProjectId}/pull-requests/${pullRequest.number}/link`, { taskId });
      await loadTasks(selectedProjectId);
      setToast({ type: 'success', message: `Pull request #${pullRequest.number} linked to its task.` });
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setBusy(''); }
  }

  async function syncProject() {
    setBusy('sync');
    try {
      const { data } = await api.post(`/github/projects/${selectedProjectId}/sync`);
      await loadProjectGitHub(selectedProjectId, selectedProject);
      setToast({
        type: 'success',
        message: data.data.synced ? `Synced ${data.data.synced} linked pull request${data.data.synced === 1 ? '' : 's'}.` : 'No linked pull requests to sync yet.',
      });
    } catch (error) {
      setToast({ type: 'error', message: getErrorMessage(error) });
    } finally { setBusy(''); }
  }

  const linkedTasks = tasks.filter((task) => task.github?.pullRequestNumber);
  const linkedPullRequestNumbers = new Set(linkedTasks.map((task) => task.github.pullRequestNumber));

  if (loading) return <div className="loading-state"><span className="spinner" />Loading GitHub integration…</div>;

  return (
    <div className="page-stack github-page">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="page-intro">
        <div><span className="eyebrow">DEVELOPER WORKFLOW</span><h1>GitHub integration</h1><p>Connect code activity to the work your team tracks in DevTrack.</p></div>
      </div>

      <section className="github-connection-card panel">
        <div className="github-connection-brand"><span className="github-brand-icon"><Github size={25} /></span><div><span className="section-kicker">ACCOUNT CONNECTION</span><h2>{connection.connected ? `Connected as @${connection.account?.login}` : 'Connect your GitHub account'}</h2><p>{connection.connected ? 'DevTrack can read your public repositories, branches and pull requests.' : 'Authorize DevTrack to discover public repositories and associate pull requests with project tasks.'}</p></div></div>
        {connection.connected ? <div className="github-account-actions"><div className="github-account-meta"><span className="github-avatar-fallback">GH</span><span><strong>@{connection.account?.login}</strong><small>Connected {formatRelativeDate(connection.account?.connectedAt)}</small></span><CheckCircle2 size={17} className="github-connected-icon" /></div><button className="button button-quiet" onClick={disconnectGitHub} disabled={busy === 'disconnect'}><Unplug size={15} />{busy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'}</button></div> : <button className="button button-primary" onClick={connectGitHub} disabled={busy === 'connect'}><Github size={17} />{busy === 'connect' ? 'Redirecting…' : 'Connect GitHub'}</button>}
      </section>

      <section className="github-permission-note"><ShieldCheck size={18} /><div><strong>Read-only, public repository access</strong><p>DevTrack requests the GitHub <code>read:user</code> scope and only reads public repositories, branches and pull requests. It does not push commits, change repository settings or modify code. Access tokens are encrypted before being stored.</p></div></section>

      {connection.connected && <>
        <section className="panel github-project-panel">
          <div className="panel-heading"><div><span className="section-kicker">PROJECT CONNECTION</span><h2>Choose a project and repository</h2><p>Each DevTrack project can be linked to one public GitHub repository.</p></div></div>
          <div className="github-connect-fields">
            <label className="field-label">DevTrack project<select value={selectedProjectId} onChange={(event) => setSelectedProjectId(event.target.value)}><option value="">Choose a project</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label>
            <label className="field-label">GitHub repository<select value={selectedRepository} onChange={(event) => setSelectedRepository(event.target.value)}><option value="">Choose a public repository</option>{repositories.map((repo) => <option key={repo.id} value={repo.fullName}>{repo.fullName}{repo.language ? ` · ${repo.language}` : ''}</option>)}</select></label>
            <button className="button button-primary github-link-button" onClick={connectRepository} disabled={!selectedProjectId || !selectedRepository || busy === 'repository'}><Link2 size={16} />{busy === 'repository' ? 'Saving…' : 'Link repository'}</button>
          </div>
          {!repositories.length && <p className="github-muted-note">No public repositories were returned for this account.</p>}
        </section>

        {selectedProject && <section className="panel github-workspace-panel">
          <div className="panel-heading github-panel-heading"><div><span className="section-kicker">LINKED REPOSITORY</span><h2>{selectedProject.githubRepository?.fullName || 'No repository linked'}</h2>{selectedProject.githubRepository?.htmlUrl && <a className="github-external-link" href={selectedProject.githubRepository.htmlUrl} target="_blank" rel="noreferrer">Open on GitHub <ExternalLink size={13} /></a>}</div>{selectedProject.githubRepository?.fullName && <div className="github-panel-actions"><button className="button button-secondary" onClick={syncProject} disabled={busy === 'sync'}><RefreshCw size={15} className={busy === 'sync' ? 'spin-icon' : ''} />{busy === 'sync' ? 'Syncing…' : 'Sync linked PRs'}</button><button className="icon-button" title="Disconnect project repository" onClick={disconnectRepository} disabled={busy === 'repository'}><Unplug size={16} /></button></div>}</div>
          {!selectedProject.githubRepository?.fullName ? <EmptyState title="Connect a repository to this project" description="Choose a public repository above to start viewing branches and pull requests alongside your project tasks." /> : <>
            <div className="github-mini-stats"><div><GitPullRequest size={17} /><strong>{pullRequests.length}</strong><small>Open pull requests</small></div><div><GitBranch size={17} /><strong>{branches.length}</strong><small>Branches loaded</small></div><div><Link2 size={17} /><strong>{linkedTasks.length}</strong><small>Tasks linked to PRs</small></div></div>
            <div className="github-content-grid">
              <div className="github-list-column"><div className="github-subheading"><h3>Open pull requests</h3><span>{pullRequests.length}</span></div>
                {pullRequests.length ? <div className="github-pr-list">{pullRequests.map((pr) => <article className="github-pr-card" key={pr.number}><div className="github-pr-title-row"><GitPullRequest size={16} className="github-pr-icon" /><a href={pr.htmlUrl} target="_blank" rel="noreferrer">{pr.title}</a><span className="github-pr-number">#{pr.number}</span></div><p><strong>{pr.author || 'Contributor'}</strong> wants to merge <code>{pr.headBranch}</code> into <code>{pr.baseBranch}</code></p><div className="github-pr-link-row">{linkedPullRequestNumbers.has(pr.number) ? <span className="github-linked-label"><CheckCircle2 size={14} /> Linked to a task</span> : <><select aria-label={`Select task for pull request ${pr.number}`} value={taskSelections[pr.number] || ''} onChange={(event) => setTaskSelections((current) => ({ ...current, [pr.number]: event.target.value }))}><option value="">Link to task…</option>{tasks.map((task) => <option key={task._id} value={task._id}>{task.title}</option>)}</select><button className="button button-secondary" onClick={() => linkPullRequest(pr)} disabled={busy === `link-${pr.number}` || !tasks.length}>{busy === `link-${pr.number}` ? 'Linking…' : 'Link task'}</button></>}</div></article>)}</div> : <EmptyState title="No open pull requests" description="When this repository has open pull requests, they will appear here." />}
              </div>
              <div className="github-list-column"><div className="github-subheading"><h3>Repository branches</h3><span>{branches.length}</span></div>{branches.length ? <div className="github-branch-list">{branches.slice(0, 12).map((branch) => <div className="github-branch-row" key={branch.name}><GitBranch size={14} /><span>{branch.name}</span>{branch.protected && <small>protected</small>}</div>)}</div> : <p className="github-muted-note">Branches will appear when repository data is loaded.</p>}</div>
            </div>
            <div className="github-linked-tasks"><div className="github-subheading"><h3>Tasks linked to pull requests</h3><span>{linkedTasks.length}</span></div>{linkedTasks.length ? <div className="github-linked-table">{linkedTasks.map((task) => <div className="github-linked-row" key={task._id}><div><strong>{task.title}</strong><small>PR <a href={task.github.pullRequestUrl} target="_blank" rel="noreferrer">#{task.github.pullRequestNumber} · {task.github.pullRequestTitle || 'Open pull request'} <ExternalLink size={11} /></a></small></div><span className={`github-state-pill github-state-${task.github.pullRequestState}`}>{task.github.pullRequestState}</span><span className="github-task-status">Task: {task.status.replace('_', ' ')}</span></div>)}</div> : <p className="github-muted-note">Link a pull request to one of the project's tasks to start syncing engineering progress.</p>}</div>
          </>}
        </section>}
      </>}
    </div>
  );
}
