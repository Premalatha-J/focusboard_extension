# PRD: FocusTab — Personal Productivity New Tab Chrome Extension

**Version:** 1.0  
**Type:** Chrome Extension (Manifest V3)  
**Handoff Format:** AI Coding Tool (phase-by-phase)

---

## Overview

FocusTab replaces Chrome's default new tab page with a full-screen personal productivity dashboard. Every time the user opens a new tab, they see a beautiful nature wallpaper, a motivational quote, a personal greeting, a daily focus prompt, and a simple task list — all in one clean interface.

---

## Core Principles

- **Minimal friction:** Everything visible at a glance. No accounts, no sync, no clutter.
- **Local-first:** All data (name, wallpaper, tasks, blocklist) stored in `chrome.storage.local`.
- **Emotionally aware:** Greet the user warmly, celebrate completions, inspire action.
- **Beautiful by default:** Full-screen wallpaper with a frosted-glass UI overlay.

---

## Phases

---

## Phase 1 — Chrome Extension Scaffold + Wallpaper + Quote + Greeting

### Goal
Set up a working Chrome extension that overrides the new tab page with a full-screen wallpaper, a rotating motivational quote, and a personal morning greeting with a daily focus prompt.

---

### 1.1 File Structure

```
focustab/
├── manifest.json
├── newtab.html
├── newtab.js
├── newtab.css
├── background.js (optional, for future use)
├── assets/
│   └── default-wallpaper.jpg   ← bundled fallback nature photo
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

### 1.2 Manifest (Manifest V3)

```json
{
  "manifest_version": 3,
  "name": "FocusTab",
  "version": "1.0",
  "description": "Your personal productivity dashboard on every new tab.",
  "permissions": ["storage"],
  "chrome_url_overrides": {
    "newtab": "newtab.html"
  },
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

---

### 1.3 Wallpaper

**Behavior:**
- On first load, display the bundled `default-wallpaper.jpg` as the full-screen background (`background-size: cover`, `background-position: center`).
- If the user has uploaded a custom wallpaper (stored as a base64 data URL in `chrome.storage.local` under key `wallpaper`), use that instead.
- The wallpaper should fill the entire viewport with no scroll.

**CSS:**
```css
body {
  margin: 0;
  min-height: 100vh;
  background-image: url(...);
  background-size: cover;
  background-position: center;
  background-attachment: fixed;
}
```

---

### 1.4 Motivational Quote

**Behavior:**
- A hardcoded array of 20–30 energetic, positive motivational quotes is bundled in `newtab.js`.
- On each new tab load, pick a quote deterministically based on the current date (`index = dayOfYear % quotes.length`) so the quote stays consistent all day but changes daily.
- Display quote text and attribution (if any) in a frosted-glass card centered near the top of the screen.

**Sample quotes array (include these + add more):**
```js
const QUOTES = [
  { text: "Do something today that your future self will thank you for.", author: "" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Small steps every day lead to big results.", author: "" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  // ... add 20+ total
];
```

**UI placement:** Centered horizontally, roughly 15–20% from top of screen.

---

### 1.5 Greeting + Daily Focus Prompt

**Behavior:**
- Read `userName` from `chrome.storage.local`. If not set, default to `"Friend"`.
- Detect the time of day:
  - 5am–11:59am → "Good morning"
  - 12pm–4:59pm → "Good afternoon"
  - 5pm–8:59pm → "Good evening"
  - 9pm–4:59am → "Good night"
- Display: `"Good morning, [Name] 👋"`
- Below the greeting, show the prompt: `"What is your main focus today?"`
- This prompt is **display-only** in Phase 1 (no input field yet — that comes in Phase 2 with tasks).

**UI placement:** Centered, below the quote card. Large, readable font with soft text shadow for legibility over the wallpaper.

---

### 1.6 Visual Design Specs

| Element | Style |
|---|---|
| Background | Full-screen wallpaper image |
| Overlay | Semi-transparent dark overlay (`rgba(0,0,0,0.25)`) to improve text legibility |
| Quote card | Frosted glass: `backdrop-filter: blur(12px)`, `background: rgba(255,255,255,0.15)`, rounded corners, subtle border |
| Greeting text | White, `font-size: 2.4rem`, `font-weight: 600`, drop shadow |
| Focus prompt | White, `font-size: 1.2rem`, `font-weight: 400`, italic, muted opacity |
| Font | System font stack or Google Font `Inter` |

---

### 1.7 Storage Keys Used in Phase 1

| Key | Type | Description |
|---|---|---|
| `userName` | string | User's display name |
| `wallpaper` | string (base64) | Custom wallpaper data URL |

---

### Phase 1 Acceptance Criteria

- [ ] Extension loads without errors in Chrome
- [ ] New tab is fully overridden by `newtab.html`
- [ ] Wallpaper fills screen (default image on first load)
- [ ] Daily quote displays and changes each day
- [ ] Greeting shows correct time-of-day salutation
- [ ] If no name is set, greeting reads "Good morning, Friend 👋"
- [ ] Page is visually polished — no raw HTML, no layout breaks

---

---

## Phase 2 — Task Manager

### Goal
Add a simple, beautiful task list below the greeting. Users can add tasks, mark them done, and delete them. When a task is marked done, the app celebrates the user.

---

### 2.1 Task Data Model

Each task is an object stored in an ordered array under the key `tasks` in `chrome.storage.local`.

```js
{
  id: "uuid-string",          // crypto.randomUUID()
  text: "Write the report",   // task description
  done: false,                // completion status
  createdAt: 1710000000000    // Date.now() timestamp
}
```

---

### 2.2 UI Layout

- Task panel is a frosted-glass card, vertically centered on the right side of the screen (or centered below the greeting — your choice, but keep it uncluttered).
- Panel width: `min(420px, 90vw)`.
- Max visible tasks: 7. If more, the panel scrolls internally.

---

### 2.3 Add Task

- A single text input field with placeholder: `"Add a task… press Enter"`
- On `Enter` key press (or clicking a `+` button):
  - Validate: non-empty string after trim
  - Create a new task object
  - Append to the `tasks` array
  - Save to `chrome.storage.local`
  - Re-render the task list
  - Clear the input field

---

### 2.4 Mark Task Done — Appreciation Flow

**This is a key emotional moment.**

When the user clicks the checkbox/circle next to a task:
1. Set `task.done = true` and save.
2. The task row animates: text gets a strikethrough, row fades slightly.
3. A celebratory message appears briefly at the top of the task panel (auto-dismisses after 2.5 seconds). Rotate through these messages:
   ```
   "✅ Crushed it!"
   "🔥 That's what I'm talking about!"
   "⚡ One step closer!"
   "🎉 Look at you go!"
   "💪 You're on a roll!"
   "🚀 Nailed it!"
   ```
   Pick one randomly each time.
4. Completed tasks move to the bottom of the list automatically.

---

### 2.5 Delete Task

- A delete button (`✕` icon) appears on hover at the right edge of each task row.
- Clicking it removes the task from the array and saves.
- No confirmation dialog (tasks are simple, low-stakes).

---

### 2.6 Daily Focus Integration

- The first task in the list (if any) is treated as the "main focus."
- Replace the static "What is your main focus today?" prompt from Phase 1 with:
  - If no tasks exist: show the prompt as a subtle call to action — clicking it focuses the task input.
  - If tasks exist: show the first incomplete task's text as the focus: `"Today's focus: Write the report"`

---

### 2.7 Storage Keys Added in Phase 2

| Key | Type | Description |
|---|---|---|
| `tasks` | JSON array | Array of task objects |

---

### Phase 2 Acceptance Criteria

- [ ] Can add a task via Enter key or button
- [ ] Task persists after closing and reopening the new tab
- [ ] Marking done shows strikethrough + celebration message
- [ ] Completed tasks move to bottom of list
- [ ] Delete button removes task on hover + click
- [ ] Focus prompt updates based on task list state
- [ ] Task panel scrolls gracefully with 7+ tasks
- [ ] Empty state is friendly, not blank

---

---

## Phase 3 — Settings Panel

### Goal
Add a settings icon that opens a slide-in settings panel. Users can change their name, upload a custom wallpaper, and manage a website block list (stored for future use).

---

### 3.1 Settings Icon

- A subtle gear icon (`⚙️` or SVG) fixed to the **bottom-right corner** of the screen.
- Low opacity by default (`opacity: 0.4`), full opacity on hover.
- Clicking it opens the settings panel.

---

### 3.2 Settings Panel UI

- Slide in from the right as a full-height panel (`width: 340px`).
- Frosted glass style, matching the rest of the UI.
- Header: "Settings" with an `✕` close button.
- Divided into three sections with clear visual separators.

---

### 3.3 Section A — Change Name

**UI:**
- Label: "Your Name"
- Text input pre-filled with current `userName` value
- Save button: "Save Name"

**Behavior:**
- On save: write new value to `chrome.storage.local` under `userName`
- Immediately update the greeting on the main page (no reload needed)
- Show a brief inline confirmation: `"Name updated ✓"`

---

### 3.4 Section B — Upload Wallpaper

**UI:**
- Label: "Wallpaper"
- A click-to-upload area (styled like a drag-and-drop zone): `"Click to upload a nature photo"`
- Accepted formats: `.jpg`, `.jpeg`, `.png`, `.webp`
- File size limit: 5MB (validate client-side)
- After upload, show a small thumbnail preview of the selected image
- "Use this wallpaper" button confirms the change

**Behavior:**
- Read the file using `FileReader` → convert to base64 data URL
- Store in `chrome.storage.local` under key `wallpaper`
- Immediately apply to the background without reloading
- If the file is > 5MB, show error: `"Image too large. Please use a file under 5MB."`

**Reset option:**
- Small text link below upload zone: `"Reset to default wallpaper"`
- Clicking it removes the `wallpaper` key from storage and reverts to the bundled default

---

### 3.5 Section C — Block List (Store for Future)

> **Note to developer:** In Phase 3, build the UI and storage for the block list. The actual URL blocking functionality (using `chrome.declarativeNetRequest` or `webRequest`) is out of scope for this phase and will be implemented in Phase 4.

**UI:**
- Label: "Blocked Sites"
- Text input with placeholder: `"e.g. twitter.com"`
- "Add" button
- List of currently blocked domains shown as pill/chip tags with `✕` to remove each
- Helper text: `"These sites will be blocked while you work. (Blocking activates in a future update.)"`

**Behavior:**
- Maintain a `blockList` array in `chrome.storage.local`
- Add/remove domains from the array on user action
- Normalize input: strip `https://`, `www.`, trailing slashes before saving
- Validate: basic domain format check (must contain a `.`)

---

### 3.6 Storage Keys Added in Phase 3

| Key | Type | Description |
|---|---|---|
| `userName` | string | (Updated in settings) |
| `wallpaper` | string (base64) | (Updated in settings) |
| `blockList` | JSON array of strings | Domain blocklist |

---

### Phase 3 Acceptance Criteria

- [ ] Settings icon is visible but unobtrusive on the main screen
- [ ] Clicking settings icon opens the panel; clicking `✕` or outside closes it
- [ ] Name change saves and updates greeting immediately
- [ ] Wallpaper upload works for JPG, PNG, WEBP under 5MB
- [ ] Wallpaper preview shown before confirming
- [ ] New wallpaper applies immediately without page reload
- [ ] "Reset to default" removes custom wallpaper
- [ ] Block list UI allows add + remove domains
- [ ] Block list persists in storage
- [ ] All settings persist across sessions (new tab open/close)

---

---

## Phase 4 — Site Blocking (Stretch)

### Goal
Activate the block list from Phase 3 so that visiting a blocked domain redirects the user back to the new tab page or shows a focus reminder page.

---

### 4.1 Implementation Approach

Use Chrome's `declarativeNetRequest` API (Manifest V3 compatible) to dynamically block URLs from the `blockList` stored in Phase 3.

**Additional permissions required in `manifest.json`:**
```json
"permissions": ["storage", "declarativeNetRequest"],
"host_permissions": ["<all_urls>"]
```

---

### 4.2 Behavior

- On extension load and whenever `blockList` changes, rebuild the `declarativeNetRequest` dynamic rules.
- Each blocked domain becomes a redirect rule: navigating to `twitter.com` redirects to `chrome://newtab/` (or a custom interstitial page).
- Rules apply to all subdomains: block `twitter.com` → also blocks `mobile.twitter.com`.

---

### 4.3 Interstitial Page (Optional Enhancement)

Instead of redirecting to the new tab, redirect to a bundled `blocked.html` page that shows:
- The same wallpaper + quote
- Message: `"Stay focused, [Name]. You've got this. 💪"`
- The user's current task list (read-only)
- A small "I need to visit this site" override button that allows a one-time 5-minute bypass

---

### Phase 4 Acceptance Criteria

- [ ] Visiting a blocked domain redirects away
- [ ] Block/unblock updates take effect immediately (no extension reload)
- [ ] Wildcard subdomain blocking works
- [ ] Interstitial shows wallpaper, quote, and encouragement message
- [ ] Bypass button allows a timed exception

---

---

## Global Technical Notes

### Storage Strategy
- Use `chrome.storage.local` exclusively (not `localStorage` — it doesn't persist reliably in extension new tab pages).
- Always wrap storage reads/writes in try/catch.
- On first install (no keys present), set sensible defaults: `userName = ""`, `tasks = []`, `blockList = []`.

### Performance
- Keep `newtab.js` under 50KB unminified. No heavy frameworks.
- Vanilla JS preferred. If a framework is used, use Preact (3KB) not React.
- Wallpaper base64 string can be large — store it but load it lazily using a CSS variable update after DOMContentLoaded.

### Animations
- Use CSS transitions only (no animation libraries).
- Task completion: `transition: opacity 0.3s, text-decoration 0.2s`
- Settings panel: `transform: translateX(100%)` → `translateX(0)` on open, `transition: transform 0.25s ease`
- Celebration message: fade in + fade out with CSS keyframes

### Accessibility
- All interactive elements must be keyboard-accessible (focusable, Enter/Space activates)
- Input fields must have visible focus rings
- Color contrast: white text on semi-transparent dark overlay must meet WCAG AA (4.5:1 ratio minimum)

### Error States
- If `chrome.storage` read fails: show default UI, log error to console
- If wallpaper fails to load: fall back to a CSS gradient background (`linear-gradient(135deg, #1a1a2e, #16213e)`)
- Empty task list: show friendly empty state — `"No tasks yet. What do you want to accomplish today?"`

---

## Out of Scope (v1.0)

- Cloud sync or account login
- Calendar / weather widgets
- Pomodoro timer
- Multiple wallpaper rotation
- Dark/light theme toggle
- Export or backup of tasks

---

## Suggested Build Order Summary

| Phase | What Gets Built | Key Files |
|---|---|---|
| Phase 1 | Scaffold, wallpaper, quote, greeting | `manifest.json`, `newtab.html`, `newtab.css`, `newtab.js` |
| Phase 2 | Task add/done/delete, celebration, focus prompt | `newtab.js` (tasks module) |
| Phase 3 | Settings panel: name, wallpaper upload, block list UI | `settings.js` or inline in `newtab.js` |
| Phase 4 | Site blocking activation | `background.js`, `blocked.html`, updated `manifest.json` |
