import { DEFAULT_SETTINGS, getSettings, updateSetting, saveSettings } from "./utils/settings-utils.js";
import { fillTemplate } from "./utils/format-utils.js";

class SettingsPopup {
  constructor() {
    this.settings = null;
    this.init();
  }

  async init() {
    this.settings = await getSettings();
    this.bindElements();
    this.loadSettings();
    this.bindEvents();
    this.updatePreview();
  }

  bindElements() {
    this.enableToggle = document.getElementById('enableToggle');
    this.structureInput = document.getElementById('structureInput');
    this.previewText = document.getElementById('previewText');
    this.commitInput = document.getElementById('commitInput');
    this.commitPreview = document.getElementById('commitPreview');
    this.typeNameInput = document.getElementById('typeNameInput');
    this.typePrefixInput = document.getElementById('typePrefixInput');
    this.addTypeBtn = document.getElementById('addTypeBtn');
    this.typeList = document.getElementById('typeList');
    this.defaultPrefixInput = document.getElementById('defaultPrefixInput');
    this.repoNameInput = document.getElementById('repoNameInput');
    this.repoTargetInput = document.getElementById('repoTargetInput');
    this.addRepoBtn = document.getElementById('addRepoBtn');
    this.repoList = document.getElementById('repoList');
    this.resetBtn = document.getElementById('resetBtn');
    this.saveBtn = document.getElementById('saveBtn');
    this.status = document.getElementById('status');
    this.versionLabel = document.getElementById('versionLabel');
  }

  loadSettings() {
    const version = globalThis.chrome?.runtime?.getManifest?.().version;
    if (this.versionLabel) {
      this.versionLabel.textContent = version ? `v${version}` : "";
    }

    // Set toggle state
    if (this.settings.enabled) {
      this.enableToggle.classList.add('active');
    } else {
      this.enableToggle.classList.remove('active');
    }

    // Set structure input
    this.structureInput.value = this.settings.branchNameStructure;
    this.commitInput.value = this.settings.commitMessageStructure;
    this.defaultPrefixInput.value = this.settings.defaultPrefix;
    this.renderTypes();
    this.renderRepositories();
  }

  bindEvents() {
    // Toggle switch
    this.enableToggle.addEventListener('click', async () => {
      this.settings.enabled = !this.settings.enabled;
      if (this.settings.enabled) {
        this.enableToggle.classList.add('active');
      } else {
        this.enableToggle.classList.remove('active');
      }
      await this.updateSetting('enabled', this.settings.enabled);
    });

    // Structure input
    this.structureInput.addEventListener('input', async (e) => {
      this.settings.branchNameStructure = e.target.value;
      this.updatePreview();
      await this.updateSetting('branchNameStructure', e.target.value);
    });

    this.commitInput.addEventListener('input', async (e) => {
      this.settings.commitMessageStructure = e.target.value;
      this.updatePreview();
      await this.updateSetting('commitMessageStructure', e.target.value);
    });

    this.defaultPrefixInput.addEventListener('change', async (e) => {
      const prefix = e.target.value.trim() || 'misc';
      e.target.value = prefix;
      this.settings.defaultPrefix = prefix;
      await this.updateSetting('defaultPrefix', prefix);
    });

    this.addTypeBtn.addEventListener('click', async () => {
      await this.addType();
    });

    const addTypeOnEnter = async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        await this.addType();
      }
    };
    this.typeNameInput.addEventListener('keydown', addTypeOnEnter);
    this.typePrefixInput.addEventListener('keydown', addTypeOnEnter);

    this.typeList.addEventListener('change', async (e) => {
      const input = e.target.closest('[data-type-index]');
      if (!input) return;
      await this.updateType(Number(input.dataset.typeIndex), input.dataset.typeField, input.value);
    });

    this.typeList.addEventListener('click', async (e) => {
      const removeBtn = e.target.closest('[data-remove-type]');
      if (!removeBtn) return;
      await this.removeType(Number(removeBtn.dataset.removeType));
    });

    this.addRepoBtn.addEventListener('click', async () => {
      await this.addRepository();
    });

    const addOnEnter = async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        await this.addRepository();
      }
    };
    this.repoNameInput.addEventListener('keydown', addOnEnter);
    this.repoTargetInput.addEventListener('keydown', addOnEnter);

    this.repoList.addEventListener('click', async (e) => {
      const removeBtn = e.target.closest('[data-remove-repo]');
      if (!removeBtn) return;
      await this.removeRepository(removeBtn.dataset.removeRepo);
    });

    this.repoList.addEventListener('change', async (e) => {
      const input = e.target.closest('[data-repo-target]');
      if (!input) return;
      input.value = await this.updateRepositoryTarget(input.dataset.repoTarget, input.value);
    });

    // Reset button
    this.resetBtn.addEventListener('click', async () => {
      await this.resetToDefault();
    });

    // Save button
    this.saveBtn.addEventListener('click', async () => {
      await this.saveAllSettings();
    });
  }

  renderTypes() {
    const types = this.settings.typePrefixes || [];
    this.typeList.innerHTML = '';

    if (!types.length) {
      const empty = document.createElement('li');
      empty.className = 'repo-empty';
      empty.textContent = 'No types yet. Unknown work items use the default prefix.';
      this.typeList.appendChild(empty);
      return;
    }

    types.forEach((entry, index) => {
      const item = document.createElement('li');
      item.className = 'repo-item';

      const typeInput = document.createElement('input');
      typeInput.className = 'repo-name-input';
      typeInput.value = entry.type;
      typeInput.dataset.typeIndex = String(index);
      typeInput.dataset.typeField = 'type';
      typeInput.setAttribute('aria-label', 'Work item type');

      const prefixInput = document.createElement('input');
      prefixInput.className = 'repo-target-input';
      prefixInput.value = entry.prefix;
      prefixInput.dataset.typeIndex = String(index);
      prefixInput.dataset.typeField = 'prefix';
      prefixInput.setAttribute('aria-label', `Prefix for ${entry.type}`);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'repo-remove';
      removeBtn.dataset.removeType = String(index);
      removeBtn.textContent = 'Remove';

      item.appendChild(typeInput);
      item.appendChild(prefixInput);
      item.appendChild(removeBtn);
      this.typeList.appendChild(item);
    });
  }

  async addType() {
    const type = this.typeNameInput.value.trim().toLowerCase();
    const prefix = this.typePrefixInput.value.trim();

    if (!type || !prefix) {
      this.showStatus('Type and prefix are required.', 'error');
      return;
    }

    const types = this.settings.typePrefixes || [];
    if (types.some((entry) => entry.type.toLowerCase() === type)) {
      this.showStatus('That work item type is already added.', 'error');
      return;
    }

    this.settings.typePrefixes = [...types, { type, prefix }];
    await saveSettings(this.settings);
    this.typeNameInput.value = '';
    this.typePrefixInput.value = '';
    this.renderTypes();
    this.showStatus('Work item type added.', 'success');
  }

  async updateType(index, field, value) {
    const entry = this.settings.typePrefixes[index];
    if (!entry || (field !== 'type' && field !== 'prefix')) return;

    const next = field === 'type' ? value.trim().toLowerCase() : value.trim();
    if (!next) {
      this.renderTypes();
      this.showStatus('Type and prefix are required.', 'error');
      return;
    }

    if (field === 'type' && this.settings.typePrefixes.some((item, itemIndex) => itemIndex !== index && item.type === next)) {
      this.renderTypes();
      this.showStatus('That work item type is already added.', 'error');
      return;
    }

    entry[field] = next;
    await saveSettings(this.settings);
    this.renderTypes();
  }

  async removeType(index) {
    this.settings.typePrefixes = (this.settings.typePrefixes || []).filter((_, itemIndex) => itemIndex !== index);
    await saveSettings(this.settings);
    this.renderTypes();
    this.showStatus('Work item type removed.', 'success');
  }

  renderRepositories() {
    const repos = this.settings.repositories || [];
    this.repoList.innerHTML = '';

    if (!repos.length) {
      const empty = document.createElement('li');
      empty.className = 'repo-empty';
      empty.textContent = 'No repositories yet. Add one to enable Create PR.';
      this.repoList.appendChild(empty);
      return;
    }

    for (const repo of repos) {
      const item = document.createElement('li');
      item.className = 'repo-item';

      const details = document.createElement('div');
      details.style.cssText = 'flex: 1; min-width: 0;';
      const name = document.createElement('div');
      name.className = 'repo-item-name';
      name.textContent = repo.name;
      const target = document.createElement('input');
      target.className = 'repo-target-input';
      target.value = repo.targetRef || 'develop';
      target.dataset.repoTarget = repo.name;
      target.setAttribute('aria-label', `Target branch for ${repo.name}`);
      target.style.width = '100%';
      target.style.marginTop = '4px';
      details.appendChild(name);
      details.appendChild(target);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'repo-remove';
      removeBtn.dataset.removeRepo = repo.name;
      removeBtn.textContent = 'Remove';

      item.appendChild(details);
      item.appendChild(removeBtn);
      this.repoList.appendChild(item);
    }
  }

  async addRepository() {
    const name = this.repoNameInput.value.trim();
    const targetRef = this.repoTargetInput.value.trim() || 'develop';

    if (!name) {
      this.showStatus('Repository name is required.', 'error');
      return;
    }

    const repos = this.settings.repositories || [];
    if (repos.some((repo) => repo.name.toLowerCase() === name.toLowerCase())) {
      this.showStatus('That repository is already added.', 'error');
      return;
    }

    const next = [...repos, { name, targetRef }];
    this.settings.repositories = next;
    if (!this.settings.lastUsedRepo) {
      this.settings.lastUsedRepo = name;
    }

    await saveSettings(this.settings);
    this.repoNameInput.value = '';
    this.repoTargetInput.value = '';
    this.renderRepositories();
    this.showStatus('Repository added.', 'success');
  }

  async removeRepository(name) {
    const next = (this.settings.repositories || []).filter((repo) => repo.name !== name);
    this.settings.repositories = next;
    if (this.settings.lastUsedRepo === name) {
      this.settings.lastUsedRepo = next[0]?.name || '';
    }

    await saveSettings(this.settings);
    this.renderRepositories();
    this.showStatus('Repository removed.', 'success');
  }

  async updateRepositoryTarget(name, value) {
    const repo = (this.settings.repositories || []).find((item) => item.name === name);
    if (!repo) return;

    repo.targetRef = value.trim() || 'develop';
    await saveSettings(this.settings);
    this.showStatus('Target branch updated.', 'success');
    return repo.targetRef;
  }

  updatePreview() {
    const sample = {
      prefix: 'feat',
      id: '1234',
      slug: 'example-task-title',
      title: 'example task title',
      action: 'Implements',
    };
    const preview = fillTemplate(this.structureInput.value, sample);
    this.previewText.textContent = preview || 'Enter a valid structure...';

    const commit = fillTemplate(this.commitInput.value, sample);
    this.commitPreview.textContent = commit || 'Enter a valid structure...';
  }

  async updateSetting(key, value) {
    await updateSetting(key, value);
    this.settings[key] = value;
  }

  async resetToDefault() {
    this.settings = {
      ...DEFAULT_SETTINGS,
      repositories: DEFAULT_SETTINGS.repositories.map((repo) => ({ ...repo })),
      typePrefixes: DEFAULT_SETTINGS.typePrefixes.map((entry) => ({ ...entry })),
    };

    this.loadSettings();
    this.updatePreview();
    
    // Save reset settings
    await saveSettings(this.settings);
    
    this.showStatus('Settings reset to default!', 'success');
  }

  async saveAllSettings() {
    if (await saveSettings(this.settings)) {
      this.showStatus('Settings saved successfully!', 'success');
    } else {
      this.showStatus('Failed to save settings!', 'error');
    }
  }

  showStatus(message, type) {
    this.status.textContent = message;
    this.status.className = `status ${type}`;
    this.status.style.display = 'block';
    
    setTimeout(() => {
      this.status.style.display = 'none';
    }, 3000);
  }
}

// Initialize the popup when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new SettingsPopup();
});
