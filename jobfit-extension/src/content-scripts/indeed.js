// Indeed Job Listing Content Script

(function () {
  'use strict';

  function extractJobData() {
    const title =
      document.querySelector('h1.jobsearch-JobInfoHeader-title')?.textContent?.trim() ||
      document.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]')?.textContent?.trim() ||
      document.querySelector('h1')?.textContent?.trim() ||
      '';

    const company =
      document.querySelector('[data-testid="inlineHeader-companyName"]')?.textContent?.trim() ||
      document.querySelector('.jobsearch-InlineCompanyRating-companyHeader')?.textContent?.trim() ||
      '';

    const description =
      document.querySelector('#jobDescriptionText')?.innerText?.trim() ||
      document.querySelector('.jobsearch-jobDescriptionText')?.innerText?.trim() ||
      '';

    const location =
      document.querySelector('[data-testid="job-location"]')?.textContent?.trim() ||
      document.querySelector('[data-testid="inlineHeader-companyLocation"]')?.textContent?.trim() ||
      '';

    const salary =
      document.querySelector('#salaryInfoAndJobType')?.textContent?.trim() || '';

    return {
      title,
      company,
      job_description: description,
      location,
      salary_text: salary,
      source_url: window.location.href,
      source_platform: 'indeed',
      extracted_at: new Date().toISOString(),
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'EXTRACT_JOB') {
      const jobData = extractJobData();
      if (!jobData.title || !jobData.job_description) {
        sendResponse({ error: 'Could not extract job data from Indeed.' });
        return;
      }
      sendResponse({ success: true, jobData });
    }
    return true;
  });

  chrome.runtime.sendMessage({ type: 'JOB_PAGE_DETECTED', url: window.location.href });
})();
