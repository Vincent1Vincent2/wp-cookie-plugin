/**
 * Cookie Manager - Consent Progress Module
 * File: assets/js/admin-consent/consent-progress.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Consent Progress Module
   */
  window.CookieManagerConsentProgress = {
    // Reference to main consent object
    consent: null,

    // Progress tracking
    currentOperation: null,
    operationStart: null,

    /**
     * Initialize progress module
     */
    init: function (consentInstance) {
      this.consent = consentInstance;
      console.log("cm Consent Progress: Initialized");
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
        <div id="cm-consent-progress" class="cm-progress-overlay" style="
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
      $("#cm-consent-progress").remove();
    },

    /**
     * Update progress message
     */
    updateProgressMessage: function (message) {
      $("#cm-consent-progress .cm-progress-message").text(message);
    },

    /**
     * Update progress bar
     */
    updateProgressBar: function (percentage) {
      const $container = $("#cm-consent-progress .cm-progress-bar-container");
      const $bar = $("#cm-consent-progress .cm-progress-bar");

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
      const $details = $("#cm-consent-progress .cm-progress-details");
      $details.text(details).show();
    },

    /**
     * Hide progress details
     */
    hideProgressDetails: function () {
      $("#cm-consent-progress .cm-progress-details").hide();
    },

    /**
     * Update operation status
     */
    updateOperationStatus: function (status, duration) {
      console.log(
        `cm Consent Progress: Operation ${this.currentOperation} ${status}`,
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
     * Track consent log deletion progress
     */
    trackLogDeletion: function (count = 1) {
      const message =
        count === 1
          ? "Deleting consent record..."
          : `Deleting ${count} consent records...`;
      this.startOperation("log_deletion", message);
    },

    /**
     * Track consent log export progress
     */
    trackLogExport: function (count = 0) {
      const message =
        count > 0
          ? `Exporting ${count} consent records...`
          : "Exporting consent log...";
      this.startOperation("log_export", message);
    },

    /**
     * Track consent log import progress
     */
    trackLogImport: function () {
      this.startOperation("log_import", "Importing consent data...");
    },

    /**
     * Track data anonymization progress
     */
    trackAnonymization: function (recordCount) {
      this.startOperation(
        "anonymization",
        `Anonymizing ${recordCount} records...`
      );
    },

    /**
     * Track data integrity verification
     */
    trackDataVerification: function () {
      this.startOperation("data_verification", "Verifying data integrity...");
    },

    /**
     * Track compliance report generation
     */
    trackReportGeneration: function () {
      this.startOperation(
        "report_generation",
        "Generating compliance report..."
      );
    },

    /**
     * Track log clearing progress
     */
    trackLogClear: function () {
      this.startOperation("log_clear", "Clearing consent log...");
    },

    /**
     * Track old record cleanup
     */
    trackOldRecordCleanup: function (daysOld) {
      this.startOperation(
        "record_cleanup",
        `Cleaning up records older than ${daysOld} days...`
      );
    },

    /**
     * Show batch operation progress
     */
    showBatchProgress: function (operation, totalItems) {
      const progressHtml = `
        <div id="cm-batch-progress" class="cm-progress-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-progress-content" style="
            background: white; padding: 30px; border-radius: 8px; 
            min-width: 400px; text-align: center; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <h3 style="margin-top: 0;">Batch ${operation}</h3>
            <div class="cm-progress-spinner" style="margin-bottom: 20px;">
              <div class="spinner" style="
                border: 3px solid #f3f3f3; border-top: 3px solid #0073aa; 
                border-radius: 50%; width: 40px; height: 40px; 
                animation: spin 1s linear infinite; margin: 0 auto;"></div>
            </div>
            <div class="cm-progress-message" style="font-size: 16px; margin-bottom: 15px;">
              Processing items...
            </div>
            <div class="cm-progress-bar-container" style="
              width: 100%; height: 25px; background: #f0f0f0; border-radius: 12px; 
              overflow: hidden; margin-bottom: 10px;">
              <div class="cm-progress-bar" style="
                height: 100%; background: #0073aa; width: 0%; 
                transition: width 0.3s ease; border-radius: 12px;">
              </div>
            </div>
            <div class="cm-progress-counter" style="font-size: 14px; color: #666;">
              0 of ${totalItems} items processed
            </div>
            <button id="cancel-batch-operation" class="button button-secondary" style="margin-top: 15px;">
              Cancel Operation
            </button>
          </div>
        </div>
        <style>
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      `;

      // Remove existing progress
      $("#cm-batch-progress").remove();

      // Add new progress
      $("body").append(progressHtml);

      // Bind cancel button
      $("#cancel-batch-operation").on("click", () => {
        this.cancelBatchOperation();
      });
    },

    /**
     * Update batch progress
     */
    updateBatchProgress: function (currentItem, totalItems, message) {
      const percentage = Math.round((currentItem / totalItems) * 100);

      $("#cm-batch-progress .cm-progress-bar").css("width", percentage + "%");
      $("#cm-batch-progress .cm-progress-counter").text(
        `${currentItem} of ${totalItems} items processed`
      );

      if (message) {
        $("#cm-batch-progress .cm-progress-message").text(message);
      }
    },

    /**
     * Complete batch operation
     */
    completeBatchOperation: function (message) {
      $("#cm-batch-progress .cm-progress-message").text(
        message || "Batch operation completed successfully!"
      );
      $("#cm-batch-progress .cm-progress-bar").css("width", "100%");
      $("#cancel-batch-operation")
        .text("Close")
        .off("click")
        .on("click", () => {
          this.hideBatchProgress();
        });

      // Auto-hide after delay
      setTimeout(() => {
        this.hideBatchProgress();
      }, 3000);
    },

    /**
     * Fail batch operation
     */
    failBatchOperation: function (message) {
      $("#cm-batch-progress .cm-progress-message").text(
        message || "Batch operation failed!"
      );
      $("#cm-batch-progress .cm-progress-message").css("color", "#d63638");
      $("#cancel-batch-operation")
        .text("Close")
        .off("click")
        .on("click", () => {
          this.hideBatchProgress();
        });
    },

    /**
     * Cancel batch operation
     */
    cancelBatchOperation: function () {
      if (confirm("Are you sure you want to cancel the current operation?")) {
        this.hideBatchProgress();
        if (this.consent) {
          this.consent.showNotice("info", "Operation cancelled by user.");
        }
      }
    },

    /**
     * Hide batch progress
     */
    hideBatchProgress: function () {
      $("#cm-batch-progress").remove();
    },

    /**
     * Show step progress for multi-step operations
     */
    showStepProgress: function (steps, currentStep) {
      const stepHtml = steps
        .map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          const stepClass = isActive
            ? "active"
            : isCompleted
            ? "completed"
            : "pending";

          return `
          <div class="progress-step ${stepClass}">
            <div class="step-number">${index + 1}</div>
            <div class="step-label">${step}</div>
          </div>
        `;
        })
        .join("");

      const progressHtml = `
        <div id="cm-step-progress" style="
          display: flex; justify-content: space-between; margin: 20px 0;
          padding: 20px; background: #f9f9f9; border-radius: 5px;">
          ${stepHtml}
        </div>
        <style>
          .progress-step { text-align: center; flex: 1; }
          .progress-step .step-number { 
            width: 30px; height: 30px; border-radius: 50%; 
            display: inline-flex; align-items: center; justify-content: center;
            margin-bottom: 10px; font-weight: bold; 
          }
          .progress-step.pending .step-number { background: #ddd; color: #666; }
          .progress-step.active .step-number { background: #0073aa; color: white; }
          .progress-step.completed .step-number { background: #46b450; color: white; }
          .progress-step .step-label { font-size: 12px; color: #666; }
        </style>
      `;

      // Remove existing step progress
      $("#cm-step-progress").remove();

      // Add to progress container or body
      const $container = $("#cm-consent-progress .cm-progress-content");
      if ($container.length) {
        $container.append(progressHtml);
      }
    },

    /**
     * Show table loading overlay
     */
    showTableLoading: function (message = "Loading...") {
      const $table = $(".wp-list-table");
      if ($table.length === 0) return;

      const overlayHtml = `
        <div class="cm-table-loading" style="
          position: absolute; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(255,255,255,0.9); z-index: 100;
          display: flex; align-items: center; justify-content: center;">
          <div style="text-align: center;">
            <div class="spinner" style="
              border: 2px solid #f3f3f3; border-top: 2px solid #0073aa; 
              border-radius: 50%; width: 30px; height: 30px; 
              animation: spin 1s linear infinite; margin: 0 auto 10px;">
            </div>
            <div>${message}</div>
          </div>
        </div>
      `;

      // Make table container relative if not already
      const $container = $table.parent();
      if ($container.css("position") === "static") {
        $container.css("position", "relative");
      }

      $container.append(overlayHtml);
    },

    /**
     * Hide table loading overlay
     */
    hideTableLoading: function () {
      $(".cm-table-loading").remove();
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
