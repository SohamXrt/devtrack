const crypto = require('node:crypto');

function getEncryptionKey(providedKey = process.env.GITHUB_TOKEN_ENCRYPTION_KEY) {
  if (!providedKey || !/^[a-f0-9]{64}$/i.test(providedKey)) {
    throw new Error('GITHUB_TOKEN_ENCRYPTION_KEY must be a 64-character hexadecimal value');
  }
  return Buffer.from(providedKey, 'hex');
}

function encryptGitHubToken(token, providedKey) {
  if (typeof token !== 'string' || !token) throw new TypeError('A GitHub access token is required');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(providedKey), iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return {
    encrypted: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  };
}

function decryptGitHubToken(payload, providedKey) {
  if (!payload?.encrypted || !payload?.iv || !payload?.tag) throw new Error('GitHub credentials are incomplete');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(providedKey),
    Buffer.from(payload.iv, 'base64')
  );
  decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(payload.encrypted, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

module.exports = { encryptGitHubToken, decryptGitHubToken };
