const fs = require('fs').promises;
const path = require('path');

const STORE_ROOT = path.join(__dirname, '..', '..', 'store');

async function ensureDir(relativePath) {
  const fullPath = path.join(STORE_ROOT, relativePath);
  await fs.mkdir(fullPath, { recursive: true });
  return fullPath;
}

async function readJson(relativePath, defaultValue = null) {
  const fullPath = path.join(STORE_ROOT, relativePath);
  try {
    const data = await fs.readFile(fullPath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return defaultValue;
    }
    throw err;
  }
}

async function writeJson(relativePath, data) {
  const fullPath = path.join(STORE_ROOT, relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, JSON.stringify(data, null, 2), 'utf8');
  return fullPath;
}

function resolvePath(relativePath) {
  return path.join(STORE_ROOT, relativePath);
}

module.exports = {
  STORE_ROOT,
  ensureDir,
  readJson,
  writeJson,
  resolvePath,
};
