/**
 * Cookie Manager - Settings Modals Module
 * File: assets/js/admin-settings/settings-modals.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Settings Modals Module
   */
  window.CookieManagerSettingsModals = {
    // Reference to main settings object
    settings: null,

    /**
     * Initialize modals module
     */
    init: function (settingsInstance) {
      this.settings = settingsInstance;
      this.bindEvents();
      console.log("cm Settings Modals: Initialized");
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
     * Show banner preview modal
     */
    showBannerPreviewModal: function () {
      const modalHtml = `
        <div id="cm-banner-preview-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 800px; max-height: 90%; height: 600px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Banner Preview</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              <div id="modal-banner-preview-container">
                <div id="modal-banner-preview">
                  <!-- Banner preview will be inserted here -->
                </div>
              </div>
              <div style="margin-top: 20px;">
                <label>
                  <input type="checkbox" id="modal-preview-mobile"> Mobile View
                </label>
              </div>
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button id="refresh-modal-preview" class="button button-secondary" style="margin-right: 10px;">Refresh Preview</button>
              <button class="button button-secondary cm-modal-close">Close</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-banner-preview-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Update modal preview with current settings
      this.updateModalPreview();

      // Bind modal-specific events
      this.bindModalPreviewEvents();
    },

    /**
     * Update modal preview
     */
    updateModalPreview: function () {
      if (this.settings && this.settings.results) {
        const previewHtml = this.settings.results.buildFrontendHTML(
          this.settings.previewState
        );
        $("#modal-banner-preview").html(previewHtml);

        // Update styles
        this.settings.results.updatePreviewStyles(this.settings.previewState);
      }
    },

    /**
     * Bind modal preview events
     */
    bindModalPreviewEvents: function () {
      const self = this;

      // Mobile view toggle
      $("#modal-preview-mobile").on("change", function () {
        const $container = $("#modal-banner-preview-container");
        if ($(this).is(":checked")) {
          $container.addClass("mobile-preview");
        } else {
          $container.removeClass("mobile-preview");
        }
      });

      // Refresh preview
      $("#refresh-modal-preview").on("click", function () {
        self.updateModalPreview();
      });
    },

    /**
     * Show settings confirmation modal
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
              <h3 style="margin: 0; font-size: 18px;">Import Settings</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="margin-bottom: 20px;">
              <p>Select a JSON file to import settings:</p>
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
        if (file && self.settings && self.settings.actions) {
          self.settings.actions.importSettings(file);
          $("#cm-import-modal").remove();
        } else {
          $("#import-status")
            .show()
            .html('<p style="color: #d63638;">Please select a file.</p>');
        }
      });
    },

    /**
     * Show settings help modal
     */
    showHelpModal: function (topic) {
      const helpContent = this.getHelpContent(topic);

      const modalHtml = `
        <div id="cm-help-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 700px; max-height: 90%; height: 500px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Help: ${helpContent.title}</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              ${helpContent.content}
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="button button-secondary cm-modal-close">Close</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-help-modal").remove();

      // Add new modal
      $("body").append(modalHtml);
    },

    /**
     * Get help content for specific topics
     */
    getHelpContent: function (topic) {
      const helpTopics = {
        "consent-types": {
          title: "Consent Types",
          content: `
            <h4>Accept All</h4>
            <p>Shows only an "Accept All" button. All enabled cookie categories will be accepted.</p>
            
            <h4>Necessary Only</h4>
            <p>Shows "Accept Necessary Only" as primary button and "Accept All" as secondary. Users can choose between essential cookies only or all cookies.</p>
            
            <h4>Custom</h4>
            <p>Shows all three buttons: "Accept All", "Accept Necessary Only", and "Customize Settings". Users have full control over their cookie preferences.</p>
          `,
        },
        "banner-styles": {
          title: "Banner Styles",
          content: `
            <h4>Bar</h4>
            <p>A horizontal bar that appears at the top or bottom of the page.</p>
            
            <h4>Box</h4>
            <p>A compact box that appears in a corner of the page.</p>
            
            <h4>Modal</h4>
            <p>A centered overlay that covers the entire page until user makes a choice.</p>
          `,
        },
        categories: {
          title: "Cookie Categories",
          content: `
            <h4>Necessary</h4>
            <p>Essential cookies required for basic website functionality. Always enabled.</p>
            
            <h4>Functional</h4>
            <p>Cookies that enhance website functionality and user experience.</p>
            
            <h4>Analytics</h4>
            <p>Cookies used to track website usage and performance.</p>
            
            <h4>Marketing</h4>
            <p>Cookies used for advertising and marketing purposes.</p>
            
            <h4>Other</h4>
            <p>Any other cookies not covered by the above categories.</p>
          `,
        },
      };

      return (
        helpTopics[topic] || {
          title: "Help",
          content: "<p>Help content not available for this topic.</p>",
        }
      );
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
     * Show export success modal
     */
    showExportSuccessModal: function (filename) {
      const modalHtml = `
        <div id="cm-export-success-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 400px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px;">Export Successful</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="margin-bottom: 20px;">
              <p>Settings have been exported successfully!</p>
              <p><strong>File:</strong> ${filename}</p>
            </div>
            <div class="cm-modal-footer" style="text-align: right;">
              <button class="button button-primary cm-modal-close">OK</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-export-success-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Auto close after 3 seconds
      setTimeout(() => {
        $("#cm-export-success-modal").fadeOut(() => {
          $("#cm-export-success-modal").remove();
        });
      }, 3000);
    },

    /**
     * Show validation errors modal
     */
    showValidationErrorsModal: function (errors) {
      const errorsList = errors.map((error) => `<li>${error}</li>`).join("");

      const modalHtml = `
        <div id="cm-validation-errors-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px; color: #d63638;">Validation Errors</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="margin-bottom: 20px;">
              <p>Please fix the following errors:</p>
              <ul style="margin-left: 20px; color: #d63638;">
                ${errorsList}
              </ul>
            </div>
            <div class="cm-modal-footer" style="text-align: right;">
              <button class="button button-primary cm-modal-close">OK</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-validation-errors-modal").remove();

      // Add new modal
      $("body").append(modalHtml);
    },

    /**
     * Close all modals
     */
    closeAll: function () {
      $(".cm-modal-overlay").remove();
    },

    /**
     * Check if any modal is open
     */
    isModalOpen: function () {
      return $(".cm-modal-overlay").length > 0;
    },
  };
})(jQuery);
