// LinkedIn Job Listing Content Script
// Extracts job data from LinkedIn job pages

(function () {
  'use strict';

  function extractJobData() {
    const title =
      document.querySelector('h1.t-24')?.textContent?.trim() ||
      document.querySelector('.job-details-jobs-unified-top-card__job-title')?.textContent?.trim() ||
      document.querySelector('h1')?.textContent?.trim() ||
      '';

    const company =
      document.querySelector('.job-details-jobs-unified-top-card__company-name')?.textContent?.trim() ||
      document.querySelector('a.topcard__org-name-link')?.textContent?.trim() ||
      '';

    const description =
      document.querySelector('.jobs-description__content')?.innerText?.trim() ||
      document.querySelector('#job-details')?.innerText?.trim() ||
      document.querySelector('.show-more-less-html__markup')?.innerText?.trim() ||
      '';

    const location =
      document.querySelector('.job-details-jobs-unified-top-card__bullet')?.textContent?.trim() ||
      document.querySelector('.topcard__flavor--bullet')?.textContent?.trim() ||
      '';

    // Try to extract salary
    const salaryEl = document.querySelector('[class*="salary"]');
    const salary = salaryEl?.textContent?.trim() || '';

    return {
      title,
      company,
      job_description: description,
      location,
      salary_text: salary,
      source_url: window.location.href,
      source_platform: 'linkedin',
      extracted_at: new Date().toISOString(),
    };
  }

  function isJobPage() {
    return window.location.pathname.includes('/jobs/');
  }

  // Listen for messages from popup/background
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'EXTRACT_JOB') {
      if (!isJobPage()) {
        sendResponse({ error: 'Not a LinkedIn job page' });
        return;
      }

      const jobData = extractJobData();

      if (!jobData.title || !jobData.job_description) {
        sendResponse({ error: 'Could not extract job data. Make sure you are viewing a job listing.' });
        return;
      }

      sendResponse({ success: true, jobData });
    }
    return true;
  });

  // Notify background script that we're on a job page
  if (isJobPage()) {
    chrome.runtime.sendMessage({ type: 'JOB_PAGE_DETECTED', url: window.location.href });
  }
})();
