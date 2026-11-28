const MENU_ID = 'aegislight-inspect-selection';

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }

  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Inspect with AEGISLIGHT Privacy Airlock',
    contexts: ['selection', 'page'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) return;

  const text = info.selectionText || '';
  await chrome.storage.local.set({
    aegisPendingCapture: {
      text,
      title: tab.title || 'Captured Webpage',
      url: tab.url || '',
      capturedAt: new Date().toISOString(),
    },
  });

  if (chrome.sidePanel && chrome.sidePanel.open) {
    chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
  }
});
