/**
 * Cookie Manager - Consent Modals Module
 * File: assets/js/admin-consent/consent-modals.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Consent Modals Module
   */
  window.CookieManagerConsentModals = {
    // Reference to main consent object
    consent: null,

    /**
     * Initialize modals module
     */
    init: function (consentInstance) {
      this.consent = consentInstance;
      this.bindEvents();
      console.log("cm Consent Modals: Initialized");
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
     * Show consent details modal
     */
    showConsentDetailsModal: function (detailsHtml) {
      const modalHtml = `
        <div id="cm-consent-details-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 800px; max-height: 90%; height: 600px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Consent Record Details</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              <div id="consent-details-content">
                ${detailsHtml}
              </div>
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="button button-secondary cm-modal-close">Close</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-consent-details-modal").remove();

      // Add new modal
      $("body").append(modalHtml);
    },

    /**
     * Show bulk action confirmation modal
     */
    showBulkActionConfirmation: function (
      action,
      selectedCount,
      onConfirm,
      onCancel
    ) {
      let title, message, confirmButtonText, confirmButtonClass;

      switch (action) {
        case "delete":
          title = "Confirm Bulk Delete";
          message = `Are you sure you want to delete ${selectedCount} consent record(s)? This action cannot be undone.`;
          confirmButtonText = "Delete Records";
          confirmButtonClass = "button-primary";
          break;
        case "export":
          title = "Confirm Bulk Export";
          message = `Export ${selectedCount} consent record(s) to a file?`;
          confirmButtonText = "Export Records";
          confirmButtonClass = "button-primary";
          break;
        case "anonymize":
          title = "Confirm Bulk Anonymize";
          message = `Anonymize ${selectedCount} consent record(s)? This will remove personal identifiers but keep consent choices.`;
          confirmButtonText = "Anonymize Records";
          confirmButtonClass = "button-primary";
          break;
        default:
          title = "Confirm Action";
          message = `Perform action on ${selectedCount} selected record(s)?`;
          confirmButtonText = "Confirm";
          confirmButtonClass = "button-primary";
      }

      const modalHtml = `
        <div id="cm-bulk-confirmation-modal" class="cm-modal-overlay" style="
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
              <button id="cm-modal-confirm" class="button ${confirmButtonClass}">${confirmButtonText}</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-bulk-confirmation-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Bind events
      $("#cm-modal-confirm").on("click", function () {
        $("#cm-bulk-confirmation-modal").remove();
        if (onConfirm) onConfirm();
      });

      $("#cm-modal-cancel, .cm-modal-close").on("click", function () {
        $("#cm-bulk-confirmation-modal").remove();
        if (onCancel) onCancel();
      });
    },

    /**
     * Show data management modal
     */
    showDataManagementModal: function () {
      const modalHtml = `
        <div id="cm-data-management-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 600px; max-height: 90%;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Data Management Tools</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              <div class="data-management-tools">
                <div class="tool-section" style="margin-bottom: 25px;">
                  <h4>Cleanup Tools</h4>
                  <div style="margin-bottom: 15px;">
                    <label>Delete records older than: 
                      <select id="delete-days-old" style="margin-left: 10px;">
                        <option value="365">1 year</option>
                        <option value="730" selected>2 years</option>
                        <option value="1095">3 years</option>
                        <option value="1825">5 years</option>
                      </select>
                    </label>
                    <button id="delete-old-records" class="button button-secondary" style="margin-left: 10px;">Delete Old Records</button>
                  </div>
                  <div style="margin-bottom: 15px;">
                    <label>Anonymize records older than: 
                      <select id="anonymize-days-old" style="margin-left: 10px;">
                        <option value="365" selected>1 year</option>
                        <option value="730">2 years</option>
                        <option value="1095">3 years</option>
                      </select>
                    </label>
                    <button id="anonymize-old-records" class="button button-secondary" style="margin-left: 10px;">Anonymize Records</button>
                  </div>
                </div>
                
                <div class="tool-section" style="margin-bottom: 25px;">
                  <h4>Data Integrity</h4>
                  <button id="verify-data-integrity" class="button button-secondary">Verify Data Integrity</button>
                  <p style="font-size: 12px; color: #666; margin-top: 5px;">Check for corruption or inconsistencies in consent data.</p>
                </div>
                
                <div class="tool-section" style="margin-bottom: 25px;">
                  <h4>Compliance Reports</h4>
                  <div style="margin-bottom: 10px;">
                    <label>Date Range: 
                      <input type="date" id="report-start-date" style="margin: 0 5px;">
                      to
                      <input type="date" id="report-end-date" style="margin: 0 5px;">
                    </label>
                  </div>
                  <button id="generate-compliance-report" class="button button-secondary">Generate GDPR Report</button>
                </div>
                
                <div class="tool-section">
                  <h4>Data Import/Export</h4>
                  <input type="file" id="import-consent-file" accept=".json" style="display: none;">
                  <button id="import-consent-data" class="button button-secondary">Import Data</button>
                  <button id="export-all-data" class="button button-secondary" style="margin-left: 10px;">Export All Data</button>
                </div>
              </div>
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="button button-secondary cm-modal-close">Close</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-data-management-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Set default dates (last 30 days)
      const today = new Date();
      const thirtyDaysAgo = new Date(
        today.getTime() - 30 * 24 * 60 * 60 * 1000
      );

      $("#report-end-date").val(today.toISOString().split("T")[0]);
      $("#report-start-date").val(thirtyDaysAgo.toISOString().split("T")[0]);

      // Bind tool events
      this.bindDataManagementEvents();
    },

    /**
     * Bind data management tool events
     */
    bindDataManagementEvents: function () {
      const self = this;

      $("#delete-old-records").on("click", function () {
        const daysOld = $("#delete-days-old").val();
        if (self.consent && self.consent.actions) {
          self.consent.actions.deleteOldRecords(parseInt(daysOld));
        }
      });

      $("#anonymize-old-records").on("click", function () {
        const daysOld = $("#anonymize-days-old").val();
        if (self.consent && self.consent.actions) {
          self.consent.actions.anonymizeOldRecords(parseInt(daysOld));
        }
      });

      $("#verify-data-integrity").on("click", function () {
        if (self.consent && self.consent.actions) {
          self.consent.actions.verifyDataIntegrity();
        }
      });

      $("#generate-compliance-report").on("click", function () {
        const startDate = $("#report-start-date").val();
        const endDate = $("#report-end-date").val();

        if (!startDate || !endDate) {
          alert("Please select both start and end dates.");
          return;
        }

        if (self.consent && self.consent.actions) {
          self.consent.actions.generateComplianceReport(startDate, endDate);
        }
      });

      $("#import-consent-data").on("click", function () {
        $("#import-consent-file").click();
      });

      $("#import-consent-file").on("change", function () {
        const file = this.files[0];
        if (file && self.consent && self.consent.actions) {
          self.consent.actions.importConsentData(file);
        }
      });

      $("#export-all-data").on("click", function () {
        if (self.consent && self.consent.actions) {
          self.consent.actions.exportFullLog();
        }
      });
    },

    /**
     * Show statistics modal
     */
    showStatisticsModal: function (statsData) {
      const modalHtml = `
        <div id="cm-statistics-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 700px; max-height: 90%;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Consent Statistics</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              <div id="statistics-content">
                ${this.generateStatisticsHTML(statsData)}
              </div>
            </div>
            <div class="cm-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button id="export-statistics" class="button button-secondary" style="margin-right: 10px;">Export Statistics</button>
              <button class="button button-secondary cm-modal-close">Close</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-statistics-modal").remove();

      // Add new modal
      $("body").append(modalHtml);

      // Bind export statistics event
      const self = this;
      $("#export-statistics").on("click", function () {
        if (self.consent && self.consent.ajax) {
          self.consent.ajax.exportConsentReport("statistics", 30);
        }
      });
    },

    /**
     * Generate statistics HTML
     */
    generateStatisticsHTML: function (statsData) {
      if (!statsData) {
        return "<p>No statistics data available.</p>";
      }

      return `
        <div class="statistics-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px;">
            <h4>Total Records</h4>
            <p style="font-size: 24px; font-weight: bold; color: #0073aa;">${
              statsData.total_records || 0
            }</p>
          </div>
          <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px;">
            <h4>Accepted Consents</h4>
            <p style="font-size: 24px; font-weight: bold; color: #46b450;">${
              statsData.accepted_consents || 0
            }</p>
          </div>
          <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px;">
            <h4>Rejected Consents</h4>
            <p style="font-size: 24px; font-weight: bold; color: #dc3232;">${
              statsData.rejected_consents || 0
            }</p>
          </div>
          <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px;">
            <h4>This Month</h4>
            <p style="font-size: 24px; font-weight: bold; color: #0073aa;">${
              statsData.current_month || 0
            }</p>
          </div>
        </div>
        <div style="margin-top: 20px;">
          <h4>Category Breakdown</h4>
          <div class="category-stats">
            ${this.generateCategoryStatsHTML(statsData.categories || {})}
          </div>
        </div>
      `;
    },

    /**
     * Generate category statistics HTML
     */
    generateCategoryStatsHTML: function (categories) {
      let html =
        '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px;">';

      Object.keys(categories).forEach((category) => {
        html += `
          <div style="padding: 10px; background: #f9f9f9; border-radius: 3px;">
            <strong>${category}</strong><br>
            Accepted: ${categories[category].accepted || 0}<br>
            Rejected: ${categories[category].rejected || 0}
          </div>
        `;
      });

      html += "</div>";
      return html;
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
     * Show error modal
     */
    showErrorModal: function (title, message) {
      const modalHtml = `
        <div id="cm-error-modal" class="cm-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px; color: #d63638;">${title}</h3>
              <button class="cm-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-modal-body" style="margin-bottom: 20px;">
              <p>${message}</p>
            </div>
            <div class="cm-modal-footer" style="text-align: right;">
              <button class="button button-primary cm-modal-close">OK</button>
            </div>
          </div>
        </div>
      `;

      // Remove existing modal
      $("#cm-error-modal").remove();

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
