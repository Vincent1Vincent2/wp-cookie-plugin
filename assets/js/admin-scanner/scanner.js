/**
 * Cookie Manager - Main Scanner Coordinator
 * Version: 2.1
 */

(function ($) {
  "use strict";

  // Initialize when document is ready
  $(document).ready(function () {
    CookieManagerScanner.init();
  });

  /**
   * Main Scanner Coordinator
   */
  window.CookieManagerScanner = {
    // Core configuration
    settings: {},
    scanInProgress: false,
    currentScanId: null,
    scanResults: {},

    // Module references
    modals: null,
    progress: null,
    results: null,
    actions: null,
    ajax: null,
    utils: null,

    /**
     * Initialize scanner and all modules
     */
    init: function () {
      this.settings = window.cmAdminScanner || {};

      // Initialize modules
      this.initModules();

      // Setup core functionality
      this.bindEvents();
      this.setupKeyboardShortcuts();
      this.checkInitialStatus();

      console.log("Cookie Manager Scanner initialized");
    },

    /**
     * Initialize all scanner modules
     */
    initModules: function () {
      // Initialize modules when available
      if (typeof CookieManagerScannerModals !== "undefined") {
        this.modals = CookieManagerScannerModals;
        this.modals.init(this);
      }

      if (typeof CookieManagerScannerProgress !== "undefined") {
        this.progress = CookieManagerScannerProgress;
        this.progress.init(this);
      }

      if (typeof CookieManagerScannerResults !== "undefined") {
        this.results = CookieManagerScannerResults;
        this.results.init(this);
      }

      if (typeof CookieManagerScannerActions !== "undefined") {
        this.actions = CookieManagerScannerActions;
        this.actions.init(this);
      }

      if (typeof CookieManagerScannerAjax !== "undefined") {
        this.ajax = CookieManagerScannerAjax;
        this.ajax.init(this);
      }

      if (typeof CookieManagerScannerUtils !== "undefined") {
        this.utils = CookieManagerScannerUtils;
        this.utils.init(this);
      }
    },

    /**
     * Bind main scanner events
     */
    bindEvents: function () {
      // Main scan trigger
      $(document)
        .off("click", "#scan-cookies")
        .on("click", "#scan-cookies", (e) => {
          e.preventDefault();
          this.showScanModal();
        });

      // Scan type selection events
      $(document).on("click", "#scan-full-site", () => this.startScan("full"));
      $(document).on("click", "#scan-common-pages", () =>
        this.startScan("common")
      );
      $(document).on("click", "#scan-homepage", () =>
        this.startScan("homepage")
      );
      $(document).on("click", "#scan-current-page", () =>
        this.startScan("current")
      );
      $(document).on("click", "#scan-custom-pages", () =>
        this.startCustomScan()
      );

      // Scan control events
      $(document).on("click", "#stop-scan", () => this.stopScan());
      $(document).on("click", "#pause-scan", () => this.pauseScan());
      $(document).on("click", "#resume-scan", () => this.resumeScan());

      // Results management events
      $(document).on("click", "#view-scan-results", () => this.showResults());
      $(document).on("click", "#refresh-results", () => this.refreshResults());
    },

    /**
     * Setup keyboard shortcuts
     */
    setupKeyboardShortcuts: function () {
      $(document).keydown((e) => {
        // Escape closes modals
        if (e.key === "Escape") {
          this.closeModals();
        }
        // Ctrl+Alt+S opens scanner
        if (e.ctrlKey && e.altKey && e.key === "s") {
          e.preventDefault();
          this.showScanModal();
        }
      });
    },

    /**
     * Check initial scan status
     */
    checkInitialStatus: function () {
      if (!this.settings.ajaxUrl || !this.settings.nonce) {
        console.warn("Scanner settings not initialized");
        return;
      }

      if (this.ajax) {
        this.ajax
          .getScanStatus()
          .then((response) => this.handleInitialStatus(response))
          .catch((error) =>
            console.error("Initial status check failed:", error)
          );
      }
    },

    /**
     * Handle initial status response
     */
    handleInitialStatus: function (response) {
      if (response.status === "running") {
        this.scanInProgress = true;
        this.currentScanId = response.scan_id;
        this.showProgress();
        if (this.progress) {
          this.progress.startPolling();
        }
      } else if (response.last_results) {
        this.scanResults = response.last_results;
      }

      this.updateScanButton();
    },

    /**
     * Start a new scan
     */
    startScan: function (scanType) {
      if (this.scanInProgress) {
        this.showNotice("warning", "A scan is already in progress.");
        return;
      }

      if (!this.ajax) {
        this.showNotice("error", "Scanner not properly initialized.");
        return;
      }

      this.scanInProgress = true;
      this.closeModals();
      this.showProgress();
      this.updateScanButton();

      const scanData = {
        scan_type: scanType,
        current_url: window.location.href,
      };

      this.ajax
        .startScan(scanData)
        .then((response) => this.handleScanStart(response))
        .catch((error) => this.handleScanError(error));
    },

    /**
     * Start custom page scan
     */
    startCustomScan: function () {
      const customPages = $("#custom-scan-pages").val();
      if (!customPages.trim()) {
        this.showNotice("warning", "Please enter URLs to scan.");
        return;
      }

      const pages = customPages
        .split("\n")
        .map((url) => url.trim())
        .filter((url) => url);

      this.scanInProgress = true;
      this.closeModals();
      this.showProgress();
      this.updateScanButton();

      const scanData = {
        scan_type: "custom",
        pages: pages,
      };

      this.ajax
        .startScan(scanData)
        .then((response) => this.handleScanStart(response))
        .catch((error) => this.handleScanError(error));
    },

    /**
     * Handle successful scan start
     */
    handleScanStart: function (response) {
      this.currentScanId = response.scan_id;

      if (this.progress) {
        this.progress.startPolling();
      }

      this.showNotice("success", "Scan started successfully");
    },

    /**
     * Handle scan start error
     */
    handleScanError: function (error) {
      this.scanInProgress = false;
      this.hideProgress();
      this.updateScanButton();
      this.showNotice("error", error.message || "Failed to start scan");
    },

    /**
     * Stop current scan
     */
    stopScan: function () {
      if (!this.scanInProgress || !this.currentScanId) return;

      if (this.ajax) {
        this.ajax
          .stopScan(this.currentScanId)
          .then((response) => this.handleScanStop(response))
          .catch((error) => this.handleScanError(error));
      }
    },

    /**
     * Pause current scan
     */
    pauseScan: function () {
      if (!this.scanInProgress || !this.currentScanId) return;

      if (this.ajax) {
        this.ajax
          .pauseScan(this.currentScanId)
          .then((response) => this.handleScanPause(response))
          .catch((error) => console.error("Pause failed:", error));
      }
    },

    /**
     * Resume paused scan
     */
    resumeScan: function () {
      if (!this.currentScanId) return;

      if (this.ajax) {
        this.ajax
          .resumeScan(this.currentScanId)
          .then((response) => this.handleScanResume(response))
          .catch((error) => console.error("Resume failed:", error));
      }
    },

    /**
     * Handle scan stop
     */
    handleScanStop: function (response) {
      this.scanInProgress = false;
      this.hideProgress();
      this.updateScanButton();

      if (response.partial_results) {
        this.scanResults = response.partial_results;
        this.showNotice("info", "Scan stopped. Partial results available.");
        this.showResults();
      } else {
        this.showNotice("info", "Scan stopped");
      }
    },

    /**
     * Handle scan pause
     */
    handleScanPause: function (response) {
      this.showNotice("info", "Scan paused");
      $("#pause-scan").hide();
      $("#resume-scan").show();
    },

    /**
     * Handle scan resume
     */
    handleScanResume: function (response) {
      this.scanInProgress = true;
      this.showNotice("info", "Scan resumed");
      $("#pause-scan").show();
      $("#resume-scan").hide();

      if (this.progress) {
        this.progress.startPolling();
      }
    },

    /**
     * Handle scan completion
     */
    onScanComplete: function (results) {
      this.scanInProgress = false;
      this.hideProgress();
      this.updateScanButton();
      this.scanResults = results.processed_cookies || [];

      const newCookies = this.scanResults.filter((c) => c.is_new).length;
      const totalCookies = this.scanResults.length;

      this.showNotice(
        "success",
        `Scan complete! Found ${totalCookies} cookies (${newCookies} new)`
      );

      this.showResults();
    },

    /**
     * Handle scan error during progress
     */
    onScanError: function (status) {
      this.scanInProgress = false;
      this.hideProgress();
      this.updateScanButton();

      this.showNotice(
        "error",
        status.error_message || "Scan encountered an error"
      );

      if (status.partial_results) {
        this.scanResults = status.partial_results;
        this.showResults();
      }
    },

    /**
     * Show scan modal
     */
    showScanModal: function () {
      if (this.modals) {
        this.modals.showScanModal();
      }
    },

    /**
     * Show progress modal
     */
    showProgress: function () {
      if (this.modals) {
        this.modals.showProgressModal();
      }
    },

    /**
     * Hide progress modal
     */
    hideProgress: function () {
      if (this.modals) {
        this.modals.hideProgressModal();
      }
    },

    /**
     * Show results
     */
    showResults: function () {
      if (this.modals) {
        this.modals.showResultsModal();
      }
      if (this.results) {
        this.results.loadResults();
      }
    },

    /**
     * Refresh results
     */
    refreshResults: function () {
      if (this.results) {
        this.results.loadResults();
      }
    },

    /**
     * Close all modals
     */
    closeModals: function () {
      if (this.modals) {
        this.modals.closeAll();
      }
    },

    /**
     * Update scan button state
     */
    updateScanButton: function () {
      const $button = $("#scan-cookies");
      if ($button.length === 0) return;

      if (this.scanInProgress) {
        $button.text("Scan in Progress...").prop("disabled", true);
      } else {
        $button.text("Scan for Cookies").prop("disabled", false);
      }
    },

    /**
     * Show notification
     */
    showNotice: function (type, message) {
      if (this.utils) {
        this.utils.showNotice(type, message);
      } else {
        // Fallback
        console.log(`${type.toUpperCase()}: ${message}`);
      }
    },

    /**
     * Get scanner settings
     */
    getSettings: function () {
      return this.settings;
    },

    /**
     * Get current scan ID
     */
    getCurrentScanId: function () {
      return this.currentScanId;
    },

    /**
     * Check if scan is in progress
     */
    isScanInProgress: function () {
      return this.scanInProgress;
    },
  };

  // Extend existing CookieManagerAdmin if it exists
  if (typeof CookieManagerAdmin !== "undefined") {
    // Override the scanCookies method to use the new scanner
    CookieManagerAdmin.scanCookies = function () {
      CookieManagerScanner.showScanModal();
    };

    // Add method to update scan progress
    CookieManagerAdmin.updateScanProgress = function (cookieCount) {
      $("#scan-found-cookies").text(cookieCount);
    };
  }
})(jQuery);
