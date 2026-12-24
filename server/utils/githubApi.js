const ApiError = require('./ApiError');

const API_BASE = 'https://api.github.com';
const API_VERSION = '2026-03-10';

async function githubRequest(accessToken, path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method || 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
        'X-GitHub-Api-Version': API_VERSION,
        'User-Agent': 'DevTrack-Project-Integration',
        ...(options.headers || {}),
      },
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new ApiError(504, 'GitHub did not respond in time. Please retry.');
    }
    throw new ApiError(502, 'Unable to reach GitHub. Check your connection and retry.');
  }

  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: 'GitHub returned an unreadable response' }; }

  if (!response.ok) {
    const message = response.status === 401
      ? 'GitHub authorization expired. Disconnect and reconnect your account.'
      : response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0'
        ? 'GitHub API rate limit reached. Please retry later.'
        : data?.message || 'GitHub request failed';
    throw new ApiError(response.status === 404 ? 404 : response.status === 401 ? 401 : response.status === 403 ? 403 : 502, message);
  }
  return data;
}

module.exports = { githubRequest };
