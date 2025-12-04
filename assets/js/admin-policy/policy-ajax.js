/**
 * Cookie Manager - Policy AJAX Module
 * File: assets/js/admin-policy/policy-ajax.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Policy AJAX Module
   */
  window.CookieManagerPolicyAjax = {
    // Parent policy reference
    policy: null,

    // Request configuration
    defaultTimeout: 30000,
    requestQueue: new Map(),

    /**
     * Initialize AJAX module
     */
    init: function (policyInstance) {
      this.policy = policyInstance;
      this.setupDefaults();
      console.log("cm Policy Ajax: Initialized");
    },

    /**
     * Setup default AJAX configuration
     */
    setupDefaults: function () {
      $.ajaxSetup({
        timeout: this.defaultTimeout,
        cache: false,
      });
    },

    /**
     * Make AJAX request with common error handling
     */
    makeRequest: function (action, data = {}, options = {}) {
      if (!this.policy || !this.policy.getSettings()) {
        return Promise.reject(new Error("Policy not properly initialized"));
      }

      const settings = this.policy.getSettings();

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
     * Load Template
     */
    loadTemplate: function (template) {
      return this.makeRequest("cm_get_template", {
        template: template,
      });
    },

    /**
     * Save Policy
     */
    savePolicy: function (formData) {
      if (!this.policy || !this.policy.getSettings()) {
        return Promise.reject(new Error("Policy not properly initialized"));
      }

      const settings = this.policy.getSettings();

      // Add required data to formData
      formData.append("action", "cm_save_policy");
      formData.append("nonce", settings.nonce);
      formData.append("policy_page_id", $("#policy_page_id").html() || "");

      return new Promise((resolve, reject) => {
        $.ajax({
          url: settings.ajaxUrl,
          type: "POST",
          data: formData,
          processData: false,
          contentType: false,
          timeout: this.defaultTimeout,
        })
          .done((response) => {
            if (response && response.success) {
              resolve(response.data || response);
            } else {
              reject(
                new Error(response?.data?.message || "Failed to save policy")
              );
            }
          })
          .fail((xhr, status, error) => {
            const errorMessage = this.parseAjaxError(xhr, status, error);
            reject(new Error(errorMessage));
          });
      });
    },

    /**
     * Create Policy Page
     */
    createPolicyPage: function (content, template) {
      return this.makeRequest("cm_create_policy_page", {
        content: content,
        template: template,
      });
    },

    /**
     * Connect Policy Page
     */
    connectPolicyPage: function (pageId, updateContent) {
      return this.makeRequest("cm_connect_policy_page", {
        page_id: pageId,
        update_content: updateContent ? 1 : 0,
      });
    },

    /**
     * Disconnect Policy Page
     */
    disconnectPolicyPage: function (pageId) {
      return this.makeRequest("cm_disconnect_policy_page", {
        page_id: pageId,
      });
    },

    /**
     * Get Available Pages
     */
    getAvailablePages: function () {
      return this.makeRequest("cm_get_available_pages");
    },

    /**
     * Load Cookie List Preview
     */
    loadCookieListPreview: function (groupByCategory = false) {
      return this.makeRequest("cm_preview_cookie_list", {
        group_by_category: groupByCategory ? 1 : 0,
      });
    },

    /**
     * Get Policy Status
     */
    getPolicyStatus: function () {
      return this.makeRequest("cm_get_policy_status");
    },

    /**
     * Update Policy Settings
     */
    updatePolicySettings: function (settings) {
      return this.makeRequest("cm_update_policy_settings", {
        settings: JSON.stringify(settings),
      });
    },

    /**
     * Validate Policy Content
     */
    validatePolicyContent: function (content) {
      return this.makeRequest("cm_validate_policy_content", {
        content: content,
      });
    },

    /**
     * Get Available Templates
     */
    getAvailableTemplates: function () {
      return this.makeRequest("cm_get_available_templates");
    },

    /**
     * Preview Policy Content
     */
    previewPolicyContent: function (content, settings) {
      return this.makeRequest("cm_preview_policy_content", {
        content: content,
        settings: JSON.stringify(settings),
      });
    },

    /**
     * Export Policy Data
     */
    exportPolicyData: function (content, settings) {
      return this.makeRequest("cm_export_policy", {
        content: content,
        settings: JSON.stringify(settings),
      });
    },

    /**
     * Import Policy Data
     */
    importPolicyData: function (policyData) {
      return this.makeRequest("cm_import_policy", {
        policy_data: JSON.stringify(policyData),
      });
    },

    /**
     * Delete Policy Page
     */
    deletePolicyPage: function (pageId) {
      return this.makeRequest("cm_delete_policy_page", {
        page_id: pageId,
      });
    },

    /**
     * Get Policy Analytics
     */
    getPolicyAnalytics: function (dateRange = 30) {
      return this.makeRequest("cm_get_policy_analytics", {
        date_range: dateRange,
      });
    },

    /**
     * Update Policy Meta
     */
    updatePolicyMeta: function (metaData) {
      return this.makeRequest("cm_update_policy_meta", {
        meta_data: JSON.stringify(metaData),
      });
    },

    /**
     * Validate Template
     */
    validateTemplate: function (templateContent) {
      return this.makeRequest("cm_validate_template", {
        template_content: templateContent,
      });
    },

    /**
     * Upload Policy File
     */
    uploadPolicyFile: function (fileData) {
      if (!this.policy || !this.policy.getSettings()) {
        return Promise.reject(new Error("Policy not properly initialized"));
      }

      const settings = this.policy.getSettings();
      const formData = new FormData();

      formData.append("action", "cm_upload_policy_file");
      formData.append("nonce", settings.nonce);
      formData.append("policy_file", fileData);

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
     * Download Policy Backup
     */
    downloadPolicyBackup: function (format = "json") {
      if (!this.policy || !this.policy.getSettings()) {
        return Promise.reject(new Error("Policy not properly initialized"));
      }

      const settings = this.policy.getSettings();
      const data = {
        action: "cm_download_policy_backup",
        nonce: settings.nonce,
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
     * Test Server Connection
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
     * Get Server Status
     */
    getServerStatus: function () {
      return this.makeRequest("cm_get_server_status");
    },

    /**
     * Batch Request Handler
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
     * Retry Failed Request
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

    /**
     * Cancel Request
     */
    cancelRequest: function (action) {
      console.log(`Cancelling request: ${action}`);
      // Implementation would track and cancel XMLHttpRequest objects
    },

    /**
     * Check if Request is in Progress
     */
    isRequestInProgress: function (action) {
      return this.requestQueue.has(action);
    },

    /**
     * Get Request Statistics
     */
    getRequestStats: function () {
      return {
        activeRequests: this.requestQueue.size,
        queuedActions: Array.from(this.requestQueue.keys()),
      };
    },

    /**
     * Reset AJAX Configuration
     */
    resetDefaults: function () {
      this.defaultTimeout = 30000;
      this.requestQueue.clear();
      this.setupDefaults();
    },
  };
})(jQuery);
