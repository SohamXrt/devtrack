const crypto = require('node:crypto');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const GitHubOAuthState = require('../models/GitHubOAuthState');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { encryptGitHubToken, decryptGitHubToken } = require('../utils/githubTokenCrypto');
const { githubRequest } = require('../utils/githubApi');

function frontendUrl() {
  return (process.env.CLIENT_URL || 'http://localhost:8080').split(',')[0].trim().replace(/\/$/, '');
}

function githubConfigReady() {
  return Boolean(
    process.env.GITHUB_CLIENT_ID &&
    process.env.GITHUB_CLIENT_SECRET &&
    process.env.GITHUB_CALLBACK_URL &&
    /^[a-f0-9]{64}$/i.test(process.env.GITHUB_TOKEN_ENCRYPTION_KEY || '')
  );
}

function safeAccount(user) {
  return user?.github?.login ? {
    id: user.github.id,
    login: user.github.login,
    avatarUrl: user.github.avatarUrl,
    connectedAt: user.github.connectedAt,
  } : null;
}

async function getAccessToken(userId) {
  const user = await User.findById(userId).select(
    '+github.accessTokenEncrypted +github.accessTokenIv +github.accessTokenTag'
  );
  const github = user?.github;
  if (!github?.accessTokenEncrypted) throw new ApiError(409, 'Connect your GitHub account first');
  try {
    return decryptGitHubToken({
      encrypted: github.accessTokenEncrypted,
      iv: github.accessTokenIv,
      tag: github.accessTokenTag,
    });
  } catch {
    throw new ApiError(500, 'Stored GitHub credentials could not be decrypted. Reconnect GitHub.');
  }
}

async function ownedProject(projectId, userId) {
  const project = await Project.findOne({ _id: projectId, owner: userId });
  if (!project) throw new ApiError(404, 'Project not found');
  if (!project.githubRepository?.fullName) throw new ApiError(409, 'Connect a GitHub repository to this project first');
  return project;
}

function repositoryPath(project) {
  const fullName = project.githubRepository.fullName;
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(fullName)) {
    throw new ApiError(400, 'The connected repository reference is invalid');
  }
  return fullName.split('/').map(encodeURIComponent).join('/');
}

const connect = asyncHandler(async (req, res) => {
  if (!githubConfigReady()) {
    throw new ApiError(503, 'GitHub integration is not configured. Add the GitHub OAuth settings to the server environment.');
  }
  const rawState = crypto.randomBytes(32).toString('hex');
  const stateHash = crypto.createHash('sha256').update(rawState).digest('hex');
  await GitHubOAuthState.create({
    stateHash,
    user: req.user._id,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  const authorizationUrl = new URL('https://github.com/login/oauth/authorize');
  authorizationUrl.searchParams.set('client_id', process.env.GITHUB_CLIENT_ID);
  authorizationUrl.searchParams.set('redirect_uri', process.env.GITHUB_CALLBACK_URL);
  authorizationUrl.searchParams.set('scope', 'read:user');
  authorizationUrl.searchParams.set('state', rawState);
  res.json({ success: true, data: { authorizationUrl: authorizationUrl.toString() } });
});

const callback = asyncHandler(async (req, res) => {
  const redirect = (reason) => res.redirect(`${frontendUrl()}/integrations?github=${encodeURIComponent(reason)}`);
  if (req.query.error) return redirect('denied');
  const { code, state } = req.query;
  if (typeof code !== 'string' || typeof state !== 'string' || !/^[a-f0-9]{64}$/i.test(state)) {
    return redirect('invalid_state');
  }
  const stateHash = crypto.createHash('sha256').update(state).digest('hex');
  const savedState = await GitHubOAuthState.findOneAndDelete({
    stateHash,
    expiresAt: { $gt: new Date() },
  });
  if (!savedState) return redirect('invalid_state');

  if (!githubConfigReady()) return redirect('configuration_error');

  let tokenResponse;
  try {
    const body = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: process.env.GITHUB_CALLBACK_URL,
    });
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(12000),
    });
    tokenResponse = await response.json();
    if (!response.ok || !tokenResponse.access_token) return redirect('token_exchange_failed');

    const profile = await githubRequest(tokenResponse.access_token, '/user');
    const encrypted = encryptGitHubToken(tokenResponse.access_token);
    await User.findByIdAndUpdate(savedState.user, {
      $set: {
        'github.id': String(profile.id),
        'github.login': profile.login,
        'github.avatarUrl': profile.avatar_url || null,
        'github.accessTokenEncrypted': encrypted.encrypted,
        'github.accessTokenIv': encrypted.iv,
        'github.accessTokenTag': encrypted.tag,
        'github.connectedAt': new Date(),
      },
    });
    return redirect('connected');
  } catch {
    return redirect('connection_failed');
  }
});

const status = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('github.id github.login github.avatarUrl github.connectedAt');
  res.json({ success: true, data: { connected: Boolean(user?.github?.login), account: safeAccount(user) } });
});

const disconnect = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: { github: 1 } });
  await GitHubOAuthState.deleteMany({ user: req.user._id });
  res.json({ success: true, message: 'GitHub account disconnected' });
});

const listRepositories = asyncHandler(async (req, res) => {
  const token = await getAccessToken(req.user._id);
  const repositories = await githubRequest(
    token,
    '/user/repos?visibility=public&affiliation=owner%2Ccollaborator%2Corganization_member&sort=updated&per_page=100'
  );
  const data = repositories.filter((repo) => !repo.private).map((repo) => ({
    id: repo.id,
    fullName: repo.full_name,
    name: repo.name,
    owner: repo.owner?.login,
    description: repo.description || '',
    htmlUrl: repo.html_url,
    defaultBranch: repo.default_branch,
    updatedAt: repo.updated_at,
    language: repo.language,
    stargazersCount: repo.stargazers_count,
  }));
  res.json({ success: true, data });
});

const connectRepository = asyncHandler(async (req, res) => {
  const token = await getAccessToken(req.user._id);
  const { fullName } = req.body;
  if (typeof fullName !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(fullName)) {
    throw new ApiError(400, 'Choose a valid GitHub repository');
  }
  const repo = await githubRequest(token, `/repos/${fullName.split('/').map(encodeURIComponent).join('/')}`);
  if (repo.private) throw new ApiError(400, 'This integration currently supports public repositories only');
  const project = await Project.findOne({ _id: req.params.projectId, owner: req.user._id });
  if (!project) throw new ApiError(404, 'Project not found');
  if (project.githubRepository?.fullName && project.githubRepository.fullName !== repo.full_name) {
    await Task.updateMany(
      { project: project._id, owner: req.user._id },
      { $unset: { github: 1 } }
    );
  }
  project.githubRepository = {
    id: repo.id,
    fullName: repo.full_name,
    owner: repo.owner.login,
    name: repo.name,
    htmlUrl: repo.html_url,
    defaultBranch: repo.default_branch,
    connectedAt: new Date(),
  };
  await project.save();
  res.json({ success: true, data: project.githubRepository });
});

const disconnectRepository = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.projectId, owner: req.user._id },
    { $unset: { githubRepository: 1 } },
    { new: true }
  );
  if (!project) throw new ApiError(404, 'Project not found');
  await Task.updateMany(
    { project: project._id, owner: req.user._id },
    { $unset: { github: 1 } }
  );
  res.json({ success: true, message: 'Repository disconnected from project' });
});

const projectPullRequests = asyncHandler(async (req, res) => {
  const token = await getAccessToken(req.user._id);
  const project = await ownedProject(req.params.projectId, req.user._id);
  const path = repositoryPath(project);
  const [pullRequests, branches] = await Promise.all([
    githubRequest(token, `/repos/${path}/pulls?state=open&sort=updated&direction=desc&per_page=50`),
    githubRequest(token, `/repos/${path}/branches?per_page=50`),
  ]);
  const data = {
    repository: project.githubRepository,
    pullRequests: pullRequests.map((pr) => ({
      number: pr.number,
      title: pr.title,
      htmlUrl: pr.html_url,
      state: pr.state,
      draft: pr.draft,
      author: pr.user?.login,
      authorAvatar: pr.user?.avatar_url,
      headBranch: pr.head?.ref,
      baseBranch: pr.base?.ref,
      updatedAt: pr.updated_at,
    })),
    branches: branches.map((branch) => ({ name: branch.name, protected: branch.protected })),
  };
  res.json({ success: true, data });
});

const linkPullRequest = asyncHandler(async (req, res) => {
  const token = await getAccessToken(req.user._id);
  const project = await ownedProject(req.params.projectId, req.user._id);
  const number = Number(req.params.number);
  if (!Number.isSafeInteger(number) || number < 1) throw new ApiError(400, 'Invalid pull request number');
  const task = await Task.findOne({
    _id: req.body.taskId,
    project: project._id,
    owner: req.user._id,
  });
  if (!task) throw new ApiError(404, 'Task not found in this project');
  const pr = await githubRequest(token, `/repos/${repositoryPath(project)}/pulls/${number}`);
  task.github = {
    repositoryFullName: project.githubRepository.fullName,
    pullRequestNumber: pr.number,
    pullRequestTitle: pr.title,
    pullRequestUrl: pr.html_url,
    pullRequestState: pr.merged_at ? 'merged' : pr.state,
    headBranch: pr.head?.ref || '',
    baseBranch: pr.base?.ref || '',
    lastSyncedAt: new Date(),
  };
  await task.save();
  res.json({ success: true, data: task });
});

const syncProject = asyncHandler(async (req, res) => {
  const token = await getAccessToken(req.user._id);
  const project = await ownedProject(req.params.projectId, req.user._id);
  const tasks = await Task.find({
    project: project._id,
    owner: req.user._id,
    'github.pullRequestNumber': { $ne: null },
    'github.repositoryFullName': project.githubRepository.fullName,
  });
  const results = [];
  for (const task of tasks) {
    try {
      const pr = await githubRequest(
        token,
        `/repos/${repositoryPath(project)}/pulls/${task.github.pullRequestNumber}`
      );
      const state = pr.merged_at ? 'merged' : pr.state;
      task.github.pullRequestTitle = pr.title;
      task.github.pullRequestUrl = pr.html_url;
      task.github.pullRequestState = state;
      task.github.headBranch = pr.head?.ref || task.github.headBranch;
      task.github.baseBranch = pr.base?.ref || task.github.baseBranch;
      task.github.lastSyncedAt = new Date();
      // Only authoritative PR events move task status: an open PR enters review; a merged PR completes it.
      if (state === 'open' && task.status !== 'blocked') task.status = 'review';
      if (state === 'closed' && task.status === 'review') task.status = 'in_progress';
      if (state === 'merged') { task.status = 'done'; task.blockedReason = ''; }
      await task.save();
      results.push({ taskId: task._id, pullRequestNumber: pr.number, state, taskStatus: task.status });
    } catch (error) {
      results.push({ taskId: task._id, pullRequestNumber: task.github.pullRequestNumber, error: error.message });
    }
  }
  res.json({ success: true, data: { synced: results.length, results } });
});

module.exports = {
  connect, callback, status, disconnect, listRepositories,
  connectRepository, disconnectRepository, projectPullRequests,
  linkPullRequest, syncProject,
};
