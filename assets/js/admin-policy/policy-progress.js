/**
 * Cookie Manager - Policy Progress Module
 * File: assets/js/admin-policy/policy-progress.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Policy Progress Module
   */
  window.CookieManagerPolicyProgress = {
    // Reference to main policy object
    policy: null,

    // Progress tracking
    currentOperation: null,
    operationStart: null,

    /**
     * Initialize progress module
     */
    init: function (policyInstance) {
      this.policy = policyInstance;
      console.log("cm Policy Progress: Initialized");
    },

    /**
     * Start operation progress tracking
     */
    startOperation: function (operationType, message) {
      this.currentOperation = operationType;
      this.operationStart = Date.now();

      this.showProgress(message || "Processing...");
      this.updateOperationStatus("started");
    },

    /**
     * Update operation progress
     */
    updateProgress: function (message, percentage) {
      if (!this.currentOperation) return;

      this.updateProgressMessage(message);

      if (percentage !== undefined) {
        this.updateProgressBar(percentage);
      }
    },

    /**
     * Complete operation
     */
    completeOperation: function (message) {
      if (!this.currentOperation) return;

      const duration = Date.now() - this.operationStart;
      this.updateOperationStatus("completed", duration);

      if (message) {
        this.updateProgressMessage(message);
      }

      setTimeout(() => {
        this.hideProgress();
        this.resetOperation();
      }, 1500);
    },

    /**
     * Fail operation
     */
    failOperation: function (message) {
      if (!this.currentOperation) return;

      const duration = Date.now() - this.operationStart;
      this.updateOperationStatus("failed", duration);

      this.updateProgressMessage(message || "Operation failed");

      setTimeout(() => {
        this.hideProgress();
        this.resetOperation();
      }, 3000);
    },

    /**
     * Show progress indicator
     */
    showProgress: function (message) {
      this.hideProgress(); // Remove any existing progress

      const progressHtml = `
        <div id="cm-policy-progress" class="cm-progress-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-progress-content" style="
            background: white; padding: 30px; border-radius: 8px; 
            min-width: 300px; text-align: center; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-progress-spinner" style="margin-bottom: 20px;">
              <div class="spinner" style="
                border: 3px solid #f3f3f3; border-top: 3px solid #0073aa; 
                border-radius: 50%; width: 40px; height: 40px; 
                animation: spin 1s linear infinite; margin: 0 auto;"></div>
            </div>
            <div class="cm-progress-message" style="font-size: 16px; margin-bottom: 15px;">
              ${message}
            </div>
            <div class="cm-progress-bar-container" style="
              width: 100%; height: 20px; background: #f0f0f0; border-radius: 10px; 
              overflow: hidden; display: none;">
              <div class="cm-progress-bar" style="
                height: 100%; background: #0073aa; width: 0%; 
                transition: width 0.3s ease; border-radius: 10px;">
              </div>
            </div>
            <div class="cm-progress-details" style="
              font-size: 12px; color: #666; margin-top: 10px; display: none;">
            </div>
          </div>
        </div>
        <style>
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      `;

      $("body").append(progressHtml);
    },

    /**
     * Hide progress indicator
     */
    hideProgress: function () {
      $("#cm-policy-progress").remove();
    },

    /**
     * Update progress message
     */
    updateProgressMessage: function (message) {
      $("#cm-policy-progress .cm-progress-message").text(message);
    },

    /**
     * Update progress bar
     */
    updateProgressBar: function (percentage) {
      const $container = $("#cm-policy-progress .cm-progress-bar-container");
      const $bar = $("#cm-policy-progress .cm-progress-bar");

      if (percentage > 0) {
        $container.show();
        $bar.css("width", Math.min(100, Math.max(0, percentage)) + "%");
      } else {
        $container.hide();
      }
    },

    /**
     * Show progress details
     */
    showProgressDetails: function (details) {
      const $details = $("#cm-policy-progress .cm-progress-details");
      $details.text(details).show();
    },

    /**
     * Hide progress details
     */
    hideProgressDetails: function () {
      $("#cm-policy-progress .cm-progress-details").hide();
    },

    /**
     * Update operation status
     */
    updateOperationStatus: function (status, duration) {
      console.log(
        `cm Policy Progress: Operation ${this.currentOperation} ${status}`,
        {
          duration: duration ? `${duration}ms` : null,
          timestamp: new Date().toISOString(),
        }
      );
    },

    /**
     * Reset operation tracking
     */
    resetOperation: function () {
      this.currentOperation = null;
      this.operationStart = null;
    },

    /**
     * Show simple loading spinner
     */
    showSpinner: function (targetElement, message) {
      const $target = $(targetElement);
      if ($target.length === 0) return;

      const spinnerHtml = `
        <div class="cm-inline-spinner" style="
          display: flex; align-items: center; justify-content: center; 
          padding: 20px; background: rgba(255,255,255,0.9);">
          <div class="spinner" style="
            border: 2px solid #f3f3f3; border-top: 2px solid #0073aa; 
            border-radius: 50%; width: 20px; height: 20px; 
            animation: spin 1s linear infinite; margin-right: 10px;">
          </div>
          <span>${message || "Loading..."}</span>
        </div>
      `;

      $target.prepend(spinnerHtml);
    },

    /**
     * Hide inline spinner
     */
    hideSpinner: function (targetElement) {
      $(targetElement).find(".cm-inline-spinner").remove();
    },

    /**
     * Track form submission progress
     */
    trackFormSubmission: function () {
      this.startOperation("form_save", "Saving policy...");
    },

    /**
     * Track template loading progress
     */
    trackTemplateLoad: function (templateName) {
      this.startOperation(
        "template_load",
        `Loading ${templateName} template...`
      );
    },

    /**
     * Track import progress
     */
    trackImport: function () {
      this.startOperation("import", "Importing policy...");
    },

    /**
     * Track export progress
     */
    trackExport: function () {
      this.startOperation("export", "Preparing export...");

      // Export is usually quick, so complete it quickly
      setTimeout(() => {
        this.completeOperation("Export ready for download");
      }, 500);
    },

    /**
     * Track page creation progress
     */
    trackPageCreation: function () {
      this.startOperation("page_create", "Creating policy page...");
    },

    /**
     * Get current operation info
     */
    getCurrentOperation: function () {
      return {
        type: this.currentOperation,
        startTime: this.operationStart,
        duration: this.operationStart ? Date.now() - this.operationStart : null,
      };
    },

    /**
     * Check if operation is in progress
     */
    isOperationInProgress: function () {
      return this.currentOperation !== null;
    },
  };
})(jQuery);
