/**
 * Cookie Manager - Settings AJAX Module (Fixed)
 * File: assets/js/admin-settings/settings-ajax.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Settings AJAX Module
   */
  window.CookieManagerSettingsAjax = {
    // Parent settings reference
    settings: null,

    // Request configuration
    defaultTimeout: 30000,
    requestQueue: new Map(),

    /**
     * Initialize AJAX module
     */
    init: function (settingsInstance) {
      this.settings = settingsInstance;
      this.setupDefaults();
      console.log("cm Settings Ajax: Initialized");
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
     * Get the nonce value from multiple possible sources
     */
    getNonce: function () {
      // Try to get nonce from localized cmAdminSettings first
      if (
        typeof window.cmAdminSettings !== "undefined" &&
        window.cmAdminSettings.nonce
      ) {
        return window.cmAdminSettings.nonce;
      }

      // Try to get from settings object
      if (
        this.settings &&
        this.settings.getSettings &&
        this.settings.getSettings().nonce
      ) {
        return this.settings.getSettings().nonce;
      }

      // Try to get from form field
      const formNonce = $('input[name="cm_settings_nonce"]').val();
      if (formNonce) {
        return formNonce;
      }

      // Last resort - try global cm_ajax if available
      if (typeof window.cm_ajax !== "undefined" && window.cm_ajax.nonce) {
        return window.cm_ajax.nonce;
      }

      console.error("No valid nonce found");
      return null;
    },

    /**
     * Get AJAX URL from multiple possible sources
     */
    getAjaxUrl: function () {
      // Try to get from localized cmAdminSettings first
      if (
        typeof window.cmAdminSettings !== "undefined" &&
        window.cmAdminSettings.ajaxUrl
      ) {
        return window.cmAdminSettings.ajaxUrl;
      }

      // Try to get from settings object
      if (
        this.settings &&
        this.settings.getSettings &&
        this.settings.getSettings().ajaxUrl
      ) {
        return this.settings.getSettings().ajaxUrl;
      }

      // Last resort - try global cm_ajax if available
      if (typeof window.cm_ajax !== "undefined" && window.cm_ajax.ajax_url) {
        return window.cm_ajax.ajax_url;
      }

      // Default WordPress AJAX URL
      return window.ajaxurl || "/wp-admin/admin-ajax.php";
    },

    /**
     * Make AJAX request with common error handling
     */
    makeRequest: function (action, data = {}, options = {}) {
      const nonce = this.getNonce();
      const ajaxUrl = this.getAjaxUrl();

      if (!nonce) {
        return Promise.reject(new Error("No valid nonce available"));
      }

      if (!ajaxUrl) {
        return Promise.reject(new Error("AJAX URL not available"));
      }

      const requestData = {
        action: action,
        nonce: nonce,
        ...data,
      };

      const ajaxOptions = {
        url: ajaxUrl,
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
     * Save Settings
     */
    saveSettings: function (formData) {
      const nonce = this.getNonce();
      const ajaxUrl = this.getAjaxUrl();

      if (!nonce) {
        return Promise.reject(new Error("No valid nonce available"));
      }

      if (!ajaxUrl) {
        return Promise.reject(new Error("AJAX URL not available"));
      }

      // Add required data to formData
      formData.append("action", "cm_save_settings");
      formData.append("nonce", nonce);

      return new Promise((resolve, reject) => {
        $.ajax({
          url: ajaxUrl,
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
                new Error(response?.data?.message || "Failed to save settings")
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
     * Reset Settings
     */
    resetSettings: function () {
      return this.makeRequest("cm_reset_settings");
    },

    /**
     * Test Settings
     */
    testSettings: function () {
      return this.makeRequest("cm_test_settings");
    },

    /**
     * Get Settings Status
     */
    getSettingsStatus: function () {
      return this.makeRequest("cm_get_settings_status");
    },

    /**
     * Validate Settings
     */
    validateSettings: function (settingsData) {
      return this.makeRequest("cm_validate_settings", {
        settings_data: JSON.stringify(settingsData),
      });
    },

    /**
     * Get Default Settings
     */
    getDefaultSettings: function () {
      return this.makeRequest("cm_get_default_settings");
    },

    /**
     * Update Single Setting
     */
    updateSetting: function (settingName, settingValue) {
      return this.makeRequest("cm_update_setting", {
        setting_name: settingName,
        setting_value: settingValue,
      });
    },

    /**
     * Get Available Pages
     */
    getAvailablePages: function () {
      return this.makeRequest("cm_get_available_pages");
    },

    /**
     * Preview Banner Settings
     */
    previewBannerSettings: function (settingsData) {
      return this.makeRequest("cm_preview_banner_settings", {
        settings_data: JSON.stringify(settingsData),
      });
    },

    /**
     * Export Settings Data
     */
    exportSettingsData: function () {
      return this.makeRequest("cm_export_settings_data");
    },

    /**
     * Import Settings Data
     */
    importSettingsData: function (settingsData) {
      return this.makeRequest("cm_import_settings_data", {
        settings_data: JSON.stringify(settingsData),
      });
    },

    /**
     * Test Banner Display
     */
    testBannerDisplay: function (settingsData) {
      return this.makeRequest("cm_test_banner_display", {
        settings_data: JSON.stringify(settingsData),
      });
    },

    /**
     * Get Scan Settings
     */
    getScanSettings: function () {
      return this.makeRequest("cm_get_scan_settings");
    },

    /**
     * Update Scan Settings
     */
    updateScanSettings: function (scanSettings) {
      return this.makeRequest("cm_update_scan_settings", {
        scan_settings: JSON.stringify(scanSettings),
      });
    },

    /**
     * Get Analytics Data
     */
    getAnalyticsData: function (dateRange = 30) {
      return this.makeRequest("cm_get_analytics_data", {
        date_range: dateRange,
      });
    },

    /**
     * Clear Settings Cache
     */
    clearSettingsCache: function () {
      return this.makeRequest("cm_clear_settings_cache");
    },

    /**
     * Backup Current Settings
     */
    backupCurrentSettings: function () {
      return this.makeRequest("cm_backup_current_settings");
    },

    /**
     * Restore Settings Backup
     */
    restoreSettingsBackup: function (backupId) {
      return this.makeRequest("cm_restore_settings_backup", {
        backup_id: backupId,
      });
    },

    /**
     * Get Settings History
     */
    getSettingsHistory: function () {
      return this.makeRequest("cm_get_settings_history");
    },

    /**
     * Upload Settings File
     */
    uploadSettingsFile: function (fileData) {
      const nonce = this.getNonce();
      const ajaxUrl = this.getAjaxUrl();

      if (!nonce) {
        return Promise.reject(new Error("No valid nonce available"));
      }

      if (!ajaxUrl) {
        return Promise.reject(new Error("AJAX URL not available"));
      }

      const formData = new FormData();
      formData.append("action", "cm_upload_settings_file");
      formData.append("nonce", nonce);
      formData.append("settings_file", fileData);

      return new Promise((resolve, reject) => {
        $.ajax({
          url: ajaxUrl,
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
     * Download Settings Backup
     */
    downloadSettingsBackup: function (format = "json") {
      const nonce = this.getNonce();
      const ajaxUrl = this.getAjaxUrl();

      if (!nonce) {
        return Promise.reject(new Error("No valid nonce available"));
      }

      if (!ajaxUrl) {
        return Promise.reject(new Error("AJAX URL not available"));
      }

      const data = {
        action: "cm_download_settings_backup",
        nonce: nonce,
        format: format,
      };

      // Create a form and submit for download
      const form = $('<form method="post" action="' + ajaxUrl + '">');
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
