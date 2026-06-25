// FocusTab Background Service Worker
// Phase 4: Dynamic Declarative Net Request Rules & Alarm-based Bypass

chrome.runtime.onInstalled.addListener(() => {
  console.log("FocusTab Extension Installed.");
  initializeRules();
});

chrome.runtime.onStartup.addListener(() => {
  console.log("FocusTab Extension Started.");
  initializeRules();
});

// Watch storage shifts to dynamically rebuild rules
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && (changes.blockList || changes.bypassList || changes.focusModeActive)) {
    updateBlockingRules();
  }
});

// Listen to bypass alarms expiring
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name.startsWith('bypass-expire-')) {
    const domain = alarm.name.substring('bypass-expire-'.length);
    expireBypass(domain);
  }
});

// Listen to message passing from blocked.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'bypass' && message.domain) {
    handleBypass(message.domain).then(() => {
      sendResponse({ success: true });
    }).catch(err => {
      console.error("Error setting bypass", err);
      sendResponse({ success: false, error: err.message });
    });
    return true; // Keep message channel open for asynchronous sendResponse
  }
});

async function initializeRules() {
  // Guarantee default storage arrays are set up
  const data = await chrome.storage.local.get(['blockList', 'bypassList', 'focusModeActive', 'focusMessage']);
  if (!data.blockList) {
    await chrome.storage.local.set({ blockList: [] });
  }
  if (!data.bypassList) {
    await chrome.storage.local.set({ bypassList: [] });
  }
  if (data.focusModeActive === undefined) {
    await chrome.storage.local.set({ focusModeActive: false });
  }
  await updateBlockingRules();
}

async function updateBlockingRules() {
  try {
    const data = await chrome.storage.local.get(['blockList', 'bypassList', 'focusModeActive']);
    const blockList = data.blockList || [];
    const bypassList = data.bypassList || [];
    const focusModeActive = data.focusModeActive || false;

    // Fetch existing dynamic rules to clear them
    const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
    const existingRuleIds = existingRules.map(r => r.id);

    // If focus mode is OFF, remove all rules and return
    if (!focusModeActive) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: existingRuleIds,
        addRules: []
      });
      console.log("Focus mode OFF – all DNR rules cleared.");
      return;
    }

    const newRules = [];
    let idCounter = 1;

    blockList.forEach(domain => {

      // Skip blocking if this domain is currently bypassed
      if (bypassList.includes(domain)) {
        console.log(`Skipping blocking rule for bypassed domain: ${domain}`);
        return;
      }

      const interstitialPage = chrome.runtime.getURL("blocked.html") + "?url=" + encodeURIComponent(domain);

      newRules.push({
        "id": idCounter++,
        "priority": 1,
        "action": {
          "type": "redirect",
          "redirect": {
            "url": interstitialPage
          }
        },
        "condition": {
          "urlFilter": `||${domain}^`,
          "resourceTypes": ["main_frame"]
        }
      });
    });

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existingRuleIds,
      addRules: newRules
    });
    console.log("DNR rules updated successfully. Active rules count:", newRules.length);
  } catch (err) {
    console.error("Failed to update dynamic blocking rules:", err);
  }
}

async function handleBypass(domain) {
  console.log(`Activating 5-minute bypass for: ${domain}`);
  
  // Update storage bypassList
  const data = await chrome.storage.local.get('bypassList');
  const bypassList = data.bypassList || [];
  
  if (!bypassList.includes(domain)) {
    bypassList.push(domain);
    await chrome.storage.local.set({ bypassList });
  }

  // Create an alarm for 5 minutes
  chrome.alarms.create(`bypass-expire-${domain}`, { delayInMinutes: 5 });
}

async function expireBypass(domain) {
  console.log(`Bypass alarm expired. Re-blocking: ${domain}`);
  
  const data = await chrome.storage.local.get('bypassList');
  let bypassList = data.bypassList || [];
  
  bypassList = bypassList.filter(d => d !== domain);
  await chrome.storage.local.set({ bypassList });
}
