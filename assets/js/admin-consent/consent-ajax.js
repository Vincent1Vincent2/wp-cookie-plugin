/**
 * Cookie Manager - Consent AJAX Module
 * File: assets/js/admin-consent/consent-ajax.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Consent AJAX Module
   */
  window.CookieManagerConsentAjax = {
    // Parent consent reference
    consent: null,

    // Request configuration
    defaultTimeout: 30000,
    requestQueue: new Map(),

    /**
     * Initialize AJAX module
     */
    init: function (consentInstance) {
      this.consent = consentInstance;
      this.setupDefaults();
      console.log("cm Consent Ajax: Initialized");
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
      if (!this.consent || !this.consent.getSettings()) {
        return Promise.reject(new Error("Consent not properly initialized"));
      }

      const settings = this.consent.getSettings();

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
     * Get Consent Details
     */
    getConsentDetails: function (logId) {
      return this.makeRequest("cm_get_consent_details", {
        log_id: logId,
      });
    },

    /**
     * Delete Single Consent Log
     */
    deleteConsentLog: function (logId) {
      return this.makeRequest("cm_delete_consent_log", {
        log_id: logId,
      });
    },

    /**
     * Delete Multiple Consent Logs
     */
    deleteMultipleConsentLogs: function (logIds) {
      return this.makeRequest("cm_delete_consent_logs", {
        log_ids: logIds.join(","),
      });
    },

    /**
     * Export Selected Consent Logs
     */
    exportSelectedConsentLogs: function (logIds) {
      if (!this.consent || !this.consent.getSettings()) {
        return Promise.reject(new Error("Consent not properly initialized"));
      }

      const settings = this.consent.getSettings();
      const data = {
        action: "cm_export_selected_consent",
        nonce: settings.nonce,
        log_ids: logIds.join(","),
      };

      // Create a form and submit for download
      const form = $('<form method="post" action="' + settings.ajaxUrl + '">');
      Object.keys(data).forEach((key) => {
        form.append(`<input type="hidden" name="${key}" value="${data[key]}">`);
      });

      $("body").append(form);
      form.submit();
      form.remove();

      return Promise.resolve({ message: "Export initiated" });
    },

    /**
     * Export Full Consent Log
     */
    exportFullConsentLog: function () {
      if (!this.consent || !this.consent.getSettings()) {
        return Promise.reject(new Error("Consent not properly initialized"));
      }

      const settings = this.consent.getSettings();
      const data = {
        action: "cm_export_consent_log",
        nonce: settings.nonce,
      };

      // Create a form and submit for download
      const form = $('<form method="post" action="' + settings.ajaxUrl + '">');
      Object.keys(data).forEach((key) => {
        form.append(`<input type="hidden" name="${key}" value="${data[key]}">`);
      });

      $("body").append(form);
      form.submit();
      form.remove();

      return Promise.resolve({ message: "Export initiated" });
    },

    /**
     * Clear Consent Log
     */
    clearConsentLog: function () {
      return this.makeRequest("cm_clear_consent_log");
    },

    /**
     * Import Consent Data
     */
    importConsentData: function (data) {
      return this.makeRequest("cm_import_consent_data", {
        consent_data: JSON.stringify(data),
      });
    },

    /**
     * Get Consent Statistics
     */
    getConsentStatistics: function (dateRange = 30) {
      return this.makeRequest("cm_get_consent_statistics", {
        date_range: dateRange,
      });
    },

    /**
     * Anonymize Old Records
     */
    anonymizeOldRecords: function (daysOld) {
      return this.makeRequest("cm_anonymize_old_records", {
        days_old: daysOld,
      });
    },

    /**
     * Delete Old Records
     */
    deleteOldRecords: function (daysOld) {
      return this.makeRequest("cm_delete_old_records", {
        days_old: daysOld,
      });
    },

    /**
     * Verify Data Integrity
     */
    verifyDataIntegrity: function () {
      return this.makeRequest("cm_verify_data_integrity");
    },

    /**
     * Generate Compliance Report
     */
    generateComplianceReport: function (startDate, endDate) {
      return this.makeRequest("cm_generate_compliance_report", {
        start_date: startDate,
        end_date: endDate,
      });
    },

    /**
     * Bulk Update Consent Status
     */
    bulkUpdateConsentStatus: function (logIds, newStatus) {
      return this.makeRequest("cm_bulk_update_consent_status", {
        log_ids: logIds.join(","),
        new_status: newStatus,
      });
    },

    /**
     * Get Consent Log List
     */
    getConsentLogList: function (page = 1, perPage = 20, filters = {}) {
      return this.makeRequest("cm_get_consent_log_list", {
        page: page,
        per_page: perPage,
        filters: JSON.stringify(filters),
      });
    },

    /**
     * Search Consent Logs
     */
    searchConsentLogs: function (searchTerm, filters = {}) {
      return this.makeRequest("cm_search_consent_logs", {
        search_term: searchTerm,
        filters: JSON.stringify(filters),
      });
    },

    /**
     * Get Consent Trends
     */
    getConsentTrends: function (period = "7days") {
      return this.makeRequest("cm_get_consent_trends", {
        period: period,
      });
    },

    /**
     * Validate Consent Data
     */
    validateConsentData: function (consentData) {
      return this.makeRequest("cm_validate_consent_data", {
        consent_data: JSON.stringify(consentData),
      });
    },

    /**
     * Get GDPR Compliance Status
     */
    getGDPRComplianceStatus: function () {
      return this.makeRequest("cm_get_gdpr_compliance_status");
    },

    /**
     * Archive Old Consent Records
     */
    archiveOldRecords: function (daysOld, archiveLocation) {
      return this.makeRequest("cm_archive_old_records", {
        days_old: daysOld,
        archive_location: archiveLocation,
      });
    },

    /**
     * Restore Archived Records
     */
    restoreArchivedRecords: function (archiveId) {
      return this.makeRequest("cm_restore_archived_records", {
        archive_id: archiveId,
      });
    },

    /**
     * Get User Consent History
     */
    getUserConsentHistory: function (userIdentifier) {
      return this.makeRequest("cm_get_user_consent_history", {
        user_identifier: userIdentifier,
      });
    },

    /**
     * Update Consent Record
     */
    updateConsentRecord: function (logId, updateData) {
      return this.makeRequest("cm_update_consent_record", {
        log_id: logId,
        update_data: JSON.stringify(updateData),
      });
    },

    /**
     * Get Consent Categories Statistics
     */
    getConsentCategoriesStats: function (dateRange = 30) {
      return this.makeRequest("cm_get_consent_categories_stats", {
        date_range: dateRange,
      });
    },

    /**
     * Export Consent Report
     */
    exportConsentReport: function (reportType, dateRange) {
      if (!this.consent || !this.consent.getSettings()) {
        return Promise.reject(new Error("Consent not properly initialized"));
      }

      const settings = this.consent.getSettings();
      const data = {
        action: "cm_export_consent_report",
        nonce: settings.nonce,
        report_type: reportType,
        date_range: dateRange,
      };

      // Create a form and submit for download
      const form = $('<form method="post" action="' + settings.ajaxUrl + '">');
      Object.keys(data).forEach((key) => {
        form.append(`<input type="hidden" name="${key}" value="${data[key]}">`);
      });

      $("body").append(form);
      form.submit();
      form.remove();

      return Promise.resolve({ message: "Export initiated" });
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
