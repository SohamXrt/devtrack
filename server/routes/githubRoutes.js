const express = require('express');
const { z } = require('../validators/common');
const githubController = require('../controllers/githubController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();
const projectParams = z.object({ projectId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid project id') });
const pullRequestParams = projectParams.extend({ number: z.string().regex(/^[1-9]\d{0,8}$/, 'Invalid pull request number') });
const connectRepositoryBody = z.object({
  fullName: z.string().trim().min(3).max(200).regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, 'Choose a valid GitHub repository'),
});
const linkPullRequestBody = z.object({ taskId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid task id') });

// OAuth callback is public; its single-use state token binds it to the initiating DevTrack user.
router.get('/callback', githubController.callback);
router.get('/connect', protect, githubController.connect);
router.get('/status', protect, githubController.status);
router.delete('/disconnect', protect, githubController.disconnect);
router.get('/repositories', protect, githubController.listRepositories);
router.put('/projects/:projectId/repository', protect, validate(projectParams, 'params'), validate(connectRepositoryBody), githubController.connectRepository);
router.delete('/projects/:projectId/repository', protect, validate(projectParams, 'params'), githubController.disconnectRepository);
router.get('/projects/:projectId/pull-requests', protect, validate(projectParams, 'params'), githubController.projectPullRequests);
router.post('/projects/:projectId/pull-requests/:number/link', protect, validate(pullRequestParams, 'params'), validate(linkPullRequestBody), githubController.linkPullRequest);
router.post('/projects/:projectId/sync', protect, validate(projectParams, 'params'), githubController.syncProject);

module.exports = router;
