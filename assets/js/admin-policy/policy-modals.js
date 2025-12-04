/**
 * Cookie Manager - Policy Modals Module
 * File: assets/js/admin-policy/policy-modals.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Policy Modals Module
   */
  window.CookieManagerPolicyModals = {
    // Reference to main policy object
    policy: null,

    /**
     * Initialize modals module
     */
    init: function (policyInstance) {
      this.policy = policyInstance;
      this.bindEvents();
      console.log("cm Policy Modals: Initialized");
    },

    /**
     * Bind modal events
     */
    bindEvents: function () {
      const self = this;

      // Close modals on escape key
      $(document).on("keydown", function (e) {
        if (e.key === "Escape") {
          self.closeAll();
        }
      });

      // Close modals on background click
      $(document).on("click", ".cm-modal-overlay", function (e) {
        if (e.target === this) {
          self.closeAll();
        }
      });

      // Close button handlers
      $(document).on("click", ".cm-modal-close", function () {
        self.closeAll();
      });
    },

    /**
     * Show template warning modal
     */
    showTemplateWarning: function () {
      $(".cm-template-warning").slideDown();
    },

    /**
     * Hide template warning modal
     */
    hideTemplateWarning: function () {
      $(".cm-template-warning").slideUp();
    },

    /**
     * Show loading overlay
     */
    showLoading: function (message = "Loading...") {
      if ($("#cm-loading-overlay").length === 0) {
        const overlay = `
          <div id="cm-loading-overlay" class="cm-modal-overlay" style="
            position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
            background: rgba(0,0,0,0.7); z-index: 999999; 
            display: flex; align-items: center; justify-content: center; 
            color: white; font-size: 16px;">
            <div style="text-align: center;">
              <div style="margin-bottom: 15px;">
                <div class="spinner" style="border: 3px solid rgba(255,255,255,0.3); border-top: 3px solid white; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto;"></div>
              </div>
              ${message}
            </div>
          </div>
          <style>
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          </style>
        `;
        $("body").append(overlay);
      } else {
        $("#cm-loading-overlay").show();
        $("#cm-loading-overlay").find("div").last().text(message);
      }
    },

    /**
     * Hide loading overlay
     */
    hideLoading: function () {
      $("#cm-loading-overlay").remove();
    },

    /**
     * Show confirmation modal
     */
    showConfirmation: function (title, message, onConfirm, onCancel) {
      const modalHtml = `
        <div id="cm-confirmation-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px;">${title}</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="margin-bottom: 20px;">
              <p>${message}</p>
            </div>
            <div class="cm-modal-footer" style="text-align: right;">
              <button id="cm-modal-cancel" class="button button-secondary" style="margin-right: 10px;">Cancel</button>
              <button id="cm-modal-confirm" class="button button-primary">Confirm</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-confirmation-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Bind events
      $("#cm-modal-confirm").on("click", function () {
        $("#cm-confirmation-modal").remove();
        if (onConfirm) onConfirm();
      });

      $("#cm-modal-cancel, .cm-modal-close").on("click", function () {
        $("#cm-confirmation-modal").remove();
        if (onCancel) onCancel();
      });
    },

    /**
     * Show preview modal
     */
    showPreviewModal: function (content) {
      const modalHtml = `
        <div id="cm-preview-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 800px; max-height: 90%; height: 600px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Policy Preview</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              ${content}
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="button button-secondary cm-modal-close">Close</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-preview-modal").remove();

      // Add new modal
      $("body").append(modalHtml);
    },

    /**
     * Show template selection modal
     */
    showTemplateModal: function () {
      const modalHtml = `
        <div id="cm-template-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 900px; max-height: 90%; height: 700px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Select Template</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              <div id="template-grid">
                <!-- Template content will be loaded here -->
              </div>
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="button button-secondary cm-modal-close">Cancel</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-template-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Load template content if available
      this.loadTemplateGrid();
    },

    /**
     * Load template grid content
     */
    loadTemplateGrid: function () {
      // This would load templates from the current page or via AJAX
      const templateSection = $("#template-tab").html();
      if (templateSection) {
        $("#template-grid").html(templateSection);
      }
    },

    /**
     * Show import modal
     */
    showImportModal: function () {
      const modalHtml = `
        <div id="cm-import-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px;">Import Policy</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="margin-bottom: 20px;">
              <p>Select a JSON file to import policy content and settings:</p>
              <input type="file" id="import-file-modal" accept=".json" style="margin-top: 10px;">
              <div id="import-status" style="margin-top: 10px; display: none;"></div>
            </div>
            <div class="cm-modal-footer" style="text-align: right;">
              <button class="button button-secondary cm-modal-close" style="margin-right: 10px;">Cancel</button>
              <button id="cm-import-confirm" class="button button-primary">Import</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-import-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Bind import functionality
      const self = this;
      $("#cm-import-confirm").on("click", function () {
        const file = $("#import-file-modal")[0].files[0];
        if (file && self.policy && self.policy.actions) {
          self.policy.actions.importPolicy(file);
          $("#cm-import-modal").remove();
        } else {
          $("#import-status")
            .show()
            .html('<p style="color: #d63638;">Please select a file.</p>');
        }
      });
    },

    /**
     * Close all modals
     */
    closeAll: function () {
      $(".cm-modal-overlay").remove();
      this.hideTemplateWarning();
    },

    /**
     * Check if any modal is open
     */
    isModalOpen: function () {
      return (
        $(".cm-modal-overlay").length > 0 ||
        $(".cm-template-warning:visible").length > 0
      );
    },
  };
})(jQuery);
