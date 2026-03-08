// Background service worker - handles messages and API communication

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'JOB_PAGE_DETECTED') {
    // Set badge to indicate a job page is active
    if (sender.tab?.id) {
      chrome.action.setBadgeText({ text: '!', tabId: sender.tab.id });
      chrome.action.setBadgeBackgroundColor({ color: '#3b82f6', tabId: sender.tab.id });
    }
  }

  if (message.type === 'SAVE_JOB') {
    handleSaveJob(message.jobData)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ error: err.message }));
    return true; // async response
  }
});

async function handleSaveJob(jobData) {
  const { authToken } = await chrome.storage.local.get('authToken');
  if (!authToken) {
    return { error: 'Not logged in. Please log in to JobFit first.' };
  }

  // Determine API base from storage or use default
  const { apiBase } = await chrome.storage.local.get('apiBase');
  const baseUrl = apiBase || 'http://localhost:3001/api';

  try {
    const response = await fetch(`${baseUrl}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: jobData.title,
        company: jobData.company,
        job_description: jobData.job_description,
        location: jobData.location || null,
        source_url: jobData.source_url,
        source_platform: jobData.source_platform,
      }),
    });

    if (response.status === 401) {
      await chrome.storage.local.remove('authToken');
      return { error: 'Session expired. Please log in again.' };
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return { error: err.error || 'Failed to save job' };
    }

    const saved = await response.json();
    return { success: true, job: saved };
  } catch (err) {
    return { error: `Network error: ${err.message}` };
  }
}
