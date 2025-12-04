/**
 * Cookie Manager - Scanner Modals
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Scanner Modals Module
   */
  window.CookieManagerScannerModals = {
    // Parent scanner reference
    scanner: null,

    /**
     * Initialize modals module
     */
    init: function (scanner) {
      this.scanner = scanner;
      this.createAllModals();
      this.bindModalEvents();
    },

    /**
     * Create all modals
     */
    createAllModals: function () {
      this.createScanModal();
      this.createProgressModal();
      this.createResultsModal();
    },

    /**
     * Bind modal-specific events
     */
    bindModalEvents: function () {
      // Modal close events
      $(document).on("click", ".cm-scanner-modal-close", () => this.closeAll());
      $(document).on("click", ".cm-scanner-modal-overlay", () =>
        this.closeAll()
      );
    },

    /**
     * Create scan selection modal
     */
    createScanModal: function () {
      if ($("#cm-scan-modal").length) return;

      const modalHtml = `
        <div id="cm-scan-modal" class="cm-scanner-modal">
          <div class="cm-scanner-modal-overlay"></div>
          <div class="cm-scanner-modal-content">
            <div class="cm-scanner-modal-header">
              <h3>Cookie Scanner Options</h3>
              <button class="cm-scanner-modal-close">&times;</button>
            </div>
            <div class="cm-scanner-modal-body">
              <p>Choose which pages to scan for cookies:</p>
              
              <div class="cm-scan-options">
                <button type="button" class="button button-primary button-large" id="scan-full-site">
                  Full Site Scan
                  <small>Scan all published pages and posts</small>
                </button>
                
                <button type="button" class="button button-secondary button-large" id="scan-common-pages">
                  Common Pages
                  <small>Homepage, blog, contact, about pages</small>
                </button>
                
                <button type="button" class="button button-secondary button-large" id="scan-homepage">
                  Homepage Only
                  <small>Quick scan of just the homepage</small>
                </button>

                <button type="button" class="button button-secondary button-large" id="scan-current-page">
                  Current Page Only
                  <small>Scan only this admin page</small>
                </button>
              </div>
              
              <div class="cm-custom-scan">
                <h4>Custom Page Scan</h4>
                <textarea id="custom-scan-pages" rows="4" placeholder="Enter URLs to scan (one per line)&#10;https://example.com/page1&#10;https://example.com/page2"></textarea>
                <button type="button" class="button" id="scan-custom-pages">Scan Custom Pages</button>
              </div>
            </div>
          </div>
        </div>`;

      $("body").append(modalHtml);
    },

    /**
     * Create progress tracking modal
     */
    createProgressModal: function () {
      if ($("#cm-scan-progress-modal").length) return;

      const progressHtml = `
        <div id="cm-scan-progress-modal" class="cm-scanner-modal">
          <div class="cm-scanner-modal-overlay"></div>
          <div class="cm-scanner-modal-content">
            <div class="cm-scanner-modal-header">
              <h3>Cookie Scan in Progress</h3>
            </div>
            <div class="cm-scanner-modal-body">
              <div class="cm-scan-progress">
                <div class="cm-progress-bar">
                  <div id="scan-progress-bar" class="cm-progress-fill"></div>
                  <div id="scan-progress-text" class="cm-progress-text">0%</div>
                </div>
                
                <div class="cm-scan-status">
                  <div id="scan-current-step">Initializing scanner...</div>
                  <div id="scan-current-details"></div>
                  <div id="scan-current-page" class="cm-current-page"></div>
                </div>
                
                <div class="cm-scan-stats">
                  <div class="cm-scan-stat">
                    <span class="cm-stat-label">Cookies Found:</span>
                    <span id="scan-found-cookies" class="cm-stat-value">0</span>
                  </div>
                </div>
                
                <div class="cm-scan-controls">
                  <button type="button" class="button button-primary" id="stop-scan">Stop Scan</button>
                  <button type="button" class="button" id="pause-scan">Pause</button>
                  <button type="button" class="button" id="resume-scan" style="display:none">Resume</button>
                </div>
              </div>
            </div>
          </div>
        </div>`;

      $("body").append(progressHtml);
    },

    /**
     * Create results display modal
     */
    createResultsModal: function () {
      if ($("#cm-scan-results-modal").length) return;

      const resultsHtml = `
        <div id="cm-scan-results-modal" class="cm-scanner-modal">
          <div class="cm-scanner-modal-overlay"></div>
          <div class="cm-scanner-modal-content cm-large-modal">
            <div class="cm-scanner-modal-header">
              <h3>Cookie Scan Results</h3>
              <button class="cm-scanner-modal-close">&times;</button>
            </div>
            <div class="cm-scanner-modal-body">
              <div class="cm-results-toolbar">
                <button type="button" class="button" id="refresh-results">
                  Refresh
                </button>
                <button type="button" class="button" id="export-scan-results">
                  Export Results
                </button>
                <button type="button" class="button button-link-delete" id="clear-scan-results">
x                  Clear Results
                </button>
              </div>
              <div id="scan-results-container">
                <div class="cm-loading">Loading results...</div>
              </div>
            </div>
          </div>
        </div>`;

      $("body").append(resultsHtml);
    },

    /**
     * Show scan selection modal
     */
    showScanModal: function () {
      this.closeAll();
      $("#cm-scan-modal").show();
      this.centerModal("#cm-scan-modal");
    },

    /**
     * Show progress modal
     */
    showProgressModal: function () {
      this.closeAll();
      $("#cm-scan-progress-modal").show();
      this.centerModal("#cm-scan-progress-modal");
    },

    /**
     * Hide progress modal
     */
    hideProgressModal: function () {
      $("#cm-scan-progress-modal").hide();
    },

    /**
     * Show results modal
     */
    showResultsModal: function () {
      this.closeAll();
      $("#cm-scan-results-modal").show();
      this.centerModal("#cm-scan-results-modal");
    },

    /**
     * Hide results modal
     */
    hideResultsModal: function () {
      $("#cm-scan-results-modal").hide();
    },

    /**
     * Close all modals
     */
    closeAll: function () {
      $(".cm-scanner-modal").hide();
    },

    /**
     * Center a modal on screen
     */
    centerModal: function (modalSelector) {
      const $modal = $(modalSelector);
      const $content = $modal.find(".cm-scanner-modal-content");

      // Reset any positioning
      $content.css({
        "margin-top": "0",
        transform: "none",
      });

      // Calculate center position
      setTimeout(() => {
        const windowHeight = $(window).height();
        const modalHeight = $content.outerHeight();

        if (modalHeight < windowHeight) {
          const topMargin = Math.max((windowHeight - modalHeight) / 2, 50);
          $content.css("margin-top", topMargin + "px");
        }
      }, 10);
    },

    /**
     * Update progress bar
     */
    updateProgressBar: function (progress, text) {
      $("#scan-progress-bar").css("width", progress + "%");
      $("#scan-progress-text").text(text || progress + "%");
    },

    /**
     * Update progress step
     */
    updateProgressStep: function (stepText, details) {
      $("#scan-current-step").text(stepText);

      if (details) {
        $("#scan-current-details").html(details);
      }
    },

    /**
     * Update current page being scanned
     */
    updateCurrentPage: function (pageUrl) {
      if (pageUrl && this.scanner && this.scanner.utils) {
        const truncatedUrl = this.scanner.utils.truncateUrl(pageUrl, 50);
        $("#scan-current-page").text(truncatedUrl);
      }
    },

    /**
     * Update cookies found counter
     */
    updateCookiesFound: function (count) {
      $("#scan-found-cookies").text(count || 0);
    },

    /**
     * Show/hide pause/resume buttons
     */
    togglePauseResume: function (isPaused) {
      if (isPaused) {
        $("#pause-scan").hide();
        $("#resume-scan").show();
      } else {
        $("#pause-scan").show();
        $("#resume-scan").hide();
      }
    },

    /**
     * Check if any modal is currently open
     */
    isAnyModalOpen: function () {
      return $(".cm-scanner-modal:visible").length > 0;
    },

    /**
     * Check if specific modal is open
     */
    isModalOpen: function (modalId) {
      return $(modalId).is(":visible");
    },

    /**
     * Get custom scan pages from textarea
     */
    getCustomScanPages: function () {
      const customPages = $("#custom-scan-pages").val();
      if (!customPages.trim()) {
        return [];
      }

      return customPages
        .split("\n")
        .map((url) => url.trim())
        .filter((url) => url);
    },

    /**
     * Clear custom scan pages textarea
     */
    clearCustomScanPages: function () {
      $("#custom-scan-pages").val("");
    },

    /**
     * Set results container content
     */
    setResultsContent: function (html) {
      $("#scan-results-container").html(html);
    },

    /**
     * Show loading state in results
     */
    showResultsLoading: function (message) {
      const loadingHtml = `<div class="cm-loading">${
        message || "Loading results..."
      }</div>`;
      this.setResultsContent(loadingHtml);
    },

    /**
     * Show error state in results
     */
    showResultsError: function (message) {
      const errorHtml = `
        <div class="cm-error">
          ${message || "Failed to load results."}
          <button class="button button-small" id="refresh-results">Retry</button>
        </div>`;
      this.setResultsContent(errorHtml);
    },

    /**
     * Show no results state
     */
    showNoResults: function () {
      const noResultsHtml =
        '<div class="cm-no-results">No cookies found during scan.</div>';
      this.setResultsContent(noResultsHtml);
    },

    /**
     * Add modal-specific CSS classes
     */
    addModalClass: function (modalSelector, className) {
      $(modalSelector).addClass(className);
    },

    /**
     * Remove modal-specific CSS classes
     */
    removeModalClass: function (modalSelector, className) {
      $(modalSelector).removeClass(className);
    },
  };
})(jQuery);
