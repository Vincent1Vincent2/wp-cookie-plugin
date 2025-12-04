/**
 * Cookie Manager - Consent Actions Module
 * File: assets/js/admin-consent/consent-actions.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Consent Actions Module
   */
  window.CookieManagerConsentActions = {
    // Reference to main consent object
    consent: null,

    /**
     * Initialize actions module
     */
    init: function (consentInstance) {
      this.consent = consentInstance;
      console.log("cm Consent Actions: Initialized");
    },

    /**
     * Delete Single Consent Log
     */
    deleteSingleLog: function (logId) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      if (!confirm("Are you sure you want to delete this consent record?")) {
        return;
      }

      this.consent.ajax
        .deleteConsentLog(logId)
        .then(function (response) {
          // Remove from UI
          $('[data-log-id="' + logId + '"]').fadeOut(function () {
            $(this).remove();
          });

          self.consent.showNotice(
            "success",
            "Consent record deleted successfully."
          );

          // Update selection if this was selected
          const index = self.consent.selectedLogs.indexOf(logId);
          if (index > -1) {
            self.consent.selectedLogs.splice(index, 1);
            self.consent.updateBulkActionButtons();
          }
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to delete consent record."
          );
        });
    },

    /**
     * Delete Multiple Logs
     */
    deleteMultipleLogs: function (logIds) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      if (logIds.length === 0) {
        this.consent.showNotice("warning", "Please select records to delete.");
        return;
      }

      const confirmMessage = `Are you sure you want to delete ${logIds.length} consent record(s)? This action cannot be undone.`;

      if (!confirm(confirmMessage)) {
        return;
      }

      this.consent.ajax
        .deleteMultipleConsentLogs(logIds)
        .then(function (response) {
          // Remove from UI
          logIds.forEach(function (logId) {
            $('[data-log-id="' + logId + '"]').fadeOut(function () {
              $(this).remove();
            });
          });

          self.consent.showNotice(
            "success",
            `${logIds.length} consent records deleted successfully.`
          );

          // Clear selection
          self.consent.clearSelection();

          // Update results count
          self.consent.updateResultsCount();
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to delete consent records."
          );
        });
    },

    /**
     * Export Selected Logs
     */
    exportSelectedLogs: function (logIds) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      if (logIds.length === 0) {
        this.consent.showNotice("warning", "Please select records to export.");
        return;
      }

      this.consent.showNotice(
        "info",
        `Preparing export for ${logIds.length} records...`
      );

      this.consent.ajax
        .exportSelectedConsentLogs(logIds)
        .then(function (response) {
          self.consent.showNotice("success", "Export completed successfully.");
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to export consent records."
          );
        });
    },

    /**
     * Export Full Consent Log
     */
    exportFullLog: function () {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      this.consent.showNotice("info", "Preparing full consent log export...");

      this.consent.ajax
        .exportFullConsentLog()
        .then(function (response) {
          self.consent.showNotice("success", "Export completed successfully.");
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to export consent log."
          );
        });
    },

    /**
     * Clear Consent Log
     */
    clearConsentLog: function () {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      const confirmMessage =
        "Are you sure you want to clear the entire consent log?\n\nThis will permanently delete ALL consent records and cannot be undone.\n\nThis action is irreversible!";

      if (!confirm(confirmMessage)) {
        return;
      }

      // Double confirmation for such a destructive action
      const doubleConfirm = prompt(
        'Type "DELETE ALL" to confirm you want to permanently delete all consent records:'
      );

      if (doubleConfirm !== "DELETE ALL") {
        this.consent.showNotice("info", "Clear operation cancelled.");
        return;
      }

      this.consent.showLoading("Clearing consent log...");

      this.consent.ajax
        .clearConsentLog()
        .then(function (response) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "success",
            "Consent log cleared successfully. Reloading page..."
          );

          setTimeout(function () {
            location.reload();
          }, 2000);
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to clear consent log."
          );
        });
    },

    /**
     * Import Consent Data
     */
    importConsentData: function (file) {
      if (!this.consent) return;

      const self = this;

      if (!file.type.includes("json") && !file.name.endsWith(".json")) {
        this.consent.showNotice("error", "Please select a valid JSON file.");
        return;
      }

      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const data = JSON.parse(e.target.result);
          self.processImportData(data);
        } catch (error) {
          self.consent.showNotice("error", "Invalid file format.");
        }
      };

      reader.onerror = function () {
        self.consent.showNotice("error", "Failed to read file.");
      };

      reader.readAsText(file);
    },

    /**
     * Process Import Data
     */
    processImportData: function (data) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      // Validate import data
      if (!data.consent_logs || !Array.isArray(data.consent_logs)) {
        this.consent.showNotice("error", "Invalid consent log file format.");
        return;
      }

      const confirmMessage = `Import ${data.consent_logs.length} consent records? This will add to existing records.`;

      if (!confirm(confirmMessage)) {
        return;
      }

      this.consent.showLoading("Importing consent data...");

      this.consent.ajax
        .importConsentData(data)
        .then(function (response) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "success",
            "Consent data imported successfully. Reloading page..."
          );

          setTimeout(function () {
            location.reload();
          }, 2000);
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to import consent data."
          );
        });
    },

    /**
     * Anonymize Old Records
     */
    anonymizeOldRecords: function (daysOld = 365) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      const confirmMessage = `Anonymize consent records older than ${daysOld} days?\n\nThis will remove personal identifiers (IP addresses, user agents) but keep consent choices for compliance.`;

      if (!confirm(confirmMessage)) {
        return;
      }

      this.consent.showLoading("Anonymizing old records...");

      this.consent.ajax
        .anonymizeOldRecords(daysOld)
        .then(function (response) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "success",
            `${response.anonymized_count} records anonymized successfully.`
          );

          setTimeout(function () {
            location.reload();
          }, 1500);
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to anonymize records."
          );
        });
    },

    /**
     * Delete Old Records
     */
    deleteOldRecords: function (daysOld = 730) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      const confirmMessage = `Permanently delete consent records older than ${daysOld} days?\n\nThis action cannot be undone and may affect compliance requirements.`;

      if (!confirm(confirmMessage)) {
        return;
      }

      this.consent.showLoading("Deleting old records...");

      this.consent.ajax
        .deleteOldRecords(daysOld)
        .then(function (response) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "success",
            `${response.deleted_count} old records deleted successfully.`
          );

          setTimeout(function () {
            location.reload();
          }, 1500);
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to delete old records."
          );
        });
    },

    /**
     * Verify Data Integrity
     */
    verifyDataIntegrity: function () {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      this.consent.showLoading("Verifying data integrity...");

      this.consent.ajax
        .verifyDataIntegrity()
        .then(function (response) {
          self.consent.hideLoading();

          if (response.issues && response.issues.length > 0) {
            const issueList = response.issues
              .map((issue) => `• ${issue}`)
              .join("\n");
            self.consent.showNotice(
              "warning",
              `Data integrity check completed with issues:\n${issueList}`
            );
          } else {
            self.consent.showNotice(
              "success",
              "Data integrity check passed - no issues found."
            );
          }
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to verify data integrity."
          );
        });
    },

    /**
     * Generate Compliance Report
     */
    generateComplianceReport: function (startDate, endDate) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      this.consent.showLoading("Generating compliance report...");

      this.consent.ajax
        .generateComplianceReport(startDate, endDate)
        .then(function (response) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "success",
            "Compliance report generated successfully."
          );
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to generate compliance report."
          );
        });
    },

    /**
     * Bulk Update Consent Status
     */
    bulkUpdateConsentStatus: function (logIds, newStatus) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      if (logIds.length === 0) {
        this.consent.showNotice("warning", "Please select records to update.");
        return;
      }

      const confirmMessage = `Update consent status for ${logIds.length} record(s) to "${newStatus}"?`;

      if (!confirm(confirmMessage)) {
        return;
      }

      this.consent.showLoading("Updating consent status...");

      this.consent.ajax
        .bulkUpdateConsentStatus(logIds, newStatus)
        .then(function (response) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "success",
            `${logIds.length} records updated successfully.`
          );

          setTimeout(function () {
            location.reload();
          }, 1500);
        })
        .catch(function (error) {
          self.consent.hideLoading();
          self.consent.showNotice(
            "error",
            error.message || "Failed to update consent status."
          );
        });
    },

    /**
     * Export Filtered Results
     */
    exportFilteredResults: function () {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      // Get currently visible (filtered) row IDs
      const visibleLogIds = [];
      $(".wp-list-table tbody tr:visible").each(function () {
        const logId = $(this).data("log-id");
        if (logId) {
          visibleLogIds.push(logId);
        }
      });

      if (visibleLogIds.length === 0) {
        this.consent.showNotice("warning", "No records match current filter.");
        return;
      }

      this.consent.showNotice(
        "info",
        `Exporting ${visibleLogIds.length} filtered records...`
      );

      this.consent.ajax
        .exportSelectedConsentLogs(visibleLogIds)
        .then(function (response) {
          self.consent.showNotice(
            "success",
            "Filtered results exported successfully."
          );
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to export filtered results."
          );
        });
    },
  };
})(jQuery);
