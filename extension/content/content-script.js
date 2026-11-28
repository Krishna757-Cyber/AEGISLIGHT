chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'AEGIS_CAPTURE_SELECTION') {
    const selection = window.getSelection()?.toString()?.trim() || '';
    const fallbackText =
      selection ||
      document.body?.innerText?.trim()?.slice(0, 6000) ||
      '';

    sendResponse({
      ok: true,
      hasSelection: Boolean(selection),
      text: fallbackText,
      title: document.title || 'Webpage Capture',
      url: window.location.href,
    });
    return true;
  }
  return false;
});
