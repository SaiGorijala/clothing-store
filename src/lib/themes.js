const { readJson, writeJson } = require('./fileStore');

const THEMES_PATH = 'themes/themes.json';

async function listThemes() {
  const data = await readJson(THEMES_PATH, { themes: [], activeId: null });
  return data.themes || [];
}

async function getActiveTheme() {
  const data = await readJson(THEMES_PATH, { themes: [], activeId: null });
  const { themes, activeId } = data;
  return themes.find((t) => t.id === activeId) || themes[0] || { id: 'default', name: 'Default', token: 'theme-default' };
}

async function setActiveTheme(id) {
  const data = await readJson(THEMES_PATH, { themes: [], activeId: null });
  if (!data.themes.find((t) => t.id === id)) {
    throw new Error(`Theme not found: ${id}`);
  }
  data.activeId = id;
  await writeJson(THEMES_PATH, data);
}

module.exports = {
  listThemes,
  getActiveTheme,
  setActiveTheme,
};