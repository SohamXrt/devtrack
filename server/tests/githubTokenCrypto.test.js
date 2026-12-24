const test = require('node:test');
const assert = require('node:assert/strict');
const { encryptGitHubToken, decryptGitHubToken } = require('../utils/githubTokenCrypto');

const key = 'a'.repeat(64);

test('GitHub access tokens encrypt and decrypt with AES-256-GCM', () => {
  const encrypted = encryptGitHubToken('gho_example_access_token', key);
  assert.notEqual(encrypted.encrypted, 'gho_example_access_token');
  assert.equal(decryptGitHubToken(encrypted, key), 'gho_example_access_token');
});

test('GitHub token encryption rejects malformed keys', () => {
  assert.throws(() => encryptGitHubToken('token', 'not-a-32-byte-key'), /64-character hexadecimal/);
});

test('GitHub token decryption rejects tampered ciphertext', () => {
  const encrypted = encryptGitHubToken('gho_example_access_token', key);
  encrypted.encrypted = Buffer.from('tampered').toString('base64');
  assert.throws(() => decryptGitHubToken(encrypted, key));
});
