// FocusTab - New Tab Dashboard JS
// Phase 1: Wallpaper, Quote, and Greeting logic

const QUOTES = [
  { text: "Do something today that your future self will thank you for.", author: "Anonymous" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Small steps every day lead to big results.", author: "Anonymous" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Quality means doing it right when no one is looking.", author: "Henry Ford" },
  { text: "Your limit is only your imagination.", author: "Anonymous" },
  { text: "Push yourself, because no one else is going to do it for you.", author: "Anonymous" },
  { text: "Great things never come from comfort zones.", author: "Anonymous" },
  { text: "Dream it. Wish it. Do it.", author: "Anonymous" },
  { text: "Success doesn't just find you. You have to go out and get it.", author: "Anonymous" },
  { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Anonymous" },
  { text: "Dream bigger. Do bigger.", author: "Anonymous" },
  { text: "Don't stop when you're tired. Stop when you're done.", author: "Anonymous" },
  { text: "Wake up with determination. Go to bed with satisfaction.", author: "Anonymous" },
  { text: "Do it with passion or not at all.", author: "Anonymous" },
  { text: "Begin anywhere. Just begin.", author: "John Cage" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Mastering others is strength. Mastering yourself is true power.", author: "Lao Tzu" },
  { text: "If you want to live a happy life, tie it to a goal, not to people or things.", author: "Albert Einstein" },
  { text: "Concentrate all your thoughts upon the work at hand. The sun's rays do not burn until brought to a focus.", author: "Alexander Graham Bell" },
  { text: "The critical ingredient is getting off your butt and doing something.", author: "Nolan Bushnell" },
  { text: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky" }
];

let tasksState = [];
let blockListState = [];
let pendingWallpaperBase64 = null;
let focusModeActive = false;

// Domains auto-blocked when Focus Mode is ON
const FOCUS_MODE_DOMAINS = [
  'instagram.com',
  'youtube.com',
  'facebook.com',
  'whatsapp.com'
];
const CELEBRATIONS = [
  "✅ Crushed it!",
  "🔥 That's what I'm talking about!",
  "⚡ One step closer!",
  "🎉 Look at you go!",
  "💪 You're on a roll!",
  "🚀 Nailed it!"
];

document.addEventListener('DOMContentLoaded', () => {
  initializeDashboard();
});

function initializeDashboard() {
  // Fetch values from chrome.storage.local (with safety fallback for browser preview)
  const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

  if (isExtensionContext) {
    chrome.storage.local.get(['wallpaper', 'userName', 'tasks', 'blockList', 'focusModeActive', 'focusMessage'], (result) => {
      try {
        // Set wallpaper if custom one is present
        if (result.wallpaper) {
          document.body.style.backgroundImage = `url(${result.wallpaper})`;
        }
        
        // Set custom greeting
        const userName = result.userName || 'Friend';
        setGreeting(userName);
        
        // Populate settings name input field
        const nameInput = document.getElementById('settings-name-input');
        if (nameInput) nameInput.value = userName;

        // Load tasks
        tasksState = result.tasks || [];
        renderTaskList();
        updateFocusPrompt();

        // Load blocklist
        blockListState = result.blockList || [];
        renderBlockChips();

        // Load focus mode state
        focusModeActive = result.focusModeActive || false;
        applyFocusModeUI(focusModeActive);

        // Pre-fill focus message
        const focusMsgInput = document.getElementById('settings-focus-message');
        if (focusMsgInput && result.focusMessage) focusMsgInput.value = result.focusMessage;
      } catch (err) {
        console.error('Error loading config from chrome.storage.local', err);
        setGreeting('Friend');
        renderTaskList();
        updateFocusPrompt();
      }
    });
  } else {
    // Local web preview / testing fallback
    console.warn('chrome.storage.local is not available. Using local defaults.');
    
    // Load local defaults
    const userName = localStorage.getItem('userName') || 'Friend';
    setGreeting(userName);
    const nameInput = document.getElementById('settings-name-input');
    if (nameInput) nameInput.value = userName === 'Friend' ? '' : userName;

    const savedWallpaper = localStorage.getItem('wallpaper');
    if (savedWallpaper) {
      document.body.style.backgroundImage = `url(${savedWallpaper})`;
    }

    try {
      tasksState = JSON.parse(localStorage.getItem('tasks')) || [];
    } catch (e) {
      tasksState = [];
    }
    renderTaskList();
    updateFocusPrompt();

    try {
      blockListState = JSON.parse(localStorage.getItem('blockList')) || [];
    } catch (e) {
      blockListState = [];
    }
    renderBlockChips();
  }

  // Pick and display daily quote
  setQuote();

  // Set up focus mode toggle interaction
  setupFocusMode();
  
  // Set up task input and event listeners
  setupEventListeners();
}

// ──────────────────────────────────────────────────────────
// Focus Mode
// ──────────────────────────────────────────────────────────

function applyFocusModeUI(isActive) {
  const btn = document.getElementById('focus-mode-btn');
  const statusEl = document.getElementById('focus-mode-status');
  const settingsBtn = document.getElementById('settings-focus-mode-btn');
  const settingsLabel = document.getElementById('settings-focus-mode-label');
  const label = document.getElementById('focus-mode-label');

  if (btn) btn.classList.toggle('active', isActive);
  if (statusEl) {
    statusEl.textContent = isActive ? 'ON' : 'OFF';
    statusEl.classList.toggle('active', isActive);
  }
  if (settingsBtn) settingsBtn.classList.toggle('active', isActive);
  if (settingsLabel) settingsLabel.textContent = isActive ? 'ON' : 'OFF';
  if (label) label.textContent = isActive ? 'Focus Mode: ON' : 'Focus Mode';
}

async function toggleFocusMode() {
  focusModeActive = !focusModeActive;
  applyFocusModeUI(focusModeActive);

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    // Merge FOCUS_MODE_DOMAINS with the existing user blockList when ON
    const data = await chrome.storage.local.get(['blockList']);
    let existingList = data.blockList || [];

    if (focusModeActive) {
      // Add focus domains if not already present
      const merged = [...new Set([...FOCUS_MODE_DOMAINS, ...existingList])];
      await chrome.storage.local.set({ focusModeActive: true, blockList: merged });
      blockListState = merged;
    } else {
      // Remove FOCUS_MODE_DOMAINS from the active list
      const filtered = existingList.filter(d => !FOCUS_MODE_DOMAINS.includes(d));
      await chrome.storage.local.set({ focusModeActive: false, blockList: filtered });
      blockListState = filtered;
    }
    renderBlockChips();
  }
}

function setupFocusMode() {
  const dashBtn = document.getElementById('focus-mode-btn');
  const settingsBtn = document.getElementById('settings-focus-mode-btn');
  const focusMsgSave = document.getElementById('settings-focus-message-save');
  const focusMsgFeedback = document.getElementById('settings-focus-message-feedback');

  if (dashBtn) dashBtn.addEventListener('click', toggleFocusMode);
  if (settingsBtn) settingsBtn.addEventListener('click', toggleFocusMode);

  if (focusMsgSave) {
    focusMsgSave.addEventListener('click', () => {
      const msg = document.getElementById('settings-focus-message')?.value?.trim();
      if (!msg) return;
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ focusMessage: msg }, () => {
          if (focusMsgFeedback) {
            focusMsgFeedback.textContent = '✓ Saved!';
            setTimeout(() => { focusMsgFeedback.textContent = ''; }, 2000);
          }
        });
      }
    });
  }
}


function getDayOfYear() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now - start;
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}


function setQuote() {
  const quoteTextElem = document.getElementById('quote-text');
  const quoteAuthorElem = document.getElementById('quote-author');
  
  if (!quoteTextElem || !quoteAuthorElem) return;

  const dayOfYear = getDayOfYear();
  const quoteIndex = dayOfYear % QUOTES.length;
  const dailyQuote = QUOTES[quoteIndex];

  quoteTextElem.textContent = `"${dailyQuote.text}"`;
  if (dailyQuote.author) {
    quoteAuthorElem.textContent = `— ${dailyQuote.author}`;
    quoteAuthorElem.style.display = 'inline';
  } else {
    quoteAuthorElem.style.display = 'none';
  }
}

function setGreeting(name) {
  const greetingElem = document.getElementById('greeting-text');
  if (!greetingElem) return;

  const currentHour = new Date().getHours();
  let salutation = 'Good morning';

  if (currentHour >= 5 && currentHour < 12) {
    salutation = 'Good morning';
  } else if (currentHour >= 12 && currentHour < 17) {
    salutation = 'Good afternoon';
  } else if (currentHour >= 17 && currentHour < 21) {
    salutation = 'Good evening';
  } else {
    salutation = 'Good night';
  }

  greetingElem.textContent = `${salutation}, ${name} 👋`;
}

function setupEventListeners() {
  const taskInput = document.getElementById('task-input');
  const addTaskBtn = document.getElementById('add-task-btn');
  const focusPrompt = document.getElementById('focus-prompt');

  // Task events
  if (taskInput) {
    taskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        addTask();
      }
    });
  }

  if (addTaskBtn) {
    addTaskBtn.addEventListener('click', () => {
      addTask();
    });
  }

  if (focusPrompt) {
    focusPrompt.addEventListener('click', () => {
      // Focus input only when there are no tasks (static prompt state)
      if (tasksState.length === 0 && taskInput) {
        taskInput.focus();
      }
    });
  }

  // Settings Panel toggle
  const settingsPanel = document.getElementById('settings-panel');
  const settingsToggleBtn = document.getElementById('settings-toggle-btn');
  const settingsCloseBtn = document.getElementById('settings-close-btn');

  if (settingsToggleBtn && settingsPanel) {
    settingsToggleBtn.addEventListener('click', () => {
      settingsPanel.classList.toggle('open');
    });
  }

  if (settingsCloseBtn && settingsPanel) {
    settingsCloseBtn.addEventListener('click', () => {
      settingsPanel.classList.remove('open');
    });
  }

  // Click outside to close settings
  document.addEventListener('click', (e) => {
    if (settingsPanel && settingsPanel.classList.contains('open') && settingsToggleBtn) {
      if (!settingsPanel.contains(e.target) && !settingsToggleBtn.contains(e.target)) {
        settingsPanel.classList.remove('open');
      }
    }
  });

  // Settings Name Save
  const saveNameBtn = document.getElementById('settings-name-save-btn');
  const nameInput = document.getElementById('settings-name-input');
  const nameFeedback = document.getElementById('settings-name-feedback');

  if (saveNameBtn && nameInput) {
    saveNameBtn.addEventListener('click', () => {
      const newName = nameInput.value.trim() || 'Friend';
      const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
      
      const onSaveSuccess = () => {
        setGreeting(newName);
        if (nameFeedback) {
          nameFeedback.textContent = 'Name updated ✓';
          setTimeout(() => nameFeedback.textContent = '', 2000);
        }
      };

      if (isExtensionContext) {
        chrome.storage.local.set({ userName: newName }, onSaveSuccess);
      } else {
        localStorage.setItem('userName', newName);
        onSaveSuccess();
      }
    });
  }

  // Wallpaper Upload triggers
  const wallpaperInput = document.getElementById('settings-wallpaper-input');
  const wallpaperPreviewContainer = document.getElementById('settings-wallpaper-preview-container');
  const wallpaperPreview = document.getElementById('settings-wallpaper-preview');

  if (wallpaperInput) {
    wallpaperInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Size validation (5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image too large. Please use a file under 5MB.');
        wallpaperInput.value = '';
        return;
      }

      // Format validation
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        alert('Invalid format. Please upload a JPG, PNG, or WEBP photo.');
        wallpaperInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        pendingWallpaperBase64 = event.target.result;
        if (wallpaperPreview && wallpaperPreviewContainer) {
          wallpaperPreview.src = pendingWallpaperBase64;
          wallpaperPreviewContainer.style.display = 'block';
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // Apply custom wallpaper
  const applyWallpaperBtn = document.getElementById('settings-wallpaper-apply');
  if (applyWallpaperBtn) {
    applyWallpaperBtn.addEventListener('click', () => {
      if (!pendingWallpaperBase64) return;

      const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
      const onApplySuccess = () => {
        document.body.style.backgroundImage = `url(${pendingWallpaperBase64})`;
        pendingWallpaperBase64 = null;
        if (wallpaperPreviewContainer) wallpaperPreviewContainer.style.display = 'none';
        if (wallpaperInput) wallpaperInput.value = '';
      };

      if (isExtensionContext) {
        chrome.storage.local.set({ wallpaper: pendingWallpaperBase64 }, onApplySuccess);
      } else {
        localStorage.setItem('wallpaper', pendingWallpaperBase64);
        onApplySuccess();
      }
    });
  }

  // Reset Wallpaper
  const resetWallpaperBtn = document.getElementById('settings-wallpaper-reset');
  if (resetWallpaperBtn) {
    resetWallpaperBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
      const onResetSuccess = () => {
        document.body.style.backgroundImage = `url('assets/default-wallpaper.jpg')`;
        if (wallpaperPreviewContainer) wallpaperPreviewContainer.style.display = 'none';
        if (wallpaperInput) wallpaperInput.value = '';
      };

      if (isExtensionContext) {
        chrome.storage.local.remove('wallpaper', onResetSuccess);
      } else {
        localStorage.removeItem('wallpaper');
        onResetSuccess();
      }
    });
  }

  // Block List Adding
  const blockAddBtn = document.getElementById('settings-block-add-btn');
  const blockInput = document.getElementById('settings-block-input');

  if (blockAddBtn && blockInput) {
    blockAddBtn.addEventListener('click', () => {
      addBlockedDomain();
    });
    blockInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        addBlockedDomain();
      }
    });
  }
}

function addTask() {
  const taskInput = document.getElementById('task-input');
  if (!taskInput) return;

  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
    text: text,
    done: false,
    createdAt: Date.now()
  };

  tasksState.push(newTask);
  saveTasks();
  renderTaskList();
  updateFocusPrompt();
  
  taskInput.value = '';
}

function saveTasks() {
  const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  if (isExtensionContext) {
    chrome.storage.local.set({ tasks: tasksState }, () => {
      if (chrome.runtime.lastError) {
        console.error('Error saving tasks to chrome.storage.local', chrome.runtime.lastError);
      }
    });
  } else {
    localStorage.setItem('tasks', JSON.stringify(tasksState));
  }
}

function renderTaskList() {
  const taskListElem = document.getElementById('task-list');
  if (!taskListElem) return;

  taskListElem.innerHTML = '';

  if (tasksState.length === 0) {
    const emptyState = document.createElement('li');
    emptyState.className = 'task-item empty-state';
    emptyState.style.justifyContent = 'center';
    emptyState.style.color = 'var(--text-muted)';
    emptyState.style.fontStyle = 'italic';
    emptyState.textContent = 'No tasks yet. Add one above!';
    taskListElem.appendChild(emptyState);
    return;
  }

  // Sort tasks: incomplete first (by creation time), completed at the bottom
  const sortedTasks = [...tasksState].sort((a, b) => {
    if (a.done === b.done) {
      return a.createdAt - b.createdAt;
    }
    return a.done ? 1 : -1;
  });

  sortedTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.done ? 'completed' : ''}`;
    li.dataset.id = task.id;

    // Checkbox container
    const label = document.createElement('label');
    label.className = 'task-checkbox-container';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => toggleTaskDone(task.id));

    const span = document.createElement('span');
    span.className = 'custom-checkbox';

    label.appendChild(checkbox);
    label.appendChild(span);

    // Task text
    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = task.text;

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-delete-btn';
    deleteBtn.innerHTML = '&#x2715;'; // ✕ icon
    deleteBtn.ariaLabel = 'Delete task';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(label);
    li.appendChild(textSpan);
    li.appendChild(deleteBtn);

    taskListElem.appendChild(li);
  });
}

function toggleTaskDone(id) {
  const task = tasksState.find(t => t.id === id);
  if (!task) return;

  const wasDone = task.done;
  task.done = !task.done;

  saveTasks();
  renderTaskList();
  updateFocusPrompt();

  // Celebrate ONLY if checking a task off (moving false -> true)
  if (!wasDone && task.done) {
    showCelebration();
  }
}

function showCelebration() {
  const toast = document.getElementById('celebration-toast');
  if (!toast) return;

  const randomIndex = Math.floor(Math.random() * CELEBRATIONS.length);
  toast.textContent = CELEBRATIONS[randomIndex];

  toast.classList.add('show');

  // Cancel any existing running timeout to reset the clock properly
  if (window.celebrationTimeout) {
    clearTimeout(window.celebrationTimeout);
  }

  window.celebrationTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

function deleteTask(id) {
  tasksState = tasksState.filter(t => t.id !== id);
  saveTasks();
  renderTaskList();
  updateFocusPrompt();
}

function updateFocusPrompt() {
  const focusPrompt = document.getElementById('focus-prompt');
  if (!focusPrompt) return;

  const incompleteTasks = tasksState.filter(t => !t.done);

  if (incompleteTasks.length === 0) {
    focusPrompt.textContent = 'What is your main focus today?';
    focusPrompt.classList.add('clickable');
  } else {
    const firstIncomplete = incompleteTasks[0];
    focusPrompt.textContent = `Today's focus: ${firstIncomplete.text}`;
    focusPrompt.classList.remove('clickable');
  }
}

function addBlockedDomain() {
  const blockInput = document.getElementById('settings-block-input');
  if (!blockInput) return;

  let domain = blockInput.value.trim().toLowerCase();
  if (!domain) return;

  // Basic domain format check: must contain a dot
  if (!domain.includes('.')) {
    alert('Invalid domain format. Domain must contain a "." (e.g. twitter.com)');
    return;
  }

  // Normalization: strip protocol, www, and any paths/slashes
  domain = domain.replace(/^(https?:\/\/)?(www\.)?/, '');
  domain = domain.split('/')[0];

  if (blockListState.includes(domain)) {
    alert('Domain is already in the block list!');
    blockInput.value = '';
    return;
  }

  blockListState.push(domain);
  saveBlockList();
  renderBlockChips();
  blockInput.value = '';
}

function saveBlockList() {
  const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  if (isExtensionContext) {
    chrome.storage.local.set({ blockList: blockListState }, () => {
      if (chrome.runtime.lastError) {
        console.error('Error saving blockList to chrome.storage.local', chrome.runtime.lastError);
      }
    });
  } else {
    localStorage.setItem('blockList', JSON.stringify(blockListState));
  }
}

function renderBlockChips() {
  const listElem = document.getElementById('settings-block-list');
  if (!listElem) return;

  listElem.innerHTML = '';

  blockListState.forEach(domain => {
    const chip = document.createElement('div');
    chip.className = 'block-chip';
    chip.textContent = domain;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'block-chip-remove';
    removeBtn.innerHTML = '&times;';
    removeBtn.ariaLabel = `Remove ${domain} from block list`;
    removeBtn.addEventListener('click', () => {
      removeBlockedDomain(domain);
    });

    chip.appendChild(removeBtn);
    listElem.appendChild(chip);
  });
}

function removeBlockedDomain(domain) {
  blockListState = blockListState.filter(d => d !== domain);

  // Clean up any active bypass timers in background when deleting domain
  const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  if (isExtensionContext) {
    chrome.storage.local.get('bypassList', (result) => {
      let bypassList = result.bypassList || [];
      if (bypassList.includes(domain)) {
        bypassList = bypassList.filter(d => d !== domain);
        chrome.storage.local.set({ bypassList });
      }
    });
  }

  saveBlockList();
  renderBlockChips();
}
