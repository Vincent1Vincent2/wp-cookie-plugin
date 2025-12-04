/**
 * Cookie Manager - Settings Progress Module
 * File: assets/js/admin-settings/settings-progress.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Settings Progress Module
   */
  window.CookieManagerSettingsProgress = {
    // Reference to main settings object
    settings: null,

    // Progress tracking
    currentOperation: null,
    operationStart: null,

    /**
     * Initialize progress module
     */
    init: function (settingsInstance) {
      this.settings = settingsInstance;
      console.log("cm Settings Progress: Initialized");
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
        <div id="cm-settings-progress" class="cm-progress-overlay" style="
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
      $("#cm-settings-progress").remove();
    },

    /**
     * Update progress message
     */
    updateProgressMessage: function (message) {
      $("#cm-settings-progress .cm-progress-message").text(message);
    },

    /**
     * Update progress bar
     */
    updateProgressBar: function (percentage) {
      const $container = $("#cm-settings-progress .cm-progress-bar-container");
      const $bar = $("#cm-settings-progress .cm-progress-bar");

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
      const $details = $("#cm-settings-progress .cm-progress-details");
      $details.text(details).show();
    },

    /**
     * Hide progress details
     */
    hideProgressDetails: function () {
      $("#cm-settings-progress .cm-progress-details").hide();
    },

    /**
     * Update operation status
     */
    updateOperationStatus: function (status, duration) {
      console.log(
        `cm Settings Progress: Operation ${this.currentOperation} ${status}`,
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
     * Track form validation progress
     */
    trackFormValidation: function () {
      this.startOperation("form_validation", "Validating settings...");
    },

    /**
     * Track settings save progress
     */
    trackSettingsSave: function () {
      this.startOperation("settings_save", "Saving settings...");
    },

    /**
     * Track settings reset progress
     */
    trackSettingsReset: function () {
      this.startOperation("settings_reset", "Resetting settings...");
    },

    /**
     * Track settings import progress
     */
    trackSettingsImport: function () {
      this.startOperation("settings_import", "Importing settings...");
    },

    /**
     * Track settings export progress
     */
    trackSettingsExport: function () {
      this.startOperation("settings_export", "Preparing export...");

      // Export is usually quick, so complete it quickly
      setTimeout(() => {
        this.completeOperation("Export ready for download");
      }, 500);
    },

    /**
     * Track banner test progress
     */
    trackBannerTest: function () {
      this.startOperation("banner_test", "Testing banner display...");
    },

    /**
     * Track preview update progress
     */
    trackPreviewUpdate: function () {
      this.startOperation("preview_update", "Updating preview...");

      // Preview updates are quick
      setTimeout(() => {
        this.completeOperation("Preview updated");
      }, 300);
    },

    /**
     * Show form submission progress
     */
    showFormProgress: function ($form) {
      const $submitBtn = $form.find('button[type="submit"]');

      // Store original text
      if (!$submitBtn.data("original-text")) {
        $submitBtn.data("original-text", $submitBtn.html());
      }

      // Show loading state
      $submitBtn.prop("disabled", true);
      $submitBtn.html("Saving...");

      // Add loading class to form
      $form.addClass("cm-form-loading");
    },

    /**
     * Hide form submission progress
     */
    hideFormProgress: function ($form, success = true) {
      const $submitBtn = $form.find('button[type="submit"]');
      const originalText = $submitBtn.data("original-text");

      // Restore button
      $submitBtn.prop("disabled", false);

      if (success && originalText) {
        $submitBtn.html(originalText);

        // Reset to original after delay
        setTimeout(() => {
          $submitBtn.html(originalText);
        }, 2000);
      } else if (originalText) {
        $submitBtn.html(originalText);
      }

      // Remove loading class
      $form.removeClass("cm-form-loading");
    },

    /**
     * Show section loading
     */
    showSectionLoading: function (sectionSelector, message) {
      const $section = $(sectionSelector);
      if ($section.length === 0) return;

      const overlayHtml = `
        <div class="cm-section-loading" style="
          position: absolute; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(255,255,255,0.8); z-index: 100;
          display: flex; align-items: center; justify-content: center;">
          <div style="text-align: center;">
            <div class="spinner" style="
              border: 2px solid #f3f3f3; border-top: 2px solid #0073aa; 
              border-radius: 50%; width: 30px; height: 30px; 
              animation: spin 1s linear infinite; margin: 0 auto 10px;">
            </div>
            <div>${message || "Loading..."}</div>
          </div>
        </div>
      `;

      // Make section relative if not already
      if ($section.css("position") === "static") {
        $section.css("position", "relative");
      }

      $section.append(overlayHtml);
    },

    /**
     * Hide section loading
     */
    hideSectionLoading: function (sectionSelector) {
      $(sectionSelector).find(".cm-section-loading").remove();
    },

    /**
     * Show step progress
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
      const $container = $("#cm-settings-progress .cm-progress-content");
      if ($container.length) {
        $container.append(progressHtml);
      }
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
