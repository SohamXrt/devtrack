const test = require('node:test');
const assert = require('node:assert/strict');
const { githubRequest } = require('../utils/githubApi');

test('GitHub API requests include bearer auth and a supported version header', async (context) => {
  const originalFetch = global.fetch;
  context.after(() => { global.fetch = originalFetch; });
  global.fetch = async (_url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    assert.equal(options.headers.Accept, 'application/vnd.github+json');
    assert.equal(options.headers['X-GitHub-Api-Version'], '2026-03-10');
    return new Response(JSON.stringify({ login: 'octocat' }), { status: 200 });
  };
  assert.deepEqual(await githubRequest('test-token', '/user'), { login: 'octocat' });
});

test('GitHub API errors do not expose the access token', async (context) => {
  const originalFetch = global.fetch;
  context.after(() => { global.fetch = originalFetch; });
  global.fetch = async () => new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
  await assert.rejects(() => githubRequest('secret-token', '/repos/unknown/repo'), (error) => {
    assert.equal(error.statusCode, 404);
    assert.equal(error.message, 'Not Found');
    assert.equal(error.message.includes('secret-token'), false);
    return true;
  });
});
