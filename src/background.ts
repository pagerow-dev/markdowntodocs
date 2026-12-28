const UNINSTALL_URL = 'https://forms.gle/gJb8syKJEdGC7fV6A';

function configureUninstallUrl(): void {
  if (typeof chrome !== 'undefined' && chrome.runtime?.setUninstallURL) {
    chrome.runtime.setUninstallURL(UNINSTALL_URL, () => {
      void chrome.runtime.lastError;
    });
  }
}

async function openOrFocusStudio(query = ''): Promise<void> {
  const studioUrl = chrome.runtime.getURL(`studio.html${query}`);
  const tabs = await chrome.tabs.query({ url: chrome.runtime.getURL('studio.html*') });
  if (!query && tabs.length > 0 && tabs[0].id !== undefined) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    if (tabs[0].windowId !== undefined) {
      await chrome.windows?.update?.(tabs[0].windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url: studioUrl });
}

chrome.runtime.onInstalled.addListener((details) => {
  configureUninstallUrl();
  if (details.reason === 'install') {
    void chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
});

chrome.runtime.onStartup.addListener(() => {
  configureUninstallUrl();
});

chrome.action.onClicked.addListener(() => {
  void openOrFocusStudio();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === 'OPEN_IN_STUDIO') {
    const handoffId =
      typeof message.handoffId === 'string' && message.handoffId.trim()
        ? message.handoffId.trim()
        : '';
    const query = handoffId
      ? `?source=viewer&handoff=${encodeURIComponent(handoffId)}`
      : '?source=viewer';
    void openOrFocusStudio(query).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
