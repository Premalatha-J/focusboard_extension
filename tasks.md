# FocusTab Implementation Tasks

This file outlines the step-by-step implementation tasks for FocusTab, a Manifest V3 Chrome Extension. Each task is granular and organized by phase, showing dependencies.

---

## Phase 1: Chrome Extension Scaffold + Wallpaper + Quote + Greeting

### 1.1 Project Structure Setup
- [x] Create `manifest.json` with Manifest V3 structure and `storage` permissions.
- [x] Create `newtab.html` skeleton linking to `newtab.css` and `newtab.js`.
- [x] Create directory structure: `assets/` and `icons/`.
- [x] Place default icons in `icons/` (`icon16.png`, `icon48.png`, `icon128.png`). (Can use placeholder assets/styles or simple SVGs to begin).
- [x] Place a default nature photo in `assets/default-wallpaper.jpg`.

### 1.2 Layout & Basic Styling (CSS)
- [x] Write CSS in `newtab.css` to reset default margins and occupy `min-height: 100vh` without scrollbars.
- [x] Set background image properties: `background-size: cover`, `background-position: center`, `background-attachment: fixed`.
- [x] Add a semi-transparent dark overlay (`rgba(0,0,0,0.25)`) to improve text legibility.
- [x] Define the glassmorphism (frosted glass) CSS utility class using `backdrop-filter: blur(12px)`, `background: rgba(255,255,255,0.15)`, subtle white border, and rounded corners.
- [x] Set up typography imports (Google Font `Inter`) and base styling for headers and text.

### 1.3 Wallpaper Logic
- [x] Implement local storage retrieval for the `wallpaper` key in `newtab.js`.
- [x] Fall back to the bundled `assets/default-wallpaper.jpg` if no custom wallpaper exists in `chrome.storage.local`.
- [x] Fall back to CSS gradient `linear-gradient(135deg, #1a1a2e, #16213e)` if file loading fails.

### 1.4 Motivational Quote Card
- [x] Embed an array of 20-30 motivational quotes with author attributions in `newtab.js`.
- [x] Implement deterministic quote rotation based on current day of year (`dayOfYear % quotes.length`).
- [x] Display the daily quote in a centered frosted-glass card near the top of the page (~15-20% from the top).

### 1.5 Greeting & Focus Prompt (Static)
- [x] Retrieve `userName` from `chrome.storage.local`, defaulting to `"Friend"` if not set.
- [x] Implement time-of-day detection (5am-12pm Morning, 12pm-5pm Afternoon, 5pm-9pm Evening, 9pm-5am Night).
- [x] Render the greeting message: `"Good [Time of Day], [Name] 👋"`.
- [x] Render the static daily focus prompt below the greeting: `"What is your main focus today?"`.

---

## Phase 2: Task Manager (Depends on Phase 1)

### 2.1 UI Component
- [x] Create the HTML template for the Task Panel container in `newtab.html`.
- [x] Style the Task Panel in `newtab.css` as a frosted-glass card, centered below the greeting or right-aligned (width `min(420px, 90vw)`, max 7 visible tasks with internal scrolling).
- [x] Build a clean, styled text input field for tasks with placeholder `"Add a task… press Enter"`.

### 2.2 Task Operations (CRUD)
- [x] Define helper functions for storage read/write of `tasks` array.
- [x] Implement Add Task logic: validate trimmed input, generate UUID (`crypto.randomUUID()`), append task object to list in storage, clear input, and re-render.
- [x] Implement Render Task List logic: display each task with checkbox, task text, and delete icon (visible on hover).
- [x] Implement Delete Task logic: remove target task from array on delete button click, update storage, and re-render.

### 2.3 Task Completion & Celebration
- [x] Implement Toggle Done logic: toggle `task.done` state and save.
- [x] Add CSS transitions for task completion: strikethrough text and row fading.
- [x] Sort completed tasks to the bottom of the rendered list.
- [x] Build appreciation flow: select a random celebratory message (e.g. `"✅ Crushed it!"`) and display it at the top of the task list for 2.5 seconds on task completion.

### 2.4 Focus Prompt Integration
- [x] Modify the daily focus prompt behavior:
  - [x] If no tasks exist, make the prompt clickable to focus the task input.
  - [x] If tasks exist, display the first incomplete task text: `"Today's focus: [Task Text]"`.

---

## Phase 3: Settings Panel (Depends on Phase 2)

### 3.1 Settings Panel UI Scaffold
- [x] Add settings gear icon fixed to bottom-right corner (`opacity: 0.4`, full opacity on hover).
- [x] Add the settings panel HTML container (slide-in sidebar from right, width `340px`, frosted glass design, and Close `✕` button).
- [x] Implement JS toggle behavior: click gear to slide in (transform/translate CSS transitions), click `✕` or click outside to slide out.

### 3.2 Section A: Name Customization
- [x] Build form with text input pre-filled with current `userName` and "Save Name" button.
- [x] Handle save: update `chrome.storage.local` with new name, update the greeting text immediately, and show a temporary inline `"Name updated ✓"` notification.

### 3.3 Section B: Custom Wallpaper Upload
- [x] Build click-to-upload/drag-and-drop zone for nature photos (accepts JPG, JPEG, PNG, WEBP, <= 5MB).
- [x] Implement file validation (type check and size check). Show error if file is over 5MB.
- [x] Convert selected image to base64 data URL using `FileReader`.
- [x] On confirmation ("Use this wallpaper"): save to `chrome.storage.local` under `wallpaper` key and apply to background immediately.
- [x] Add a "Reset to default wallpaper" option to delete custom wallpaper from storage and restore default.

### 3.4 Section C: Block List Configuration
- [x] Add text input for domain name (placeholder `"e.g. twitter.com"`) and "Add" button.
- [x] Add list of currently blocked domains rendered as chips/pill badges with a delete button `✕`.
- [x] Add helper text explaining that site blocking will activate in a future update.
- [x] Implement domain normalization (strip `https://`, `www.`, trailing slashes) and validate containing a `.` before saving to `blockList` array in storage.

---

## Phase 4: Site Blocking (Depends on Phase 3)

### 4.1 Permissions & Scaffold
- [x] Update `manifest.json` permissions to include `"declarativeNetRequest"`, `"alarms"` and `host_permissions: ["<all_urls>"]`.
- [x] Create background script `background.js` and register it in `manifest.json`.

### 4.2 Declarative Net Request Rules
- [x] Implement rule generation logic in `background.js` that maps domains in `blockList` to `declarativeNetRequest` redirect rules.
- [x] Set rules to redirect blocked domain requests to `blocked.html` (including all subdomains).
- [x] Listen to changes in `chrome.storage.local` (`blockList` updates) to dynamically rebuild and update the rules.

### 4.3 Interstitial Page
- [x] Create `blocked.html`, `blocked.css`, and `blocked.js`.
- [x] Style interstitial with the same frosted-glass aesthetics, current wallpaper, and quote.
- [x] Display encouragement message: `"Stay focused, [Name]. You've got this. 💪"`.
- [x] Display user's current task list in a read-only view.
- [x] Build a bypass button "I need to visit this site" that dynamically whitelist the domain for 5 minutes (temporarily updating or bypassing the redirect rule).
