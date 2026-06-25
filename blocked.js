// FocusTab Interstitial Page - blocked.js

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

document.addEventListener('DOMContentLoaded', () => {
  initializeBlockedPage();
});

function initializeBlockedPage() {
  const isExtensionContext = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

  // Get blocked domain from query parameter and update subtext
  const urlParams = new URLSearchParams(window.location.search);
  const blockedDomain = urlParams.get('url');
  const subtextElem = document.querySelector('.reminder-subtext');
  if (subtextElem && blockedDomain) {
    subtextElem.innerHTML = `<strong>${blockedDomain}</strong> is blocked during Focus Mode.`;
  }

  if (isExtensionContext) {
    chrome.storage.local.get(['wallpaper', 'userName', 'tasks', 'focusMessage'], (result) => {

      try {
        // Load custom wallpaper
        if (result.wallpaper) {
          document.body.style.backgroundImage = `url(${result.wallpaper})`;
        }
        
        // Load name & build the focus message heading
        const userName = result.userName || 'Friend';
        const tasks = result.tasks || [];
        const activeTasks = tasks.filter(t => !t.done);
        const firstTask = activeTasks.length > 0 ? activeTasks[0].text : null;

        const encouragementElem = document.getElementById('encouragement-text');
        if (encouragementElem) {
          if (result.focusMessage) {
            // User's custom focus message takes priority
            encouragementElem.textContent = `🎯 ${result.focusMessage}`;
          } else if (firstTask) {
            // Fall back to their first incomplete task
            encouragementElem.textContent = `🎯 ${userName}, focus on: ${firstTask}`;
          } else {
            encouragementElem.textContent = `Stay focused, ${userName}. You've got this. 💪`;
          }
        }

        // Render read-only tasks (incomplete items only)
        renderReadOnlyTasks(tasks);
      } catch (err) {
        console.error('Error fetching settings on blocked page', err);
        renderReadOnlyTasks([]);
      }
    });
  } else {
    // Local web preview fallback
    console.warn('chrome.storage.local is not available. Using local defaults.');
    
    const savedWallpaper = localStorage.getItem('wallpaper');
    if (savedWallpaper) {
      document.body.style.backgroundImage = `url(${savedWallpaper})`;
    }

    const userName = localStorage.getItem('userName') || 'Friend';
    const encouragementElem = document.getElementById('encouragement-text');
    if (encouragementElem) {
      encouragementElem.textContent = `Stay focused, ${userName}. You've got this. 💪`;
    }

    let tasks = [];
    try {
      tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    } catch(e) {
      tasks = [];
    }
    renderReadOnlyTasks(tasks);
  }

  // Load deterministic quote
  setQuote();

  // Setup click event handlers
  setupActionButtons();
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

function renderReadOnlyTasks(tasks) {
  const taskListElem = document.getElementById('read-only-task-list');
  if (!taskListElem) return;

  taskListElem.innerHTML = '';

  // Get active incomplete tasks only
  const activeTasks = tasks.filter(t => !t.done);

  if (activeTasks.length === 0) {
    const emptyState = document.createElement('li');
    emptyState.className = 'task-item';
    emptyState.style.color = 'var(--text-muted)';
    emptyState.style.fontStyle = 'italic';
    emptyState.style.justifyContent = 'center';
    emptyState.textContent = 'No active tasks! Add tasks on your dashboard.';
    taskListElem.appendChild(emptyState);
    return;
  }

  activeTasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.className = 'task-item';

    const dot = document.createElement('span');
    dot.className = `task-dot ${index === 0 ? 'active' : ''}`; // Highlight the current focus task

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    li.appendChild(dot);
    li.appendChild(text);
    taskListElem.appendChild(li);
  });
}

function setupActionButtons() {
  const bypassBtn = document.getElementById('bypass-btn');
  const dashboardBtn = document.getElementById('dashboard-btn');

  // Extract domain from query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const blockedDomain = urlParams.get('url');

  if (bypassBtn) {
    // Hide bypass button if no domain is provided in parameters (direct preview state)
    if (!blockedDomain) {
      bypassBtn.style.display = 'none';
    }

    bypassBtn.addEventListener('click', () => {
      if (!blockedDomain) return;

      const isExtensionContext = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage;
      if (isExtensionContext) {
        // Send message to background.js to disable blocking rule temporarily
        chrome.runtime.sendMessage({ action: 'bypass', domain: blockedDomain }, (response) => {
          if (response && response.success) {
            // Redirect to target site
            window.location.href = `https://${blockedDomain}`;
          } else {
            alert('Failed to authorize bypass. Please try again.');
          }
        });
      } else {
        alert(`Bypass triggered for preview: Redirecting to https://${blockedDomain}`);
        window.location.href = `https://${blockedDomain}`;
      }
    });
  }

  if (dashboardBtn) {
    dashboardBtn.addEventListener('click', () => {
      const isExtensionContext = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL;
      if (isExtensionContext) {
        window.location.href = chrome.runtime.getURL('newtab.html');
      } else {
        // Fallback for preview
        window.location.href = 'newtab.html';
      }
    });
  }
}
