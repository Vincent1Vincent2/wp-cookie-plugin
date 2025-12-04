/**
 * Cookie Manager - Main Consent Log Coordinator
 * File: assets/js/admin-consent/consent.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  // Initialize when document is ready
  $(document).ready(function () {
    if (CookieManagerAdminConsent.isConsentPage()) {
      CookieManagerAdminConsent.init();
    }
  });

  /**
   * Main Consent Log Management Object
   */
  window.CookieManagerAdminConsent = {
    // Core state variables
    settings: {},
    selectedLogs: [],
    currentView: "list",

    // Module references
    actions: null,
    ajax: null,
    modals: null,
    progress: null,
    results: null,
    utils: null,

    /**
     * Check if we're on the consent log page
     */
    isConsentPage: function () {
      return (
        $(".wp-list-table").length > 0 &&
        window.location.href.includes("cookie-manager-log")
      );
    },

    /**
     * Initialize all consent functionality
     */
    init: function () {
      console.log("cm Consent: Initializing...");

      this.settings = window.cmAdminConsent || {};

      // Initialize modules
      this.initModules();

      // Initialize core functionality
      this.initConsentLog();
      this.bindEvents();

      console.log("Cookie Manager Consent Log initialized");
    },

    /**
     * Initialize all consent modules
     */
    initModules: function () {
      if (typeof CookieManagerConsentActions !== "undefined") {
        this.actions = CookieManagerConsentActions;
        this.actions.init(this);
      }

      if (typeof CookieManagerConsentAjax !== "undefined") {
        this.ajax = CookieManagerConsentAjax;
        this.ajax.init(this);
      }

      if (typeof CookieManagerConsentModals !== "undefined") {
        this.modals = CookieManagerConsentModals;
        this.modals.init(this);
      }

      if (typeof CookieManagerConsentProgress !== "undefined") {
        this.progress = CookieManagerConsentProgress;
        this.progress.init(this);
      }

      if (typeof CookieManagerConsentResults !== "undefined") {
        this.results = CookieManagerConsentResults;
        this.results.init(this);
      }

      if (typeof CookieManagerConsentUtils !== "undefined") {
        this.utils = CookieManagerConsentUtils;
        this.utils.init(this);
      }
    },

    /**
     * Get settings
     */
    getSettings: function () {
      return this.settings;
    },

    /**
     * Initialize Consent Log Page
     */
    initConsentLog: function () {
      // View details buttons
      $(document).on("click", ".view-details", (e) => {
        e.preventDefault();
        const logId = $(e.currentTarget).data("log-id");
        this.viewConsentDetails(logId);
      });

      // Delete log buttons
      $(document).on("click", ".delete-log", (e) => {
        e.preventDefault();
        const logId = $(e.currentTarget).data("log-id");
        this.deleteConsentLog(logId);
      });

      // Bulk selection
      $("#select-all-logs").on("click", () => {
        this.selectAllLogs();
      });

      $("#deselect-all-logs").on("click", () => {
        this.deselectAllLogs();
      });

      // Bulk actions
      $("#delete-selected-logs").on("click", () => {
        this.deleteSelectedLogs();
      });

      $("#export-selected-logs").on("click", () => {
        this.exportSelectedLogs();
      });

      // Export consent log
      $("#export-consent-log").on("click", (e) => {
        e.preventDefault();
        this.exportConsentLog();
      });

      // Clear consent log
      $("#clear-consent-log").on("click", (e) => {
        e.preventDefault();
        this.clearConsentLog();
      });

      // Track checkbox changes
      $(document).on("change", '.wp-list-table input[type="checkbox"]', () => {
        this.updateSelectedLogs();
      });
    },

    /**
     * Bind main events
     */
    bindEvents: function () {
      // Refresh page
      $("#refresh-consent-log").on("click", (e) => {
        e.preventDefault();
        location.reload();
      });

      // Filter change
      $("#consent-filter").on("change", () => {
        this.applyFilter();
      });

      // Date range filter
      $("#date-from, #date-to").on("change", () => {
        this.applyDateFilter();
      });
    },

    /**
     * View Consent Details
     */
    viewConsentDetails: function (logId) {
      if (!this.ajax) return;

      const self = this;

      this.ajax
        .getConsentDetails(logId)
        .then(function (response) {
          if (self.modals) {
            self.modals.showConsentDetailsModal(response.html);
          } else if (self.results) {
            self.results.displayConsentDetails(response.html);
          }
        })
        .catch(function (error) {
          self.showNotice(
            "error",
            error.message || "Failed to load consent details."
          );
        });
    },

    /**
     * Delete Consent Log
     */
    deleteConsentLog: function (logId) {
      if (!this.actions) return;

      this.actions.deleteSingleLog(logId);
    },

    /**
     * Select All Logs
     */
    selectAllLogs: function () {
      $('.wp-list-table input[type="checkbox"]').prop("checked", true);
      this.updateSelectedLogs();
    },

    /**
     * Deselect All Logs
     */
    deselectAllLogs: function () {
      $('.wp-list-table input[type="checkbox"]').prop("checked", false);
      this.updateSelectedLogs();
    },

    /**
     * Update Selected Logs Array
     */
    updateSelectedLogs: function () {
      this.selectedLogs = [];
      $('.wp-list-table input[type="checkbox"]:checked').each(
        (index, element) => {
          const logId = $(element).closest("tr").data("log-id");
          if (logId) {
            this.selectedLogs.push(logId);
          }
        }
      );

      this.updateBulkActionButtons();
    },

    /**
     * Update Bulk Action Button States
     */
    updateBulkActionButtons: function () {
      const hasSelection = this.selectedLogs.length > 0;

      $("#delete-selected-logs").prop("disabled", !hasSelection);
      $("#export-selected-logs").prop("disabled", !hasSelection);

      // Update button text with count
      if (hasSelection) {
        $("#delete-selected-logs").text(
          `Delete Selected (${this.selectedLogs.length})`
        );
        $("#export-selected-logs").text(
          `Export Selected (${this.selectedLogs.length})`
        );
      } else {
        $("#delete-selected-logs").text("Delete Selected");
        $("#export-selected-logs").text("Export Selected");
      }
    },

    /**
     * Delete Selected Logs
     */
    deleteSelectedLogs: function () {
      if (!this.actions) return;

      if (this.selectedLogs.length === 0) {
        this.showNotice("warning", "Please select records to delete.");
        return;
      }

      this.actions.deleteMultipleLogs(this.selectedLogs);
    },

    /**
     * Export Selected Logs
     */
    exportSelectedLogs: function () {
      if (!this.actions) return;

      if (this.selectedLogs.length === 0) {
        this.showNotice("warning", "Please select records to export.");
        return;
      }

      this.actions.exportSelectedLogs(this.selectedLogs);
    },

    /**
     * Export Consent Log
     */
    exportConsentLog: function () {
      if (!this.actions) return;

      this.actions.exportFullLog();
    },

    /**
     * Clear Consent Log
     */
    clearConsentLog: function () {
      if (!this.actions) return;

      this.actions.clearConsentLog();
    },

    /**
     * Apply Filter
     */
    applyFilter: function () {
      const filterValue = $("#consent-filter").val();

      if (filterValue === "all") {
        $(".wp-list-table tbody tr").show();
      } else {
        $(".wp-list-table tbody tr").each(function () {
          const row = $(this);
          const consentType = row.data("consent-type");

          if (consentType === filterValue) {
            row.show();
          } else {
            row.hide();
          }
        });
      }

      this.updateResultsCount();
    },

    /**
     * Apply Date Filter
     */
    applyDateFilter: function () {
      const dateFrom = $("#date-from").val();
      const dateTo = $("#date-to").val();

      if (!dateFrom && !dateTo) {
        $(".wp-list-table tbody tr").show();
        this.updateResultsCount();
        return;
      }

      const fromDate = dateFrom ? new Date(dateFrom) : null;
      const toDate = dateTo ? new Date(dateTo) : null;

      $(".wp-list-table tbody tr").each(function () {
        const row = $(this);
        const dateCell = row.find(".consent-date").text().trim();
        const recordDate = new Date(dateCell);

        let showRow = true;

        if (fromDate && recordDate < fromDate) {
          showRow = false;
        }

        if (toDate && recordDate > toDate) {
          showRow = false;
        }

        if (showRow) {
          row.show();
        } else {
          row.hide();
        }
      });

      this.updateResultsCount();
    },

    /**
     * Update Results Count
     */
    updateResultsCount: function () {
      const visibleRows = $(".wp-list-table tbody tr:visible").length;
      const totalRows = $(".wp-list-table tbody tr").length;

      $("#results-count").text(
        `Showing ${visibleRows} of ${totalRows} records`
      );
    },

    /**
     * Get Selected Log IDs
     */
    getSelectedLogIds: function () {
      return this.selectedLogs;
    },

    /**
     * Clear Selection
     */
    clearSelection: function () {
      this.selectedLogs = [];
      $('.wp-list-table input[type="checkbox"]').prop("checked", false);
      this.updateBulkActionButtons();
    },

    /**
     * Refresh Log List
     */
    refreshLogList: function () {
      location.reload();
    },

    /**
     * Show Statistics
     */
    showStatistics: function () {
      if (this.results) {
        this.results.generateStatistics();
      }
    },

    /**
     * Search Logs
     */
    searchLogs: function (searchTerm) {
      if (!searchTerm.trim()) {
        $(".wp-list-table tbody tr").show();
        this.updateResultsCount();
        return;
      }

      const term = searchTerm.toLowerCase();

      $(".wp-list-table tbody tr").each(function () {
        const row = $(this);
        const text = row.text().toLowerCase();

        if (text.includes(term)) {
          row.show();
        } else {
          row.hide();
        }
      });

      this.updateResultsCount();
    },

    /**
     * Show admin notice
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
     * Show loading state
     */
    showLoading: function (message) {
      if (this.utils) {
        this.utils.showLoading(message);
      }
    },

    /**
     * Hide loading state
     */
    hideLoading: function () {
      if (this.utils) {
        this.utils.hideLoading();
      }
    },

    /**
     * Public API
     */
    api: {
      viewDetails: function (logId) {
        return CookieManagerAdminConsent.viewConsentDetails(logId);
      },
      deleteLog: function (logId) {
        return CookieManagerAdminConsent.deleteConsentLog(logId);
      },
      getSelected: function () {
        return CookieManagerAdminConsent.getSelectedLogIds();
      },
      clearSelection: function () {
        return CookieManagerAdminConsent.clearSelection();
      },
      refresh: function () {
        return CookieManagerAdminConsent.refreshLogList();
      },
      search: function (term) {
        return CookieManagerAdminConsent.searchLogs(term);
      },
    },
  };

  // Global access
  window.CMConsent = CookieManagerAdminConsent.api;
})(jQuery);
