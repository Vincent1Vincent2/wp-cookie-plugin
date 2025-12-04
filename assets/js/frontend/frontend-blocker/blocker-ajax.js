/**
 * Cookie Manager - Frontend Blocker AJAX Module
 * File: assets/js/frontend-blocker/blocker-ajax.js
 * Version: 2.1
 */

(function () {
  "use strict";

  /**
   * Blocker AJAX Module
   */
  window.CookieManagerBlockerAjax = {
    // Reference to main blocker object
    blocker: null,

    // Request configuration
    defaultTimeout: 15000,
    maxRetries: 3,
    requestQueue: new Map(),

    /**
     * Initialize AJAX module
     */
    init: function (blockerInstance) {
      this.blocker = blockerInstance;
      this.setupDefaults();
      console.log("cm Blocker Ajax: Initialized");
    },

    /**
     * Setup default AJAX configuration
     */
    setupDefaults: function () {
      // Set up basic AJAX defaults if jQuery is available
      if (typeof $ !== "undefined" && $.ajaxSetup) {
        $.ajaxSetup({
          timeout: this.defaultTimeout,
          cache: false,
        });
      }
    },

    /**
     * Make AJAX request with error handling
     */
    makeRequest: function (endpoint, data = {}, options = {}) {
      const requestData = {
        action: endpoint,
        timestamp: Date.now(),
        ...data,
      };

      const defaultOptions = {
        method: "POST",
        timeout: this.defaultTimeout,
        headers: {
          "Content-Type": "application/json",
        },
        ...options,
      };

      return new Promise((resolve, reject) => {
        // Use fetch API if available
        if (typeof fetch !== "undefined") {
          this.fetchRequest(endpoint, requestData, defaultOptions)
            .then(resolve)
            .catch(reject);
        } else if (typeof $ !== "undefined" && $.ajax) {
          // Fallback to jQuery if available
          this.jqueryRequest(endpoint, requestData, defaultOptions)
            .then(resolve)
            .catch(reject);
        } else {
          // Fallback to XMLHttpRequest
          this.xmlHttpRequest(endpoint, requestData, defaultOptions)
            .then(resolve)
            .catch(reject);
        }
      });
    },

    /**
     * Fetch API implementation
     */
    fetchRequest: function (endpoint, data, options) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), options.timeout);

      return fetch(options.url || "/wp-admin/admin-ajax.php", {
        method: options.method,
        headers: options.headers,
        body: JSON.stringify(data),
        signal: controller.signal,
      })
        .then((response) => {
          clearTimeout(timeoutId);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then((response) => {
          if (response && response.success) {
            return response.data || response;
          } else {
            throw new Error(response?.data?.message || "Request failed");
          }
        });
    },

    /**
     * jQuery AJAX implementation
     */
    jqueryRequest: function (endpoint, data, options) {
      return new Promise((resolve, reject) => {
        $.ajax({
          url: options.url || "/wp-admin/admin-ajax.php",
          type: options.method,
          data: data,
          timeout: options.timeout,
          dataType: "json",
        })
          .done((response) => {
            if (response && response.success) {
              resolve(response.data || response);
            } else {
              reject(new Error(response?.data?.message || "Request failed"));
            }
          })
          .fail((xhr, status, error) => {
            reject(new Error(this.parseAjaxError(xhr, status, error)));
          });
      });
    },

    /**
     * XMLHttpRequest implementation
     */
    xmlHttpRequest: function (endpoint, data, options) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const timeoutId = setTimeout(() => {
          xhr.abort();
          reject(new Error("Request timeout"));
        }, options.timeout);

        xhr.onload = () => {
          clearTimeout(timeoutId);
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              if (response && response.success) {
                resolve(response.data || response);
              } else {
                reject(new Error(response?.data?.message || "Request failed"));
              }
            } catch (e) {
              reject(new Error("Invalid JSON response"));
            }
          } else {
            reject(new Error(`HTTP error! status: ${xhr.status}`));
          }
        };

        xhr.onerror = () => {
          clearTimeout(timeoutId);
          reject(new Error("Network error"));
        };

        xhr.open(options.method, options.url || "/wp-admin/admin-ajax.php");
        xhr.setRequestHeader("Content-Type", "application/json");
        xhr.send(JSON.stringify(data));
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

      if (xhr && xhr.status === 0) {
        return "Network error. Please check your connection.";
      }

      if (xhr && xhr.status >= 500) {
        return "Server error. Please try again later.";
      }

      if (xhr && xhr.status === 403) {
        return "Permission denied.";
      }

      return error || "An unexpected error occurred.";
    },

    /**
     * Log blocked item to server (future implementation)
     */
    logBlockedItem: function (item, itemType) {
      // This could be used to log blocked items to the server for analytics
      const logData = {
        item_type: itemType,
        domain: item.domain || "",
        url: item.src || item.url || "",
        user_agent: navigator.userAgent,
        page_url: window.location.href,
        timestamp: item.timestamp || Date.now(),
      };

      return this.makeRequest("cm_log_blocked_item", logData).catch((error) => {
        // Silently fail for logging to avoid disrupting user experience
        console.warn("Failed to log blocked item:", error);
      });
    },

    /**
     * Report blocking statistics to server
     */
    reportBlockingStats: function (stats) {
      const reportData = {
        stats: stats,
        page_url: window.location.href,
        user_agent: navigator.userAgent,
        timestamp: Date.now(),
      };

      return this.makeRequest("cm_report_blocking_stats", reportData);
    },

    /**
     * Send consent update to server
     */
    updateConsentOnServer: function (consentData) {
      const updateData = {
        consent_data: consentData,
        page_url: window.location.href,
        user_agent: navigator.userAgent,
        ip_address: "", // Server will handle IP detection
        timestamp: Date.now(),
      };

      return this.makeRequest("cm_update_consent", updateData);
    },

    /**
     * Get server-side blocking configuration
     */
    getBlockingConfig: function () {
      return this.makeRequest("cm_get_blocking_config");
    },

    /**
     * Report restoration results
     */
    reportRestorationResults: function (results) {
      const reportData = {
        restored: results.restored || 0,
        successes: results.successes || 0,
        failures: results.failures || 0,
        page_url: window.location.href,
        timestamp: Date.now(),
      };

      return this.makeRequest(
        "cm_report_restoration_results",
        reportData
      ).catch((error) => {
        console.warn("Failed to report restoration results:", error);
      });
    },

    /**
     * Send error report to server
     */
    reportError: function (error, context = {}) {
      const errorData = {
        error_message: error.message || error.toString(),
        error_stack: error.stack || "",
        context: context,
        page_url: window.location.href,
        user_agent: navigator.userAgent,
        timestamp: Date.now(),
      };

      return this.makeRequest("cm_report_error", errorData).catch(() => {
        // Silently fail for error reporting to avoid infinite loops
        console.warn("Failed to report error to server");
      });
    },

    /**
     * Batch request handler
     */
    batchRequest: function (requests) {
      if (!Array.isArray(requests) || requests.length === 0) {
        return Promise.reject(new Error("Requests array required"));
      }

      const promises = requests.map((request) => {
        return this.makeRequest(
          request.endpoint,
          request.data,
          request.options
        );
      });

      return Promise.allSettled(promises);
    },

    /**
     * Retry failed request
     */
    retryRequest: function (
      endpoint,
      data,
      options,
      maxRetries = this.maxRetries
    ) {
      let retryCount = 0;

      const makeRetryAttempt = () => {
        return this.makeRequest(endpoint, data, options).catch((error) => {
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

    /**
     * Queue request for later execution
     */
    queueRequest: function (endpoint, data, options) {
      const requestId = this.generateRequestId();
      this.requestQueue.set(requestId, {
        endpoint,
        data,
        options,
        timestamp: Date.now(),
      });
      return requestId;
    },

    /**
     * Execute queued requests
     */
    executeQueuedRequests: function () {
      const requests = Array.from(this.requestQueue.values());
      this.requestQueue.clear();

      return this.batchRequest(requests);
    },

    /**
     * Generate unique request ID
     */
    generateRequestId: function () {
      return (
        "req_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9)
      );
    },

    /**
     * Check server connectivity
     */
    checkConnectivity: function () {
      return this.makeRequest(
        "cm_ping",
        {},
        {
          timeout: 5000,
        }
      );
    },

    /**
     * Get request statistics
     */
    getRequestStats: function () {
      return {
        queuedRequests: this.requestQueue.size,
        defaultTimeout: this.defaultTimeout,
        maxRetries: this.maxRetries,
      };
    },

    /**
     * Clear request queue
     */
    clearQueue: function () {
      this.requestQueue.clear();
    },

    /**
     * Set custom endpoint URL
     */
    setEndpointUrl: function (url) {
      this.endpointUrl = url;
    },

    /**
     * Get custom endpoint URL
     */
    getEndpointUrl: function () {
      return this.endpointUrl || "/wp-admin/admin-ajax.php";
    },

    /**
     * Enable/disable request logging
     */
    setLogging: function (enabled) {
      this.loggingEnabled = Boolean(enabled);
    },

    /**
     * Log request if logging is enabled
     */
    logRequest: function (endpoint, data, response) {
      if (this.loggingEnabled) {
        console.group(`📡 AJAX Request: ${endpoint}`);
        console.log("Data:", data);
        console.log("Response:", response);
        console.groupEnd();
      }
    },
  };
})();
