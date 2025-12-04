/**
 * Cookie Manager - Consent Results Module
 * File: assets/js/admin-consent/consent-results.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Consent Results Module
   */
  window.CookieManagerConsentResults = {
    // Reference to main consent object
    consent: null,

    /**
     * Initialize results module
     */
    init: function (consentInstance) {
      this.consent = consentInstance;
      console.log("cm Consent Results: Initialized");
    },

    /**
     * Display Consent Details
     */
    displayConsentDetails: function (detailsHtml) {
      $("#consent-details-content").html(detailsHtml);
      $("#consent-details-modal").show();
    },

    /**
     * Generate Statistics
     */
    generateStatistics: function () {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      this.consent.ajax
        .getConsentStatistics()
        .then(function (statsData) {
          if (self.consent.modals) {
            self.consent.modals.showStatisticsModal(statsData);
          } else {
            self.displayStatistics(statsData);
          }
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to load statistics."
          );
        });
    },

    /**
     * Display Statistics in Page
     */
    displayStatistics: function (statsData) {
      const statsHtml = this.formatStatisticsHTML(statsData);

      // Remove existing stats
      $("#consent-statistics").remove();

      // Add stats to page
      $(".wrap h1").after(`<div id="consent-statistics">${statsHtml}</div>`);
    },

    /**
     * Format Statistics HTML
     */
    formatStatisticsHTML: function (statsData) {
      if (!statsData) {
        return '<div class="notice notice-info"><p>No statistics data available.</p></div>';
      }

      const acceptanceRate =
        statsData.total_records > 0
          ? Math.round(
              (statsData.accepted_consents / statsData.total_records) * 100
            )
          : 0;

      return `
        <div class="consent-statistics-panel" style="
          background: white; border: 1px solid #ccd0d4; border-radius: 4px; 
          padding: 20px; margin: 20px 0; box-shadow: 0 1px 1px rgba(0,0,0,.04);">
          <h2 style="margin-top: 0;">Consent Statistics</h2>
          
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 20px;">
            <div class="stat-box" style="text-align: center; padding: 15px; background: #f9f9f9; border-radius: 4px;">
              <div style="font-size: 28px; font-weight: bold; color: #0073aa;">${
                statsData.total_records || 0
              }</div>
              <div style="color: #666;">Total Records</div>
            </div>
            
            <div class="stat-box" style="text-align: center; padding: 15px; background: #f9f9f9; border-radius: 4px;">
              <div style="font-size: 28px; font-weight: bold; color: #46b450;">${
                statsData.accepted_consents || 0
              }</div>
              <div style="color: #666;">Accepted</div>
            </div>
            
            <div class="stat-box" style="text-align: center; padding: 15px; background: #f9f9f9; border-radius: 4px;">
              <div style="font-size: 28px; font-weight: bold; color: #dc3232;">${
                statsData.rejected_consents || 0
              }</div>
              <div style="color: #666;">Rejected</div>
            </div>
            
            <div class="stat-box" style="text-align: center; padding: 15px; background: #f9f9f9; border-radius: 4px;">
              <div style="font-size: 28px; font-weight: bold; color: #0073aa;">${acceptanceRate}%</div>
              <div style="color: #666;">Acceptance Rate</div>
            </div>
          </div>
          
          ${this.formatCategoryBreakdown(statsData.categories || {})}
          ${this.formatTimelineStats(statsData.timeline || {})}
        </div>
      `;
    },

    /**
     * Format Category Breakdown
     */
    formatCategoryBreakdown: function (categories) {
      if (!categories || Object.keys(categories).length === 0) {
        return "";
      }

      let html = "<h3>Category Breakdown</h3>";
      html +=
        '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">';

      Object.keys(categories).forEach((category) => {
        const data = categories[category];
        const total = (data.accepted || 0) + (data.rejected || 0);
        const acceptanceRate =
          total > 0 ? Math.round((data.accepted / total) * 100) : 0;

        html += `
          <div style="border: 1px solid #ddd; border-radius: 4px; padding: 15px;">
            <h4 style="margin-top: 0; text-transform: capitalize;">${category}</h4>
            <div style="margin: 10px 0;">
              <div style="display: flex; justify-content: space-between;">
                <span>Accepted:</span>
                <strong style="color: #46b450;">${data.accepted || 0}</strong>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>Rejected:</span>
                <strong style="color: #dc3232;">${data.rejected || 0}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; border-top: 1px solid #eee; padding-top: 5px; margin-top: 5px;">
                <span>Rate:</span>
                <strong>${acceptanceRate}%</strong>
              </div>
            </div>
          </div>
        `;
      });

      html += "</div>";
      return html;
    },

    /**
     * Format Timeline Statistics
     */
    formatTimelineStats: function (timeline) {
      if (!timeline || Object.keys(timeline).length === 0) {
        return "";
      }

      let html = "<h3>Recent Activity</h3>";
      html +=
        '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">';

      Object.keys(timeline)
        .slice(-7)
        .forEach((date) => {
          const data = timeline[date];
          html += `
          <div style="text-align: center; padding: 10px; background: #f9f9f9; border-radius: 4px;">
            <div style="font-size: 12px; color: #666;">${this.formatDate(
              date
            )}</div>
            <div style="font-size: 18px; font-weight: bold; color: #0073aa;">${
              data.total || 0
            }</div>
          </div>
        `;
        });

      html += "</div>";
      return html;
    },

    /**
     * Format Date for Display
     */
    formatDate: function (dateString) {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    },

    /**
     * Update Results Count Display
     */
    updateResultsCount: function () {
      const visibleRows = $(".wp-list-table tbody tr:visible").length;
      const totalRows = $(".wp-list-table tbody tr").length;
      const hiddenRows = totalRows - visibleRows;

      let countText = `Showing ${visibleRows} of ${totalRows} records`;
      if (hiddenRows > 0) {
        countText += ` (${hiddenRows} filtered out)`;
      }

      // Remove existing count
      $("#results-count").remove();

      // Add count display
      const countHtml = `<div id="results-count" style="margin: 10px 0; color: #666; font-style: italic;">${countText}</div>`;
      $(".wp-list-table").before(countHtml);
    },

    /**
     * Highlight Search Results
     */
    highlightSearchResults: function (searchTerm) {
      if (!searchTerm.trim()) {
        this.clearHighlights();
        return;
      }

      const term = searchTerm.toLowerCase();

      $(".wp-list-table tbody tr:visible").each(function () {
        const $row = $(this);
        const $cells = $row.find("td");

        $cells.each(function () {
          const $cell = $(this);
          const text = $cell.text();
          const lowerText = text.toLowerCase();

          if (lowerText.includes(term)) {
            const regex = new RegExp(`(${escapeRegExp(searchTerm)})`, "gi");
            const highlightedText = text.replace(
              regex,
              '<mark style="background: #ffffff00;">$1</mark>'
            );
            $cell.html(highlightedText);
          }
        });
      });

      function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
    },

    /**
     * Clear Search Highlights
     */
    clearHighlights: function () {
      $(".wp-list-table tbody tr mark").each(function () {
        const $mark = $(this);
        $mark.replaceWith($mark.text());
      });
    },

    /**
     * Format Consent Details for Display
     */
    formatConsentDetails: function (consentData) {
      if (!consentData) {
        return "<p>No consent data available.</p>";
      }

      return `
        <div class="consent-details">
          <div class="detail-section" style="margin-bottom: 20px;">
            <h4>Basic Information</h4>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">ID:</td>
                <td style="padding: 8px; border-bottom: 1px solid #eee;">${
                  consentData.id || "N/A"
                }</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Date:</td>
                <td style="padding: 8px; border-bottom: 1px solid #eee;">${this.formatFullDate(
                  consentData.created_at
                )}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">IP Address:</td>
                <td style="padding: 8px; border-bottom: 1px solid #eee;">${
                  consentData.ip_address || "N/A"
                }</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">User Agent:</td>
                <td style="padding: 8px; border-bottom: 1px solid #eee; word-break: break-all;">${
                  consentData.user_agent || "N/A"
                }</td>
              </tr>
            </table>
          </div>
          
          <div class="detail-section" style="margin-bottom: 20px;">
            <h4>Consent Choices</h4>
            ${this.formatConsentChoices(consentData.consent_data)}
          </div>
          
          ${
            consentData.page_url
              ? `
          <div class="detail-section">
            <h4>Page Information</h4>
            <p><strong>URL:</strong> <a href="${consentData.page_url}" target="_blank">${consentData.page_url}</a></p>
          </div>
          `
              : ""
          }
        </div>
      `;
    },

    /**
     * Format Consent Choices
     */
    formatConsentChoices: function (consentData) {
      if (!consentData) {
        return "<p>No consent choices recorded.</p>";
      }

      let html =
        '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">';

      if (typeof consentData === "string") {
        try {
          consentData = JSON.parse(consentData);
        } catch (e) {
          return "<p>Invalid consent data format.</p>";
        }
      }

      Object.keys(consentData).forEach((category) => {
        const status = consentData[category];
        const statusColor = status ? "#46b450" : "#dc3232";
        const statusText = status ? "Accepted" : "Rejected";

        html += `
          <div style="border: 1px solid #ddd; border-radius: 4px; padding: 15px; text-align: center;">
            <h5 style="margin-top: 0; text-transform: capitalize;">${category}</h5>
            <div style="color: ${statusColor}; font-weight: bold; font-size: 16px;">${statusText}</div>
          </div>
        `;
      });

      html += "</div>";
      return html;
    },

    /**
     * Format Full Date
     */
    formatFullDate: function (dateString) {
      if (!dateString) return "N/A";

      const date = new Date(dateString);
      return date.toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    },

    /**
     * Generate Compliance Summary
     */
    generateComplianceSummary: function (dateRange = 30) {
      if (!this.consent || !this.consent.ajax) return;

      const self = this;

      this.consent.ajax
        .getConsentStatistics(dateRange)
        .then(function (data) {
          const summary = self.formatComplianceSummary(data, dateRange);
          self.displayComplianceSummary(summary);
        })
        .catch(function (error) {
          self.consent.showNotice(
            "error",
            error.message || "Failed to generate compliance summary."
          );
        });
    },

    /**
     * Format Compliance Summary
     */
    formatComplianceSummary: function (data, dateRange) {
      const totalRecords = data.total_records || 0;
      const acceptedConsents = data.accepted_consents || 0;
      const rejectedConsents = data.rejected_consents || 0;
      const acceptanceRate =
        totalRecords > 0
          ? Math.round((acceptedConsents / totalRecords) * 100)
          : 0;

      return {
        period: `Last ${dateRange} days`,
        totalRecords: totalRecords,
        acceptedConsents: acceptedConsents,
        rejectedConsents: rejectedConsents,
        acceptanceRate: acceptanceRate,
        complianceStatus: this.assessComplianceStatus(data),
        recommendations: this.generateRecommendations(data),
      };
    },

    /**
     * Assess Compliance Status
     */
    assessComplianceStatus: function (data) {
      const issues = [];

      if (data.total_records === 0) {
        issues.push("No consent records found");
      }

      if (
        data.anonymized_records &&
        data.anonymized_records < data.old_records
      ) {
        issues.push("Some old records may need anonymization");
      }

      if (data.retention_violations && data.retention_violations > 0) {
        issues.push("Records exceeding retention period found");
      }

      return {
        status: issues.length === 0 ? "compliant" : "attention_needed",
        issues: issues,
      };
    },

    /**
     * Generate Recommendations
     */
    generateRecommendations: function (data) {
      const recommendations = [];

      if (data.total_records === 0) {
        recommendations.push(
          "Ensure consent banner is properly configured and tracking consents"
        );
      }

      if (data.old_records && data.old_records > 100) {
        recommendations.push(
          "Consider anonymizing or deleting old consent records for GDPR compliance"
        );
      }

      if (data.acceptance_rate && data.acceptance_rate < 30) {
        recommendations.push(
          "Low acceptance rate - consider reviewing banner messaging"
        );
      }

      return recommendations;
    },

    /**
     * Display Compliance Summary
     */
    displayComplianceSummary: function (summary) {
      const statusColor =
        summary.complianceStatus.status === "compliant" ? "#46b450" : "#f56e28";
      const statusText =
        summary.complianceStatus.status === "compliant"
          ? "Compliant"
          : "Needs Attention";

      let html = `
        <div class="compliance-summary" style="
          background: white; border: 1px solid #ccd0d4; border-radius: 4px; 
          padding: 20px; margin: 20px 0; box-shadow: 0 1px 1px rgba(0,0,0,.04);">
          <h2 style="margin-top: 0;">GDPR Compliance Summary</h2>
          
          <div style="display: flex; align-items: center; margin-bottom: 20px;">
            <div style="font-size: 18px; font-weight: bold; color: ${statusColor};">${statusText}</div>
            <div style="margin-left: 15px; color: #666;">${summary.period}</div>
          </div>
          
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="summary-stat">
              <div style="font-size: 24px; font-weight: bold; color: #0073aa;">${summary.totalRecords}</div>
              <div style="color: #666;">Total Records</div>
            </div>
            <div class="summary-stat">
              <div style="font-size: 24px; font-weight: bold; color: #46b450;">${summary.acceptanceRate}%</div>
              <div style="color: #666;">Acceptance Rate</div>
            </div>
          </div>
      `;

      if (summary.complianceStatus.issues.length > 0) {
        html += `
          <div style="margin-bottom: 20px;">
            <h4>Issues Requiring Attention:</h4>
            <ul style="color: #f56e28;">
              ${summary.complianceStatus.issues
                .map((issue) => `<li>${issue}</li>`)
                .join("")}
            </ul>
          </div>
        `;
      }

      if (summary.recommendations.length > 0) {
        html += `
          <div>
            <h4>Recommendations:</h4>
            <ul style="color: #0073aa;">
              ${summary.recommendations
                .map((rec) => `<li>${rec}</li>`)
                .join("")}
            </ul>
          </div>
        `;
      }

      html += "</div>";

      // Remove existing summary
      $(".compliance-summary").remove();

      // Add to page
      $(".wrap h1").after(html);
    },

    /**
     * Export Results as CSV
     */
    exportResultsAsCSV: function (filename = "consent-results") {
      const headers = [];
      const rows = [];

      // Get headers from table
      $(".wp-list-table thead th").each(function () {
        headers.push($(this).text().trim());
      });

      // Get visible rows data
      $(".wp-list-table tbody tr:visible").each(function () {
        const row = [];
        $(this)
          .find("td")
          .each(function () {
            row.push($(this).text().trim());
          });
        rows.push(row);
      });

      // Create CSV content
      let csvContent = headers.join(",") + "\n";
      rows.forEach((row) => {
        csvContent += row.map((cell) => `"${cell}"`).join(",") + "\n";
      });

      // Download CSV
      this.downloadCSV(csvContent, filename);
    },

    /**
     * Download CSV File
     */
    downloadCSV: function (content, filename) {
      const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");

      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename + ".csv");
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    },

    /**
     * Reset All Filters and Views
     */
    resetFiltersAndViews: function () {
      // Clear search highlights
      this.clearHighlights();

      // Show all rows
      $(".wp-list-table tbody tr").show();

      // Reset filter selects
      $("#consent-filter").val("all");
      $("#date-from, #date-to").val("");

      // Update results count
      this.updateResultsCount();

      if (this.consent) {
        this.consent.showNotice("info", "All filters cleared.");
      }
    },
  };
})(jQuery);
