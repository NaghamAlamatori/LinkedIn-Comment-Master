// Popup Script - Handles UI logic and state management

// State management
let appState = {
  currentView: 'setup', // setup, loading, results, error
  apiKey: null,
  selectedLLM: 'GEMINI',
  postContent: null,
  generatedComments: null,
  errorMessage: null
};

// DOM References
const views = {
  setup: document.getElementById('setupView'),
  loading: document.getElementById('loadingView'),
  results: document.getElementById('resultsView'),
  error: document.getElementById('errorView')
};

const ui = {
  llmSelect: document.getElementById('llmSelect'),
  apiKeyInput: document.getElementById('apiKeyInput'),
  saveApiKeyBtn: document.getElementById('saveApiKeyBtn'),
  helpText: document.getElementById('helpText'),

  settingsBtn: document.getElementById('settingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  modalOverlay: document.getElementById('modalOverlay'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  settingsLlmSelect: document.getElementById('settingsLlmSelect'),
  settingsApiKeyInput: document.getElementById('settingsApiKeyInput'),
  updateSettingsBtn: document.getElementById('updateSettingsBtn'),
  clearSettingsBtn: document.getElementById('clearSettingsBtn'),

  commentsContainer: document.getElementById('commentsContainer'),
  regenerateBtn: document.getElementById('regenerateBtn'),
  backToPostBtn: document.getElementById('backToPostBtn'),

  errorMessage: document.getElementById('errorMessage'),
  retryBtn: document.getElementById('retryBtn'),
  goToSettingsBtn: document.getElementById('goToSettingsBtn')
};

// Initialize on load
document.addEventListener('DOMContentLoaded', init);

/**
 * Initialize the popup
 */
async function init() {
  // Load saved settings
  await loadSettings();

  // Load post content from background script
  await loadPostContent();

  // Set up event listeners
  setupEventListeners();

  // Determine initial view
  if (appState.apiKey) {
    // If we have post content and API key, start generating
    if (appState.postContent) {
      showView('loading');
      generateComments();
    } else {
      showView('setup');
    }
  } else {
    showView('setup');
  }
}

/**
 * Load saved settings from Chrome storage
 */
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get([STORAGE_KEYS.API_KEY, STORAGE_KEYS.SELECTED_LLM], (result) => {
      if (result[STORAGE_KEYS.API_KEY]) {
        appState.apiKey = result[STORAGE_KEYS.API_KEY];
      }
      if (result[STORAGE_KEYS.SELECTED_LLM]) {
        appState.selectedLLM = result[STORAGE_KEYS.SELECTED_LLM];
      }
      // Update UI
      ui.llmSelect.value = appState.selectedLLM;
      ui.settingsLlmSelect.value = appState.selectedLLM;
      if (appState.apiKey) {
        ui.apiKeyInput.value = appState.apiKey;
        ui.settingsApiKeyInput.value = appState.apiKey;
      }
      resolve();
    });
  });
}

/**
 * Load post content from background script
 */
async function loadPostContent() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getPostContent' }, (response) => {
      if (response && response.content) {
        appState.postContent = response.content;
      }
      resolve();
    });
  });
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
  // Setup view
  ui.saveApiKeyBtn.addEventListener('click', saveApiKey);
  ui.llmSelect.addEventListener('change', (e) => {
    appState.selectedLLM = e.target.value;
  });

  // Settings
  ui.settingsBtn.addEventListener('click', openSettings);
  ui.closeSettingsBtn.addEventListener('click', closeSettings);
  ui.modalOverlay.addEventListener('click', closeSettings);
  ui.updateSettingsBtn.addEventListener('click', updateSettings);
  ui.clearSettingsBtn.addEventListener('click', clearSettings);

  // Results view
  ui.regenerateBtn.addEventListener('click', regenerateComments);
  ui.backToPostBtn.addEventListener('click', backToPost);

  // Error view
  ui.retryBtn.addEventListener('click', generateComments);
  ui.goToSettingsBtn.addEventListener('click', openSettings);

  // LLM selection change updates help text
  ui.llmSelect.addEventListener('change', updateHelpText);
  ui.settingsLlmSelect.addEventListener('change', (e) => {
    updateHelpText(undefined, e.target.value);
  });
}

/**
 * Update help text based on selected LLM
 */
function updateHelpText(event, llm = null) {
  const selected = llm || ui.llmSelect.value;
  if (selected === 'GEMINI') {
    ui.helpText.innerHTML = 'Get a free Gemini API key from <a href="https://makersuite.google.com/app/apikey" target="_blank">Google AI Studio</a>';
  } else {
    ui.helpText.innerHTML = 'Get an OpenAI API key from <a href="https://platform.openai.com/api-keys" target="_blank">OpenAI Dashboard</a>';
  }
}

/**
 * Save API key to storage
 */
async function saveApiKey() {
  const apiKey = ui.apiKeyInput.value.trim();
  const llm = ui.llmSelect.value;

  if (!apiKey) {
    showError('Please enter an API key');
    return;
  }

  appState.apiKey = apiKey;
  appState.selectedLLM = llm;

  // Save to Chrome storage
  chrome.storage.sync.set({
    [STORAGE_KEYS.API_KEY]: apiKey,
    [STORAGE_KEYS.SELECTED_LLM]: llm
  }, () => {
    if (chrome.runtime.lastError) {
      showError('Failed to save settings: ' + chrome.runtime.lastError.message);
      return;
    }

    // If we have post content, start generating
    if (appState.postContent) {
      showView('loading');
      generateComments();
    } else {
      showError('No post content found. Please click the button on a LinkedIn post first.');
    }
  });
}

/**
 * Generate comments using background script
 */
async function generateComments() {
  if (!appState.postContent) {
    showError('No post content available. Please navigate back to the post and try again.');
    return;
  }

  if (!appState.apiKey) {
    showError('API key not configured. Please check settings.');
    return;
  }

  showView('loading');

  try {
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          action: 'generateComments',
          postContent: appState.postContent,
          apiKey: appState.apiKey,
          llmType: appState.selectedLLM
        },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response);
          }
        }
      );
    });

    appState.generatedComments = response.comments;
    displayComments(response.comments);
    showView('results');
  } catch (error) {
    showError(
      error.message || 'Failed to generate comments. Please check your API key and try again.'
    );
  }
}

/**
 * Display generated comments
 */
function displayComments(comments) {
  ui.commentsContainer.innerHTML = '';

  comments.forEach((item, index) => {
    const commentDiv = document.createElement('div');
    commentDiv.className = 'comment-item';

    commentDiv.innerHTML = `
      <div class="comment-persona">${htmlEscape(item.persona)}</div>
      <div class="comment-text">${htmlEscape(item.comment)}</div>
      <div class="comment-actions">
        <button class="comment-copy-btn" data-index="${index}">📋 Copy</button>
      </div>
    `;

    // Add copy functionality
    commentDiv.querySelector('.comment-copy-btn').addEventListener('click', (e) => {
      copyToClipboard(item.comment, e.target);
    });

    ui.commentsContainer.appendChild(commentDiv);
  });
}

/**
 * Copy comment to clipboard
 */
async function copyToClipboard(text, buttonElement) {
  try {
    await navigator.clipboard.writeText(text);

    // Update button feedback
    const originalText = buttonElement.textContent;
    buttonElement.textContent = '✅ Copied!';
    buttonElement.classList.add('copied');

    setTimeout(() => {
      buttonElement.textContent = originalText;
      buttonElement.classList.remove('copied');
    }, 2000);
  } catch (error) {
    console.error('Failed to copy:', error);
  }
}

/**
 * Regenerate comments (reload post content)
 */
async function regenerateComments() {
  await loadPostContent();
  generateComments();
}

/**
 * Go back to post (close popup)
 */
function backToPost() {
  // Close the popup
  window.close();
}

/**
 * Open settings modal
 */
function openSettings() {
  ui.settingsModal.classList.remove('hidden');
  ui.modalOverlay.classList.remove('hidden');
  ui.settingsApiKeyInput.focus();
}

/**
 * Close settings modal
 */
function closeSettings() {
  ui.settingsModal.classList.add('hidden');
  ui.modalOverlay.classList.add('hidden');
}

/**
 * Update settings from modal
 */
function updateSettings() {
  const apiKey = ui.settingsApiKeyInput.value.trim();
  const llm = ui.settingsLlmSelect.value;

  if (!apiKey) {
    showError('Please enter an API key');
    return;
  }

  appState.apiKey = apiKey;
  appState.selectedLLM = llm;

  // Save to Chrome storage
  chrome.storage.sync.set({
    [STORAGE_KEYS.API_KEY]: apiKey,
    [STORAGE_KEYS.SELECTED_LLM]: llm
  }, () => {
    if (chrome.runtime.lastError) {
      showError('Failed to save settings: ' + chrome.runtime.lastError.message);
      return;
    }

    // Update main UI
    ui.llmSelect.value = llm;
    ui.apiKeyInput.value = apiKey;

    closeSettings();

    // If we were in results or error view, try to regenerate
    if (appState.currentView === 'results' || appState.currentView === 'error') {
      generateComments();
    }
  });
}

/**
 * Clear all settings
 */
function clearSettings() {
  if (!confirm('This will clear your saved API key. Are you sure?')) {
    return;
  }

  chrome.storage.sync.remove([STORAGE_KEYS.API_KEY, STORAGE_KEYS.SELECTED_LLM], () => {
    appState.apiKey = null;
    ui.apiKeyInput.value = '';
    ui.settingsApiKeyInput.value = '';
    closeSettings();
    showView('setup');
  });
}

/**
 * Show error message
 */
function showError(message) {
  appState.errorMessage = message;
  ui.errorMessage.textContent = message;
  showView('error');
}

/**
 * Switch between views
 */
function showView(viewName) {
  // Hide all views
  Object.values(views).forEach((view) => {
    view.classList.add('hidden');
  });

  // Show selected view
  if (views[viewName]) {
    views[viewName].classList.remove('hidden');
    appState.currentView = viewName;
  }
}

/**
 * HTML escape utility
 */
function htmlEscape(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
