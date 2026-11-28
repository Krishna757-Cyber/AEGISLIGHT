import { analyzeSelectionLocally, redactTextLocally } from '../shared/aegis-core.js';

const inputEl = document.getElementById('inputText');
const sourceMetaEl = document.getElementById('sourceMeta');
const riskPillEl = document.getElementById('riskPill');
const riskScoreEl = document.getElementById('riskScore');
const signalListEl = document.getElementById('signalList');
const piiCountEl = document.getElementById('piiCount');
const redactedPreviewEl = document.getElementById('redactedPreview');
const captureBtn = document.getElementById('captureBtn');
const openWebBtn = document.getElementById('openWebBtn');
const webAppUrlEl = document.getElementById('webAppUrl');

let currentTitle = 'Browser Selection';
let currentUrl = 'Chrome Side Panel';

function runLocalInspection() {
  const text = inputEl.value || '';
  const analysis = analyzeSelectionLocally(text);
  const redaction = redactTextLocally(text);

  riskScoreEl.textContent = `${analysis.score} / 100`;
  riskPillEl.textContent = analysis.riskLevelLabel;

  signalListEl.innerHTML = '';
  if (analysis.signals.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No overt pressure signals matched locally.';
    signalListEl.appendChild(li);
  } else {
    for (const sig of analysis.signals) {
      const li = document.createElement('li');
      li.textContent = `${sig.category}: ${sig.label}`;
      signalListEl.appendChild(li);
    }
  }

  piiCountEl.textContent = `${redaction.tokens.length} PII stripped`;
  redactedPreviewEl.textContent = redaction.redactedText || 'Redacted preview will appear here.';
}

inputEl.addEventListener('input', runLocalInspection);

captureBtn.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    const response = await chrome.tabs.sendMessage(tab.id, { type: 'AEGIS_CAPTURE_SELECTION' });
    if (response?.ok) {
      inputEl.value = response.text || '';
      currentTitle = response.title || 'Captured Webpage';
      currentUrl = response.url || 'Active Tab';
      sourceMetaEl.textContent = `${
        response.hasSelection ? 'Selection' : 'Page Excerpt'
      } · ${currentTitle}`;
      runLocalInspection();
    }
  } catch {
    sourceMetaEl.textContent = 'Unable to read tab directly (chrome:// pages are restricted). Paste text manually.';
  }
});

openWebBtn.addEventListener('click', () => {
  const redaction = redactTextLocally(inputEl.value || '');
  const baseUrl = (webAppUrlEl.value || 'http://localhost:5173').replace(/\/$/, '');
  const params = new URLSearchParams({
    aegisTitle: currentTitle,
    aegisSource: currentUrl,
    aegisText: redaction.redactedText,
  });
  chrome.tabs.create({ url: `${baseUrl}/airlock?${params.toString()}` });
});

// Load any pending context-menu capture
if (chrome?.storage?.local) {
  chrome.storage.local.get(['aegisPendingCapture'], (res) => {
    const cap = res?.aegisPendingCapture;
    if (cap?.text) {
      inputEl.value = cap.text;
      currentTitle = cap.title || 'Context Capture';
      currentUrl = cap.url || 'Webpage';
      sourceMetaEl.textContent = `Captured from ${currentTitle}`;
      runLocalInspection();
      chrome.storage.local.remove('aegisPendingCapture');
    }
  });
}

runLocalInspection();
