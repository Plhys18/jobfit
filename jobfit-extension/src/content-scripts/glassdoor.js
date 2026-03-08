// Glassdoor Job Listing Content Script

(function () {
  'use strict';

  function extractJobData() {
    const title =
      document.querySelector('[data-test="job-title"]')?.textContent?.trim() ||
      document.querySelector('.css-1vg6q84')?.textContent?.trim() ||
      document.querySelector('h1')?.textContent?.trim() ||
      '';

    const company =
      document.querySelector('[data-test="employer-name"]')?.textContent?.trim() ||
      document.querySelector('.css-87uc0g')?.textContent?.trim() ||
      '';

    const description =
      document.querySelector('.jobDescriptionContent')?.innerText?.trim() ||
      document.querySelector('[class*="JobDescription"]')?.innerText?.trim() ||
      '';

    const location =
      document.querySelector('[data-test="location"]')?.textContent?.trim() || '';

    return {
      title,
      company,
      job_description: description,
      location,
      salary_text: '',
      source_url: window.location.href,
      source_platform: 'glassdoor',
      extracted_at: new Date().toISOString(),
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'EXTRACT_JOB') {
      const jobData = extractJobData();
      if (!jobData.title || !jobData.job_description) {
        sendResponse({ error: 'Could not extract job data from Glassdoor.' });
        return;
      }
      sendResponse({ success: true, jobData });
    }
    return true;
  });

  chrome.runtime.sendMessage({ type: 'JOB_PAGE_DETECTED', url: window.location.href });
})();
