/**
 * Cookie Manager - Scanner AJAX
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Scanner AJAX Module
   */
  window.CookieManagerScannerAjax = {
    // Parent scanner reference
    scanner: null,

    // Request configuration
    defaultTimeout: 30000,
    requestQueue: new Map(),

    /**
     * Initialize AJAX module
     */
    init: function (scanner) {
      this.scanner = scanner;
      this.setupDefaults();
    },

    /**
     * Setup default AJAX configuration
     */
    setupDefaults: function () {
      // Setup jQuery AJAX defaults for scanner requests
      $.ajaxSetup({
        timeout: this.defaultTimeout,
        cache: false,
      });
    },

    /**
     * Make AJAX request with common error handling
     */
    makeRequest: function (action, data = {}, options = {}) {
      if (!this.scanner || !this.scanner.getSettings()) {
        return Promise.reject(new Error("Scanner not properly initialized"));
      }

      const settings = this.scanner.getSettings();

      if (!settings.ajaxUrl || !settings.nonce) {
        return Promise.reject(new Error("AJAX settings not available"));
      }

      const requestData = {
        action: action,
        nonce: settings.nonce,
        ...data,
      };

      const ajaxOptions = {
        url: settings.ajaxUrl,
        type: "POST",
        data: requestData,
        timeout: options.timeout || this.defaultTimeout,
        ...options,
      };

      return new Promise((resolve, reject) => {
        $.ajax(ajaxOptions)
          .done((response) => {
            if (response && response.success) {
              resolve(response.data || response);
            } else {
              reject(new Error(response?.data?.message || "Request failed"));
            }
          })
          .fail((xhr, status, error) => {
            const errorMessage = this.parseAjaxError(xhr, status, error);
            reject(new Error(errorMessage));
          });
      });
    },

    /**
     * Parse AJAX error into user-friendly message
     */
    parseAjaxError: function (xhr, status, error) {
      if (status === "timeout") {
        return "Request timed out. Please try again.";
      }

      if (status === "abort") {
        return "Request was cancelled.";
      }

      if (xhr.status === 0) {
        return "Network error. Please check your connection.";
      }

      if (xhr.status >= 500) {
        return "Server error. Please try again later.";
      }

      if (xhr.status === 403) {
        return "Permission denied. Please refresh the page and try again.";
      }

      if (
        xhr.responseJSON &&
        xhr.responseJSON.data &&
        xhr.responseJSON.data.message
      ) {
        return xhr.responseJSON.data.message;
      }

      return error || "An unexpected error occurred.";
    },

    /**
     * Get current scan status
     */
    getScanStatus: function () {
      return this.makeRequest("cm_get_scan_status");
    },

    /**
     * Start a new scan
     */
    startScan: function (scanData) {
      const data = {
        scan_type: scanData.scan_type,
        current_url: scanData.current_url,
      };

      if (scanData.pages) {
        data.pages = scanData.pages;
      }

      return this.makeRequest("cm_scan_cookies", data, {
        timeout: 45000, // Longer timeout for scan start
      });
    },

    /**
     * Get scan progress
     */
    getScanProgress: function (scanId) {
      if (!scanId) {
        return Promise.reject(new Error("Scan ID required"));
      }

      return this.makeRequest(
        "cm_get_scan_progress",
        {
          scan_id: scanId,
        },
        {
          timeout: 10000, // Shorter timeout for progress checks
        }
      );
    },

    /**
     * Stop current scan
     */
    stopScan: function (scanId) {
      if (!scanId) {
        return Promise.reject(new Error("Scan ID required"));
      }

      return this.makeRequest("cm_stop_scan", {
        scan_id: scanId,
      });
    },

    /**
     * Pause current scan
     */
    pauseScan: function (scanId) {
      if (!scanId) {
        return Promise.reject(new Error("Scan ID required"));
      }

      return this.makeRequest("cm_pause_scan", {
        scan_id: scanId,
      });
    },

    /**
     * Resume paused scan
     */
    resumeScan: function (scanId) {
      if (!scanId) {
        return Promise.reject(new Error("Scan ID required"));
      }

      return this.makeRequest("cm_resume_scan", {
        scan_id: scanId,
      });
    },

    /**
     * Get scan results
     */
    getScanResults: function (scanId) {
      return this.makeRequest("cm_get_scan_results", {
        scan_id: scanId,
      });
    },

    /**
     * Approve a single cookie
     */
    approveCookie: function (cookieId) {
      if (!cookieId) {
        return Promise.reject(new Error("Cookie ID required"));
      }

      return this.makeRequest("cm_approve_cookie", {
        cookie_id: cookieId,
      });
    },

    /**
     * Ignore a single cookie
     */
    ignoreCookie: function (cookieId) {
      if (!cookieId) {
        return Promise.reject(new Error("Cookie ID required"));
      }

      return this.makeRequest("cm_ignore_cookie", {
        cookie_id: cookieId,
      });
    },

    /**
     * Approve multiple cookies
     */
    approveCookies: function (cookieIds) {
      if (!cookieIds || !Array.isArray(cookieIds) || cookieIds.length === 0) {
        return Promise.reject(new Error("Cookie IDs array required"));
      }

      return this.makeRequest("cm_approve_cookies", {
        cookie_ids: cookieIds,
      });
    },

    /**
     * Ignore multiple cookies
     */
    ignoreCookies: function (cookieIds) {
      if (!cookieIds || !Array.isArray(cookieIds) || cookieIds.length === 0) {
        return Promise.reject(new Error("Cookie IDs array required"));
      }

      return this.makeRequest("cm_ignore_cookies", {
        cookie_ids: cookieIds,
      });
    },

    /**
     * Clear scan results
     */
    clearScanResults: function (scanId) {
      return this.makeRequest("cm_clear_scan_results", {
        scan_id: scanId,
      });
    },

    /**
     * Update cookie details
     */
    updateCookie: function (cookieId, cookieData) {
      if (!cookieId) {
        return Promise.reject(new Error("Cookie ID required"));
      }

      return this.makeRequest("cm_update_cookie", {
        cookie_id: cookieId,
        cookie_data: cookieData,
      });
    },

    /**
     * Get cookie details
     */
    getCookieDetails: function (cookieId) {
      if (!cookieId) {
        return Promise.reject(new Error("Cookie ID required"));
      }

      return this.makeRequest("cm_get_cookie_details", {
        cookie_id: cookieId,
      });
    },

    /**
     * Validate scan configuration
     */
    validateScanConfig: function (scanData) {
      return this.makeRequest("cm_validate_scan_config", scanData);
    },

    /**
     * Cancel request by action type
     */
    cancelRequest: function (action) {
      // Note: This is a simplified approach.
      // For full implementation, you'd need to track XMLHttpRequest objects
      console.log(`Cancelling request: ${action}`);
    },

    /**
     * Batch request handler for multiple operations
     */
    batchRequest: function (requests) {
      if (!Array.isArray(requests) || requests.length === 0) {
        return Promise.reject(new Error("Requests array required"));
      }

      const promises = requests.map((request) => {
        return this.makeRequest(request.action, request.data, request.options);
      });

      return Promise.allSettled(promises);
    },

    /**
     * Upload file for scanning
     */
    uploadScanFile: function (fileData) {
      if (!this.scanner || !this.scanner.getSettings()) {
        return Promise.reject(new Error("Scanner not properly initialized"));
      }

      const settings = this.scanner.getSettings();
      const formData = new FormData();

      formData.append("action", "cm_upload_scan_file");
      formData.append("nonce", settings.nonce);
      formData.append("scan_file", fileData);

      return new Promise((resolve, reject) => {
        $.ajax({
          url: settings.ajaxUrl,
          type: "POST",
          data: formData,
          processData: false,
          contentType: false,
          timeout: 60000, // Longer timeout for file uploads
        })
          .done((response) => {
            if (response && response.success) {
              resolve(response.data || response);
            } else {
              reject(new Error(response?.data?.message || "Upload failed"));
            }
          })
          .fail((xhr, status, error) => {
            const errorMessage = this.parseAjaxError(xhr, status, error);
            reject(new Error(errorMessage));
          });
      });
    },

    /**
     * Download scan results
     */
    downloadResults: function (scanId, format = "json") {
      if (!scanId) {
        return Promise.reject(new Error("Scan ID required"));
      }

      if (!this.scanner || !this.scanner.getSettings()) {
        return Promise.reject(new Error("Scanner not properly initialized"));
      }

      const settings = this.scanner.getSettings();
      const data = {
        action: "cm_download_scan_results",
        nonce: settings.nonce,
        scan_id: scanId,
        format: format,
      };

      // Create a form and submit for download
      const form = $('<form method="post" action="' + settings.ajaxUrl + '">');
      Object.keys(data).forEach((key) => {
        form.append(`<input type="hidden" name="${key}" value="${data[key]}">`);
      });

      $("body").append(form);
      form.submit();
      form.remove();

      return Promise.resolve({ message: "Download initiated" });
    },

    /**
     * Test server connectivity
     */
    testConnection: function () {
      return this.makeRequest(
        "cm_test_connection",
        {},
        {
          timeout: 5000,
        }
      );
    },

    /**
     * Get server status and capabilities
     */
    getServerStatus: function () {
      return this.makeRequest("cm_get_server_status");
    },

    /**
     * Check if request is currently in progress
     */
    isRequestInProgress: function (action) {
      return this.requestQueue.has(action);
    },

    /**
     * Get request statistics
     */
    getRequestStats: function () {
      return {
        activeRequests: this.requestQueue.size,
        queuedActions: Array.from(this.requestQueue.keys()),
      };
    },

    /**
     * Set custom timeout for specific request types
     */
    setTimeout: function (action, timeout) {
      // This could be extended to store custom timeouts per action
      this.defaultTimeout = timeout;
    },

    /**
     * Reset AJAX configuration to defaults
     */
    resetDefaults: function () {
      this.defaultTimeout = 30000;
      this.requestQueue.clear();
      this.setupDefaults();
    },

    /**
     * Handle network connectivity issues
     */
    handleConnectivityIssue: function () {
      console.warn("Network connectivity issue detected");

      if (this.scanner && this.scanner.showNotice) {
        this.scanner.showNotice(
          "warning",
          "Network connectivity issue. Retrying..."
        );
      }
    },

    /**
     * Retry failed request with exponential backoff
     */
    retryRequest: function (action, data, options, maxRetries = 3) {
      let retryCount = 0;

      const makeRetryAttempt = () => {
        return this.makeRequest(action, data, options).catch((error) => {
          retryCount++;

          if (retryCount < maxRetries) {
            const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff

            return new Promise((resolve, reject) => {
              setTimeout(() => {
                makeRetryAttempt().then(resolve).catch(reject);
              }, delay);
            });
          } else {
            throw error;
          }
        });
      };

      return makeRetryAttempt();
    },
  };
})(jQuery);
