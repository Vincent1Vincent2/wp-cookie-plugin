/**
 * Cookie Manager - Scanner Actions
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Scanner Actions Module
   */
  window.CookieManagerScannerActions = {
    // Parent scanner reference
    scanner: null,

    // Action state
    processingActions: new Set(),

    /**
     * Initialize actions module
     */
    init: function (scanner) {
      this.scanner = scanner;
      this.bindActionEvents();
    },

    /**
     * Bind action-specific events
     */
    bindActionEvents: function () {
      // Individual cookie actions
      $(document).on("click", ".approve-cookie", (e) => {
        const cookieId = $(e.target).data("cookie-id");
        this.approveCookie(cookieId);
      });

      $(document).on("click", ".ignore-cookie", (e) => {
        const cookieId = $(e.target).data("cookie-id");
        this.ignoreCookie(cookieId);
      });

      $(document).on("click", ".edit-cookie", (e) => {
        const cookieId = $(e.target).data("cookie-id");
        this.editCookie(cookieId);
      });

      // Batch operations
      $(document).on("click", "#approve-all-cookies", () =>
        this.approveAllCookies()
      );
      $(document).on("click", "#approve-selected-cookies", () =>
        this.approveSelectedCookies()
      );
      $(document).on("click", "#ignore-selected-cookies", () =>
        this.ignoreSelectedCookies()
      );
    },

    /**
     * Approve a single cookie
     */
    approveCookie: function (cookieId) {
      if (this.isProcessing(cookieId)) return;

      this.setProcessing(cookieId, true);
      this.updateButtonState(cookieId, "approving");

      if (!this.scanner || !this.scanner.ajax) {
        this.handleActionError(cookieId, "Scanner not available");
        return;
      }

      this.scanner.ajax
        .approveCookie(cookieId)
        .then((response) => this.handleApproveSuccess(cookieId, response))
        .catch((error) =>
          this.handleActionError(
            cookieId,
            error.message || "Failed to approve cookie"
          )
        )
        .finally(() => this.setProcessing(cookieId, false));
    },

    /**
     * Handle successful cookie approval
     */
    handleApproveSuccess: function (cookieId, response) {
      const $cookieElement = $(
        `.cm-cookie-result[data-cookie-id="${cookieId}"]`
      );

      $cookieElement
        .removeClass("cm-cookie-new")
        .addClass("cm-cookie-approved");

      // Update the actions section
      const $actions = $cookieElement.find(".cm-cookie-actions");
      $actions.html(`
        <button type="button" class="button button-small edit-cookie" data-cookie-id="${cookieId}">
          Edit
        </button>
        <span class="cm-action-status cm-status-approved">Approved</span>
      `);

      this.showNotice("success", "Cookie approved successfully.");
    },

    /**
     * Ignore a single cookie
     */
    ignoreCookie: function (cookieId) {
      if (this.isProcessing(cookieId)) return;

      this.setProcessing(cookieId, true);
      this.updateButtonState(cookieId, "ignoring");

      if (!this.scanner || !this.scanner.ajax) {
        this.handleActionError(cookieId, "Scanner not available");
        return;
      }

      this.scanner.ajax
        .ignoreCookie(cookieId)
        .then((response) => this.handleIgnoreSuccess(cookieId, response))
        .catch((error) =>
          this.handleActionError(
            cookieId,
            error.message || "Failed to ignore cookie"
          )
        )
        .finally(() => this.setProcessing(cookieId, false));
    },

    /**
     * Handle successful cookie ignore
     */
    handleIgnoreSuccess: function (cookieId, response) {
      const $cookieElement = $(
        `.cm-cookie-result[data-cookie-id="${cookieId}"]`
      );

      $cookieElement.fadeOut(300, function () {
        $(this).remove();
      });

      this.showNotice("success", "Cookie ignored.");
      this.updateSelectAllCheckbox();
    },

    /**
     * Edit a cookie
     */
    editCookie: function (cookieId) {
      // Check if main CookieManagerAdmin exists and has editCookie method
      if (
        typeof CookieManagerAdmin !== "undefined" &&
        CookieManagerAdmin.editCookie
      ) {
        CookieManagerAdmin.editCookie(cookieId);
      } else {
        // Fallback: close results modal and redirect to edit page
        if (this.scanner && this.scanner.modals) {
          this.scanner.modals.closeAll();
        }

        // Navigate to cookie edit page
        const editUrl = this.buildEditUrl(cookieId);
        if (editUrl) {
          window.location.href = editUrl;
        } else {
          this.showNotice("warning", "Edit functionality not available.");
        }
      }
    },

    /**
     * Build edit URL for cookie
     */
    buildEditUrl: function (cookieId) {
      if (!this.scanner || !this.scanner.getSettings()) return null;

      const settings = this.scanner.getSettings();
      const baseUrl =
        settings.adminUrl || window.location.origin + "/wp-admin/";

      return `${baseUrl}admin.php?page=cookie-manager&action=edit&cookie_id=${cookieId}`;
    },

    /**
     * Approve all new cookies
     */
    approveAllCookies: function () {
      const newCookieIds = this.getNewCookieIds();

      if (newCookieIds.length === 0) {
        this.showNotice("info", "No new cookies to approve.");
        return;
      }

      if (!confirm(`Approve ${newCookieIds.length} new cookies?`)) {
        return;
      }

      this.processBatchAction(
        newCookieIds,
        "approve",
        "Approving all new cookies..."
      );
    },

    /**
     * Approve selected cookies
     */
    approveSelectedCookies: function () {
      const selectedIds = this.getSelectedCookieIds();

      if (selectedIds.length === 0) {
        this.showNotice("warning", "Please select cookies to approve.");
        return;
      }

      if (!confirm(`Approve ${selectedIds.length} selected cookies?`)) {
        return;
      }

      this.processBatchAction(
        selectedIds,
        "approve",
        "Approving selected cookies..."
      );
    },

    /**
     * Ignore selected cookies
     */
    ignoreSelectedCookies: function () {
      const selectedIds = this.getSelectedCookieIds();

      if (selectedIds.length === 0) {
        this.showNotice("warning", "Please select cookies to ignore.");
        return;
      }

      if (!confirm(`Ignore ${selectedIds.length} selected cookies?`)) {
        return;
      }

      this.processBatchAction(
        selectedIds,
        "ignore",
        "Ignoring selected cookies..."
      );
    },

    /**
     * Process batch action on multiple cookies
     */
    processBatchAction: function (cookieIds, action, progressMessage) {
      if (!this.scanner || !this.scanner.ajax) {
        this.showNotice("error", "Scanner not available");
        return;
      }

      // Show progress
      this.showBatchProgress(progressMessage);

      // Mark all as processing
      cookieIds.forEach((id) => {
        this.setProcessing(id, true);
        this.updateButtonState(id, action + "ing");
      });

      const ajaxMethod =
        action === "approve" ? "approveCookies" : "ignoreCookies";

      this.scanner.ajax[ajaxMethod](cookieIds)
        .then((response) =>
          this.handleBatchSuccess(cookieIds, action, response)
        )
        .catch((error) => this.handleBatchError(cookieIds, action, error))
        .finally(() => {
          cookieIds.forEach((id) => this.setProcessing(id, false));
          this.hideBatchProgress();
        });
    },

    /**
     * Handle successful batch action
     */
    handleBatchSuccess: function (cookieIds, action, response) {
      if (action === "approve") {
        cookieIds.forEach((id) => {
          const $cookieElement = $(`.cm-cookie-result[data-cookie-id="${id}"]`);
          $cookieElement
            .removeClass("cm-cookie-new")
            .addClass("cm-cookie-approved");

          // Update actions
          const $actions = $cookieElement.find(".cm-cookie-actions");
          $actions.html(`
            <button type="button" class="button button-small edit-cookie" data-cookie-id="${id}">
              Edit
            </button>
            <span class="cm-action-status cm-status-approved">Approved</span>
          `);
        });

        this.showNotice("success", `${cookieIds.length} cookies approved.`);
      } else if (action === "ignore") {
        cookieIds.forEach((id) => {
          $(`.cm-cookie-result[data-cookie-id="${id}"]`).fadeOut(
            300,
            function () {
              $(this).remove();
            }
          );
        });

        this.showNotice("success", `${cookieIds.length} cookies ignored.`);
      }

      // Clear selections and update UI
      this.clearAllSelections();
      this.updateSelectAllCheckbox();
    },

    /**
     * Handle batch action error
     */
    handleBatchError: function (cookieIds, action, error) {
      this.showNotice(
        "error",
        `Failed to ${action} selected cookies: ${
          error.message || "Unknown error"
        }`
      );

      // Reset button states
      cookieIds.forEach((id) => {
        this.resetButtonState(id);
      });
    },

    /**
     * Handle individual action error
     */
    handleActionError: function (cookieId, errorMessage) {
      this.showNotice("error", errorMessage);
      this.resetButtonState(cookieId);
    },

    /**
     * Update button state during processing
     */
    updateButtonState: function (cookieId, state) {
      const $cookieElement = $(
        `.cm-cookie-result[data-cookie-id="${cookieId}"]`
      );
      const $buttons = $cookieElement.find(".cm-cookie-actions button");

      $buttons.prop("disabled", true);

      if (state === "approving") {
        $cookieElement.find(".approve-cookie").text("Approving...");
      } else if (state === "ignoring") {
        $cookieElement.find(".ignore-cookie").text("Ignoring...");
      }
    },

    /**
     * Reset button state after processing
     */
    resetButtonState: function (cookieId) {
      const $cookieElement = $(
        `.cm-cookie-result[data-cookie-id="${cookieId}"]`
      );
      const $buttons = $cookieElement.find(".cm-cookie-actions button");

      $buttons.prop("disabled", false);
      $cookieElement.find(".approve-cookie").text("Approve");
      $cookieElement.find(".ignore-cookie").text("Ignore");
    },

    /**
     * Show batch operation progress
     */
    showBatchProgress: function (message) {
      // Create or show progress indicator
      let $progress = $("#cm-batch-progress");
      if ($progress.length === 0) {
        $progress = $(`
          <div id="cm-batch-progress" class="cm-batch-progress">
            <div class="cm-progress-message"></div>
            <div class="cm-progress-spinner"></div>
          </div>
        `);
        $(".cm-batch-actions").after($progress);
      }

      $progress.find(".cm-progress-message").text(message);
      $progress.show();
    },

    /**
     * Hide batch operation progress
     */
    hideBatchProgress: function () {
      $("#cm-batch-progress").hide();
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
        const cookieId = $(this).data("cookie-id");
        if (cookieId) {
          newCookieIds.push(cookieId);
        }
      });
      return newCookieIds;
    },

    /**
     * Clear all cookie selections
     */
    clearAllSelections: function () {
      $(".cm-cookie-select").prop("checked", false);
      $("#select-all-cookies").prop("checked", false);
    },

    /**
     * Update select all checkbox state
     */
    updateSelectAllCheckbox: function () {
      const totalCheckboxes = $(".cm-cookie-select").length;
      const checkedCheckboxes = $(".cm-cookie-select:checked").length;

      $("#select-all-cookies").prop(
        "checked",
        totalCheckboxes > 0 && totalCheckboxes === checkedCheckboxes
      );
    },

    /**
     * Check if cookie is currently being processed
     */
    isProcessing: function (cookieId) {
      return this.processingActions.has(cookieId);
    },

    /**
     * Set cookie processing state
     */
    setProcessing: function (cookieId, isProcessing) {
      if (isProcessing) {
        this.processingActions.add(cookieId);
      } else {
        this.processingActions.delete(cookieId);
      }
    },

    /**
     * Select cookies by category
     */
    selectByCategory: function (category) {
      $(`.cm-category-${category} .cm-cookie-select`).prop("checked", true);
      this.updateSelectAllCheckbox();
    },

    /**
     * Select only new cookies
     */
    selectNewCookies: function () {
      $(".cm-cookie-new .cm-cookie-select").prop("checked", true);
      this.updateSelectAllCheckbox();
    },

    /**
     * Deselect all cookies
     */
    deselectAll: function () {
      this.clearAllSelections();
    },

    /**
     * Get count of selected cookies
     */
    getSelectedCount: function () {
      return $(".cm-cookie-select:checked").length;
    },

    /**
     * Get count of new cookies
     */
    getNewCookiesCount: function () {
      return $(".cm-cookie-new").length;
    },

    /**
     * Check if any actions are currently processing
     */
    hasActiveActions: function () {
      return this.processingActions.size > 0;
    },

    /**
     * Cancel all pending actions
     */
    cancelAllActions: function () {
      this.processingActions.clear();
      $(".cm-cookie-actions button").prop("disabled", false);
      this.hideBatchProgress();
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
