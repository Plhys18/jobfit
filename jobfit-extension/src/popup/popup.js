const contentEl = document.getElementById('content');
const statusEl = document.getElementById('status');

async function init() {
  // Check auth
  const { authToken } = await chrome.storage.local.get('authToken');
  if (!authToken) {
    showLoginPrompt();
    return;
  }

  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    showStatus('No active tab found', 'error');
    return;
  }

  // Check if we're on a supported job site
  const url = tab.url || '';
  const isJobSite =
    url.includes('linkedin.com/jobs') ||
    url.includes('indeed.com') ||
    url.includes('glassdoor.com');

  if (!isJobSite) {
    showStatus('Navigate to a job listing on LinkedIn, Indeed, or Glassdoor', 'info');
    return;
  }

  // Extract job data from page
  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_JOB' });

    if (response.error) {
      showStatus(response.error, 'error');
      return;
    }

    if (response.success && response.jobData) {
      showJobPreview(response.jobData);
    }
  } catch {
    showStatus('Could not read job data. Try refreshing the page.', 'error');
  }
}

function showStatus(message, type = 'info') {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
  statusEl.style.display = 'block';
}

function showLoginPrompt() {
  contentEl.innerHTML = `
    <div class="login-prompt">
      <p>Log in to your JobFit account to save jobs</p>
      <button class="btn btn-primary" id="loginBtn">Log in to JobFit</button>
      <div style="margin-top:12px;">
        <label style="font-size:11px;color:#94a3b8;">Paste auth token:</label>
        <input type="text" id="tokenInput" placeholder="Paste token here..."
          style="width:100%;margin-top:4px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;" />
        <button class="btn btn-secondary" id="saveTokenBtn" style="margin-top:8px;">Save Token</button>
      </div>
    </div>
  `;

  document.getElementById('loginBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'http://localhost:5173/login' });
  });

  document.getElementById('saveTokenBtn').addEventListener('click', async () => {
    const token = document.getElementById('tokenInput').value.trim();
    if (token) {
      await chrome.storage.local.set({ authToken: token });
      init();
    }
  });
}

function showJobPreview(jobData) {
  statusEl.style.display = 'none';

  const descPreview = jobData.job_description?.substring(0, 150) + '...';

  contentEl.innerHTML = `
    <div class="job-preview">
      <h3>${escapeHtml(jobData.title)}</h3>
      <p>${escapeHtml(jobData.company)}${jobData.location ? ' — ' + escapeHtml(jobData.location) : ''}</p>
      <div class="desc">${escapeHtml(descPreview)}</div>
    </div>
    <button class="btn btn-primary" id="saveBtn">Save to JobFit</button>
    <button class="btn btn-secondary" id="saveAndTailorBtn">Save & Open AI Tailor</button>
  `;

  document.getElementById('saveBtn').addEventListener('click', () => saveJob(jobData, false));
  document.getElementById('saveAndTailorBtn').addEventListener('click', () => saveJob(jobData, true));
}

async function saveJob(jobData, openTailor) {
  const saveBtn = document.getElementById('saveBtn');
  const tailorBtn = document.getElementById('saveAndTailorBtn');
  if (saveBtn) saveBtn.disabled = true;
  if (tailorBtn) tailorBtn.disabled = true;

  showStatus('Saving...', 'info');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'SAVE_JOB',
      jobData,
    });

    if (response.error) {
      showStatus(response.error, 'error');
      return;
    }

    showStatus('Saved to JobFit!', 'success');

    if (openTailor) {
      chrome.tabs.create({ url: 'http://localhost:5173/tailor' });
    }
  } catch (err) {
    showStatus(`Error: ${err.message}`, 'error');
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Init on load
init();
