/**
 * Cookie Manager - Scanner Progress
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Scanner Progress Module
   */
  window.CookieManagerScannerProgress = {
    // Parent scanner reference
    scanner: null,

    // Progress tracking
    progressInterval: null,
    currentStep: 0,
    isPolling: false,

    // Scan steps configuration
    scanSteps: [
      { name: "Initializing scanner", progress: 5 },
      { name: "Analyzing current page", progress: 15 },
      { name: "Detecting browser cookies", progress: 25 },
      { name: "Identifying third-party scripts", progress: 40 },
      { name: "Scanning additional pages", progress: 60 },
      { name: "Processing results", progress: 80 },
      { name: "Finalizing scan", progress: 95 },
    ],

    /**
     * Initialize progress module
     */
    init: function (scanner) {
      this.scanner = scanner;
      this.currentStep = 0;
      this.isPolling = false;
    },

    /**
     * Start progress polling
     */
    startPolling: function () {
      if (this.isPolling) {
        this.stopPolling();
      }

      this.isPolling = true;
      this.currentStep = 0;

      // Initial progress update
      this.updateDisplay(this.scanSteps[0]);

      // Start server polling
      this.updateFromServer();

      // Set up regular polling interval
      this.progressInterval = setInterval(() => {
        if (this.isPolling) {
          this.updateFromServer();
        }
      }, 1500);
    },

    /**
     * Stop progress polling
     */
    stopPolling: function () {
      this.isPolling = false;

      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = null;
      }
    },

    /**
     * Update progress from server
     */
    updateFromServer: function () {
      if (
        !this.scanner ||
        !this.scanner.ajax ||
        !this.scanner.getCurrentScanId()
      ) {
        return;
      }

      this.scanner.ajax
        .getScanProgress(this.scanner.getCurrentScanId())
        .then((response) => this.handleProgressResponse(response))
        .catch((error) => this.handleProgressError(error));
    },

    /**
     * Handle progress response from server
     */
    handleProgressResponse: function (response) {
      const status = response;
      const serverStep = status.current_step || 0;

      // Update step if changed
      if (serverStep !== this.currentStep && this.scanSteps[serverStep]) {
        this.currentStep = serverStep;
        this.updateDisplay(this.scanSteps[serverStep]);
      }

      // Update additional progress details
      this.updateProgressDetails(status);

      // Handle completion or error
      if (status.status === "complete") {
        this.handleCompletion(status);
      } else if (status.status === "error") {
        this.handleError(status);
      }
    },

    /**
     * Handle progress polling error
     */
    handleProgressError: function (error) {
      console.warn("Progress update failed:", error);
      // Continue polling unless explicitly stopped
    },

    /**
     * Update progress display
     */
    updateDisplay: function (step) {
      if (!this.scanner || !this.scanner.modals) return;

      this.scanner.modals.updateProgressBar(step.progress, step.progress + "%");
      this.scanner.modals.updateProgressStep(step.name, step.details);
    },

    /**
     * Update additional progress details
     */
    updateProgressDetails: function (status) {
      if (!this.scanner || !this.scanner.modals) return;

      // Update current page being scanned
      if (status.current_page) {
        this.scanner.modals.updateCurrentPage(status.current_page);
      }

      // Update cookies found counter
      if (status.found_cookies !== undefined) {
        this.scanner.modals.updateCookiesFound(status.found_cookies);
      }

      // Update any additional details
      if (status.details) {
        this.scanner.modals.updateProgressStep(
          this.scanSteps[this.currentStep]?.name || "Processing...",
          status.details
        );
      }
    },

    /**
     * Handle scan completion
     */
    handleCompletion: function (status) {
      this.stopPolling();

      // Update to completion step
      this.updateDisplay({
        name: "Scan completed successfully",
        progress: 100,
      });

      // Wait a moment to show completion, then notify scanner
      setTimeout(() => {
        if (this.scanner && this.scanner.onScanComplete) {
          this.scanner.onScanComplete(status);
        }
      }, 1000);
    },

    /**
     * Handle scan error
     */
    handleError: function (status) {
      this.stopPolling();

      // Update to error step
      this.updateDisplay({
        name: "Scan encountered an error",
        progress: this.scanSteps[this.currentStep]?.progress || 0,
      });

      // Notify scanner of error
      if (this.scanner && this.scanner.onScanError) {
        this.scanner.onScanError(status);
      }
    },

    /**
     * Manually update progress step
     */
    setStep: function (stepIndex, customDetails) {
      if (this.scanSteps[stepIndex]) {
        this.currentStep = stepIndex;
        const step = { ...this.scanSteps[stepIndex] };

        if (customDetails) {
          step.details = customDetails;
        }

        this.updateDisplay(step);
      }
    },

    /**
     * Set custom progress
     */
    setCustomProgress: function (progress, stepName, details) {
      const customStep = {
        name: stepName,
        progress: Math.max(0, Math.min(100, progress)),
        details: details,
      };

      this.updateDisplay(customStep);
    },

    /**
     * Get current step information
     */
    getCurrentStep: function () {
      return {
        index: this.currentStep,
        step: this.scanSteps[this.currentStep] || null,
        isPolling: this.isPolling,
      };
    },

    /**
     * Get all scan steps
     */
    getScanSteps: function () {
      return [...this.scanSteps];
    },

    /**
     * Add custom scan step
     */
    addCustomStep: function (name, progress, insertIndex) {
      const newStep = { name, progress };

      if (
        insertIndex !== undefined &&
        insertIndex >= 0 &&
        insertIndex <= this.scanSteps.length
      ) {
        this.scanSteps.splice(insertIndex, 0, newStep);
      } else {
        this.scanSteps.push(newStep);
      }
    },

    /**
     * Reset progress to initial state
     */
    reset: function () {
      this.stopPolling();
      this.currentStep = 0;

      if (this.scanner && this.scanner.modals) {
        this.scanner.modals.updateProgressBar(0, "0%");
        this.scanner.modals.updateProgressStep("Ready to scan...", "");
        this.scanner.modals.updateCurrentPage("");
        this.scanner.modals.updateCookiesFound(0);
      }
    },

    /**
     * Update progress for specific metrics
     */
    updateMetric: function (metricName, value) {
      switch (metricName) {
        case "cookies_found":
          if (this.scanner && this.scanner.modals) {
            this.scanner.modals.updateCookiesFound(value);
          }
          break;
        case "current_page":
          if (this.scanner && this.scanner.modals) {
            this.scanner.modals.updateCurrentPage(value);
          }
          break;
        case "pages_scanned":
          // Could add pages scanned counter if needed
          break;
      }
    },

    /**
     * Check if progress is currently active
     */
    isActive: function () {
      return this.isPolling;
    },

    /**
     * Get progress percentage
     */
    getProgressPercentage: function () {
      if (this.scanSteps[this.currentStep]) {
        return this.scanSteps[this.currentStep].progress;
      }
      return 0;
    },

    /**
     * Force complete progress (for manual completion)
     */
    forceComplete: function () {
      this.stopPolling();
      this.setCustomProgress(100, "Scan completed", "");
    },

    /**
     * Pause progress updates (but don't stop completely)
     */
    pause: function () {
      this.isPolling = false;
      if (this.scanner && this.scanner.modals) {
        this.scanner.modals.togglePauseResume(true);
      }
    },

    /**
     * Resume progress updates
     */
    resume: function () {
      this.isPolling = true;
      if (this.scanner && this.scanner.modals) {
        this.scanner.modals.togglePauseResume(false);
      }
      // Continue with existing interval if it exists
      if (!this.progressInterval) {
        this.startPolling();
      }
    },

    /**
     * Set progress error state
     */
    setError: function (errorMessage) {
      this.stopPolling();
      this.setCustomProgress(
        this.getProgressPercentage(),
        "Error occurred",
        errorMessage
      );
    },
  };
})(jQuery);
