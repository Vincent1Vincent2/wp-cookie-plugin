/**
 * Cookie Manager - Scanner Results
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Scanner Results Module
   */
  window.CookieManagerScannerResults = {
    // Parent scanner reference
    scanner: null,

    // Results data
    currentResults: [],
    isLoading: false,

    /**
     * Initialize results module
     */
    init: function (scanner) {
      this.scanner = scanner;
      this.bindResultsEvents();
    },

    /**
     * Bind results-specific events
     */
    bindResultsEvents: function () {
      // Export and clear results
      $(document).on("click", "#export-scan-results", () =>
        this.exportResults()
      );
      $(document).on("click", "#clear-scan-results", () => this.clearResults());
    },

    /**
     * Load scan results from server
     */
    loadResults: function () {
      if (this.isLoading) return;

      if (!this.scanner || !this.scanner.modals) {
        console.error("Scanner or modals not available");
        return;
      }

      this.isLoading = true;
      this.scanner.modals.showResultsLoading();

      if (!this.scanner.ajax) {
        this.handleLoadError("Scanner not properly initialized");
        return;
      }

      const scanId = this.scanner.getCurrentScanId();

      this.scanner.ajax
        .getScanResults(scanId)
        .then((response) => this.handleLoadSuccess(response))
        .catch((error) =>
          this.handleLoadError(error.message || "Failed to load results")
        );
    },

    /**
     * Handle successful results load
     */
    handleLoadSuccess: function (results) {
      this.isLoading = false;
      this.currentResults = results || [];
      this.displayResults(this.currentResults);
    },

    /**
     * Handle results load error
     */
    handleLoadError: function (errorMessage) {
      this.isLoading = false;
      if (this.scanner && this.scanner.modals) {
        this.scanner.modals.showResultsError(errorMessage);
      }
    },

    /**
     * Display formatted results
     */
    displayResults: function (results) {
      if (!this.scanner || !this.scanner.modals) return;

      if (!results || results.length === 0) {
        this.scanner.modals.showNoResults();
        return;
      }

      let html = '<div class="cm-scan-results">';

      // Summary section
      html += this.renderResultsSummary(results);

      // Grouped results by category
      const categories = this.groupResultsByCategory(results);
      Object.keys(categories).forEach((category) => {
        html += this.renderCategoryResults(category, categories[category]);
      });

      // Batch actions
      html += this.renderBatchActions();
      html += "</div>";

      this.scanner.modals.setResultsContent(html);

      // Initialize interactive elements
      this.initResultsInteractivity();
    },

    /**
     * Initialize interactive elements in results
     */
    initResultsInteractivity: function () {
      // Expand/collapse category sections
      $(".cm-category-title")
        .off("click")
        .on("click", function () {
          $(this)
            .toggleClass("collapsed")
            .next(".cm-category-cookies")
            .slideToggle();
        });

      // Select all checkbox
      $("#select-all-cookies")
        .off("change")
        .on("change", function () {
          $(".cm-cookie-select").prop("checked", $(this).prop("checked"));
        });

      // Individual cookie selection
      $(".cm-cookie-select")
        .off("change")
        .on("change", function () {
          const totalCheckboxes = $(".cm-cookie-select").length;
          const checkedCheckboxes = $(".cm-cookie-select:checked").length;

          $("#select-all-cookies").prop(
            "checked",
            totalCheckboxes === checkedCheckboxes
          );
        });
    },

    /**
     * Render results summary
     */
    renderResultsSummary: function (results) {
      const newCookies = results.filter((c) => c.is_new).length;
      const categories = this.getUniqueCategories(results);

      return `<div class="cm-results-summary">
        <h3>Scan Results Summary</h3>
        <div class="cm-summary-stats">
          <div class="cm-stat">
            <span class="cm-stat-number">${results.length}</span>
            <span class="cm-stat-label">Total Cookies</span>
          </div>
          <div class="cm-stat">
            <span class="cm-stat-number">${newCookies}</span>
            <span class="cm-stat-label">New Cookies</span>
          </div>
          <div class="cm-stat">
            <span class="cm-stat-number">${categories.length}</span>
            <span class="cm-stat-label">Categories</span>
          </div>
          <div class="cm-stat">
            <span class="cm-stat-number">${this.countThirdPartyCookies(
              results
            )}</span>
            <span class="cm-stat-label">Third-Party</span>
          </div>
        </div>
        <div class="cm-summary-notes">
          <p>Review the detected cookies below. New cookies need to be approved before they will appear in your cookie policy.</p>
        </div>
      </div>`;
    },

    /**
     * Render category results
     */
    renderCategoryResults: function (category, cookies) {
      const categoryClass = category.toLowerCase().replace(/\s+/g, "-");

      return `<div class="cm-category-results cm-category-${categoryClass}">
        <h4 class="cm-category-title">
          ${this.getCategoryDisplayName(category)} 
          <span class="cm-category-count">(${cookies.length})</span>
          <span class="cm-category-toggle">▼</span>
        </h4>
        <div class="cm-category-cookies">
          ${cookies.map((cookie) => this.renderCookieResult(cookie)).join("")}
        </div>
      </div>`;
    },

    /**
     * Render individual cookie result
     */
    renderCookieResult: function (cookie) {
      const isNew = cookie.is_new;
      const statusClass = isNew ? "new" : "existing";
      const thirdParty = cookie.is_third_party
        ? '<span class="cm-cookie-third-party">Third-Party</span>'
        : "";

      return `<div class="cm-cookie-result cm-cookie-${statusClass}" data-cookie-id="${
        cookie.id
      }">
        <div class="cm-cookie-header">
          <input type="checkbox" class="cm-cookie-select" value="${cookie.id}">
          <strong class="cm-cookie-name">${this.escapeHtml(
            cookie.name
          )}</strong>
          <span class="cm-cookie-status">${isNew ? "NEW" : "EXISTS"}</span>
          ${thirdParty}
        </div>
        <div class="cm-cookie-details">
          <div class="cm-cookie-info">
            <span class="cm-cookie-category">${this.escapeHtml(
              cookie.category
            )}</span>
            <span class="cm-cookie-provider">${this.escapeHtml(
              cookie.provider || "Unknown"
            )}</span>
            <span class="cm-cookie-type">${this.escapeHtml(
              cookie.type || "Unknown"
            )}</span>
          </div>
          <div class="cm-cookie-purpose">
            ${this.escapeHtml(cookie.purpose || "Purpose not determined")}
          </div>
          <div class="cm-cookie-meta">
            <small>
              Found on: ${this.escapeHtml(
                cookie.found_on_pages || "Unknown"
              )} | 
              Detection: ${this.escapeHtml(
                cookie.detection_method || "Unknown"
              )} |
              Expiry: ${this.escapeHtml(cookie.expiry || "Unknown")}
            </small>
          </div>
        </div>
        <div class="cm-cookie-actions">
          ${
            isNew
              ? `<button type="button" class="button button-small button-primary approve-cookie" data-cookie-id="${cookie.id}">
                Approve
              </button>
              <button type="button" class="button button-small ignore-cookie" data-cookie-id="${cookie.id}">
                Ignore
              </button>`
              : `<button type="button" class="button button-small edit-cookie" data-cookie-id="${cookie.id}">
                Edit
              </button>`
          }
        </div>
      </div>`;
    },

    /**
     * Render batch action buttons
     */
    renderBatchActions: function () {
      return `<div class="cm-batch-actions">
        <div class="cm-batch-select">
          <input type="checkbox" id="select-all-cookies">
          <label for="select-all-cookies">Select All</label>
        </div>
        <button type="button" class="button button-primary" id="approve-all-cookies">
          Approve All New Cookies
        </button>
        <button type="button" class="button button-secondary" id="approve-selected-cookies">
          Approve Selected
        </button>
        <button type="button" class="button button-secondary" id="ignore-selected-cookies">
          Ignore Selected
        </button>
      </div>`;
    },

    /**
     * Group results by category
     */
    groupResultsByCategory: function (results) {
      const groups = {};

      results.forEach((cookie) => {
        const category = cookie.category || "other";
        if (!groups[category]) {
          groups[category] = [];
        }
        groups[category].push(cookie);
      });

      // Sort categories by importance
      const orderedGroups = {};
      const categoryOrder = [
        "necessary",
        "functional",
        "analytics",
        "marketing",
        "other",
      ];

      categoryOrder.forEach((cat) => {
        if (groups[cat]) {
          orderedGroups[cat] = groups[cat];
          delete groups[cat];
        }
      });

      // Add remaining categories
      Object.keys(groups).forEach((cat) => {
        orderedGroups[cat] = groups[cat];
      });

      return orderedGroups;
    },

    /**
     * Get unique categories from results
     */
    getUniqueCategories: function (results) {
      const categories = new Set();
      results.forEach((cookie) => {
        categories.add(cookie.category || "other");
      });
      return Array.from(categories);
    },

    /**
     * Get display name for category
     */
    getCategoryDisplayName: function (category) {
      const names = {
        necessary: "Necessary Cookies",
        functional: "Functional Cookies",
        analytics: "Analytics Cookies",
        marketing: "Marketing Cookies",
        other: "Other Cookies",
      };

      return (
        names[category] || category.charAt(0).toUpperCase() + category.slice(1)
      );
    },

    /**
     * Count third-party cookies
     */
    countThirdPartyCookies: function (results) {
      return results.filter((c) => c.is_third_party).length;
    },

    /**
     * Export scan results
     */
    exportResults: function () {
      if (!this.scanner || !this.scanner.ajax) {
        this.showNotice("error", "Export not available");
        return;
      }

      const scanId = this.scanner.getCurrentScanId();
      const data = {
        action: "cm_export_scan_results",
        nonce: this.scanner.getSettings().nonce,
        scan_id: scanId,
      };

      // Create form and submit to trigger download
      const form = $(
        '<form method="post" action="' +
          this.scanner.getSettings().ajaxUrl +
          '">'
      );
      Object.keys(data).forEach((key) => {
        form.append(`<input type="hidden" name="${key}" value="${data[key]}">`);
      });

      $("body").append(form);
      form.submit();
      form.remove();

      this.showNotice("info", "Exporting scan results...");
    },

    /**
     * Clear scan results
     */
    clearResults: function () {
      if (
        !confirm(
          "Are you sure you want to clear all scan results? This cannot be undone."
        )
      ) {
        return;
      }

      if (!this.scanner || !this.scanner.ajax) {
        this.showNotice("error", "Clear not available");
        return;
      }

      const scanId = this.scanner.getCurrentScanId();

      this.scanner.ajax
        .clearScanResults(scanId)
        .then((response) => {
          this.currentResults = [];
          if (this.scanner && this.scanner.modals) {
            this.scanner.modals.showNoResults();
          }
          this.showNotice("success", "Scan results cleared.");
        })
        .catch((error) => {
          this.showNotice("error", "Failed to clear scan results.");
        });
    },

    /**
     * Filter results by category
     */
    filterByCategory: function (category) {
      if (!category || category === "all") {
        this.displayResults(this.currentResults);
        return;
      }

      const filtered = this.currentResults.filter(
        (cookie) => (cookie.category || "other") === category
      );

      this.displayResults(filtered);
    },

    /**
     * Filter results by status (new/existing)
     */
    filterByStatus: function (status) {
      if (!status || status === "all") {
        this.displayResults(this.currentResults);
        return;
      }

      const filtered = this.currentResults.filter((cookie) => {
        if (status === "new") return cookie.is_new;
        if (status === "existing") return !cookie.is_new;
        return true;
      });

      this.displayResults(filtered);
    },

    /**
     * Sort results by specified field
     */
    sortResults: function (field, direction = "asc") {
      const sorted = [...this.currentResults].sort((a, b) => {
        let aVal = a[field] || "";
        let bVal = b[field] || "";

        if (typeof aVal === "string") {
          aVal = aVal.toLowerCase();
          bVal = bVal.toLowerCase();
        }

        if (direction === "asc") {
          return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        } else {
          return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
        }
      });

      this.displayResults(sorted);
    },

    /**
     * Get selected cookie IDs
     */
    getSelectedCookieIds: function () {
      const selectedIds = [];
      $(".cm-cookie-select:checked").each(function () {
        selectedIds.push($(this).val());
      });
      return selectedIds;
    },

    /**
     * Get new cookie IDs
     */
    getNewCookieIds: function () {
      const newCookieIds = [];
      $(".cm-cookie-new").each(function () {
        newCookieIds.push($(this).data("cookie-id"));
      });
      return newCookieIds;
    },

    /**
     * Update cookie status in results
     */
    updateCookieStatus: function (cookieId, newStatus) {
      const $cookieElement = $(
        `.cm-cookie-result[data-cookie-id="${cookieId}"]`
      );

      if (newStatus === "approved") {
        $cookieElement
          .removeClass("cm-cookie-new")
          .addClass("cm-cookie-approved");
      } else if (newStatus === "ignored") {
        $cookieElement.fadeOut();
      }
    },

    /**
     * Get current results data
     */
    getCurrentResults: function () {
      return this.currentResults;
    },

    /**
     * Update results data without re-rendering
     */
    updateResultsData: function (newResults) {
      this.currentResults = newResults || [];
    },

    /**
     * Check if results are currently loading
     */
    isResultsLoading: function () {
      return this.isLoading;
    },

    /**
     * Escape HTML for safe display
     */
    escapeHtml: function (text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },

    /**
     * Show notification
     */
    showNotice: function (type, message) {
      if (this.scanner && this.scanner.showNotice) {
        this.scanner.showNotice(type, message);
      } else {
        console.log(`${type.toUpperCase()}: ${message}`);
      }
    },
  };
})(jQuery);
