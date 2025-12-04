/**
 * Cookie Manager - Consent Utils Module
 * File: assets/js/admin-consent/consent-utils.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Consent Utils Module
   */
  window.CookieManagerConsentUtils = {
    // Reference to main consent object
    consent: null,

    /**
     * Initialize utils module
     */
    init: function (consentInstance) {
      this.consent = consentInstance;
      console.log("cm Consent Utils: Initialized");
    },

    /**
     * Show Loading Overlay
     */
    showLoading: function (message = "Loading...") {
      if ($("#cm-loading-overlay").length === 0) {
        const overlay = `
          <div id="cm-loading-overlay" style="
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
      }
    },

    /**
     * Hide Loading Overlay
     */
    hideLoading: function () {
      $("#cm-loading-overlay").remove();
    },

    /**
     * Show Admin Notice
     */
    showNotice: function (type, message) {
      // Remove existing notices
      $(".cm-consent-notice").remove();

      const notice = $(
        '<div class="cm-consent-notice notice notice-' +
          type +
          ' is-dismissible">' +
          "<p>" +
          message +
          "</p>" +
          '<button type="button" class="notice-dismiss">' +
          '<span class="screen-reader-text">Dismiss this notice.</span>' +
          "</button>" +
          "</div>"
      );

      $(".cm-settings-footer").append(notice);

      // Auto-dismiss success/info notices
      if (type === "success" || type === "info") {
        setTimeout(function () {
          notice.fadeOut(function () {
            notice.remove();
          });
        }, 5000);
      }

      // Handle dismiss button
      notice.find(".notice-dismiss").on("click", function () {
        notice.fadeOut(function () {
          notice.remove();
        });
      });
    },

    /**
     * Format Date for Display
     */
    formatDate: function (date, format = "full") {
      const d = new Date(date);
      const options = {
        full: {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        },
        short: {
          year: "numeric",
          month: "short",
          day: "numeric",
        },
        time: {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        },
        date_only: {
          year: "numeric",
          month: "short",
          day: "numeric",
        },
      };

      return d.toLocaleString("en-US", options[format] || options.full);
    },

    /**
     * Format Time Ago
     */
    formatTimeAgo: function (date) {
      const now = new Date();
      const past = new Date(date);
      const diffInSeconds = Math.floor((now - past) / 1000);

      if (diffInSeconds < 60) {
        return "Just now";
      }

      const diffInMinutes = Math.floor(diffInSeconds / 60);
      if (diffInMinutes < 60) {
        return `${diffInMinutes} minute${diffInMinutes !== 1 ? "s" : ""} ago`;
      }

      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours !== 1 ? "s" : ""} ago`;
      }

      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 30) {
        return `${diffInDays} day${diffInDays !== 1 ? "s" : ""} ago`;
      }

      const diffInMonths = Math.floor(diffInDays / 30);
      if (diffInMonths < 12) {
        return `${diffInMonths} month${diffInMonths !== 1 ? "s" : ""} ago`;
      }

      const diffInYears = Math.floor(diffInMonths / 12);
      return `${diffInYears} year${diffInYears !== 1 ? "s" : ""} ago`;
    },

    /**
     * Validate Email
     */
    validateEmail: function (email) {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return re.test(email);
    },

    /**
     * Validate IP Address
     */
    validateIPAddress: function (ip) {
      const ipv4Regex =
        /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
      const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
      return ipv4Regex.test(ip) || ipv6Regex.test(ip);
    },

    /**
     * Anonymize IP Address
     */
    anonymizeIP: function (ip) {
      if (!this.validateIPAddress(ip)) {
        return ip; // Return as-is if not a valid IP
      }

      if (ip.includes(".")) {
        // IPv4: Replace last octet with 0
        const parts = ip.split(".");
        parts[3] = "0";
        return parts.join(".");
      } else if (ip.includes(":")) {
        // IPv6: Replace last 4 groups with 0s
        const parts = ip.split(":");
        for (let i = Math.max(0, parts.length - 4); i < parts.length; i++) {
          parts[i] = "0000";
        }
        return parts.join(":");
      }

      return ip;
    },

    /**
     * Sanitize HTML
     */
    sanitizeHTML: function (str) {
      const temp = document.createElement("div");
      temp.textContent = str;
      return temp.innerHTML;
    },

    /**
     * Escape HTML
     */
    escapeHTML: function (str) {
      const div = document.createElement("div");
      div.appendChild(document.createTextNode(str));
      return div.innerHTML;
    },

    /**
     * Generate Random ID
     */
    generateRandomId: function (prefix = "consent") {
      return prefix + "_" + Math.random().toString(36).substr(2, 9);
    },

    /**
     * Copy to Clipboard
     */
    copyToClipboard: function (text) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          this.showNotice("success", "Copied to clipboard!");
        });
      } else {
        // Fallback
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        this.showNotice("success", "Copied to clipboard!");
      }
    },

    /**
     * Debounce Function
     */
    debounce: function (func, wait, immediate) {
      let timeout;
      return function executedFunction() {
        const context = this;
        const args = arguments;
        const later = function () {
          timeout = null;
          if (!immediate) func.apply(context, args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func.apply(context, args);
      };
    },

    /**
     * In-Memory Storage Helper (Replaces localStorage for Claude.ai compatibility)
     */
    storage: {
      data: {},

      set: function (key, value) {
        try {
          this.data["cm_consent_" + key] = JSON.stringify(value);
          return true;
        } catch (e) {
          console.warn("Storage not available:", e);
          return false;
        }
      },

      get: function (key) {
        try {
          const item = this.data["cm_consent_" + key];
          return item ? JSON.parse(item) : null;
        } catch (e) {
          console.warn("Storage not available:", e);
          return null;
        }
      },

      remove: function (key) {
        try {
          delete this.data["cm_consent_" + key];
          return true;
        } catch (e) {
          console.warn("Storage not available:", e);
          return false;
        }
      },

      clear: function () {
        try {
          const keys = Object.keys(this.data).filter((key) =>
            key.startsWith("cm_consent_")
          );
          keys.forEach((key) => delete this.data[key]);
          return true;
        } catch (e) {
          console.warn("Storage not available:", e);
          return false;
        }
      },
    },

    /**
     * Parse Consent Data
     */
    parseConsentData: function (consentString) {
      if (!consentString) return {};

      try {
        return typeof consentString === "string"
          ? JSON.parse(consentString)
          : consentString;
      } catch (e) {
        console.warn("Failed to parse consent data:", e);
        return {};
      }
    },

    /**
     * Format Consent Data for Display
     */
    formatConsentData: function (consentData) {
      const parsed = this.parseConsentData(consentData);
      const categories = Object.keys(parsed);

      if (categories.length === 0) {
        return "No consent data";
      }

      return categories
        .map((category) => {
          const status = parsed[category] ? "Accepted" : "Rejected";
          return `${category}: ${status}`;
        })
        .join(", ");
    },

    /**
     * Get Consent Summary Statistics
     */
    getConsentSummary: function (consentData) {
      const parsed = this.parseConsentData(consentData);
      const categories = Object.keys(parsed);
      const accepted = categories.filter((cat) => parsed[cat]).length;
      const rejected = categories.length - accepted;

      return {
        total: categories.length,
        accepted: accepted,
        rejected: rejected,
        acceptanceRate:
          categories.length > 0
            ? Math.round((accepted / categories.length) * 100)
            : 0,
      };
    },

    /**
     * Validate Consent Record
     */
    validateConsentRecord: function (record) {
      const errors = [];

      if (!record.ip_address) {
        errors.push("IP address is required");
      } else if (!this.validateIPAddress(record.ip_address)) {
        errors.push("Invalid IP address format");
      }

      if (!record.user_agent) {
        errors.push("User agent is required");
      }

      if (!record.consent_data) {
        errors.push("Consent data is required");
      } else {
        try {
          const parsed = this.parseConsentData(record.consent_data);
          if (Object.keys(parsed).length === 0) {
            errors.push("Consent data cannot be empty");
          }
        } catch (e) {
          errors.push("Invalid consent data format");
        }
      }

      if (!record.created_at) {
        errors.push("Created date is required");
      } else if (isNaN(Date.parse(record.created_at))) {
        errors.push("Invalid created date format");
      }

      return {
        isValid: errors.length === 0,
        errors: errors,
      };
    },

    /**
     * Generate Consent Report Data
     */
    generateReportData: function (records) {
      if (!Array.isArray(records) || records.length === 0) {
        return {
          totalRecords: 0,
          dateRange: null,
          categoryStats: {},
          timelineStats: {},
          summary: "No data available",
        };
      }

      const categoryStats = {};
      const timelineStats = {};
      let earliestDate = null;
      let latestDate = null;

      records.forEach((record) => {
        const date = new Date(record.created_at);
        const dateKey = date.toISOString().split("T")[0];

        // Track date range
        if (!earliestDate || date < earliestDate) earliestDate = date;
        if (!latestDate || date > latestDate) latestDate = date;

        // Timeline stats
        if (!timelineStats[dateKey]) {
          timelineStats[dateKey] = { total: 0, accepted: 0, rejected: 0 };
        }
        timelineStats[dateKey].total++;

        // Category stats
        const consentData = this.parseConsentData(record.consent_data);
        Object.keys(consentData).forEach((category) => {
          if (!categoryStats[category]) {
            categoryStats[category] = { accepted: 0, rejected: 0 };
          }

          if (consentData[category]) {
            categoryStats[category].accepted++;
            timelineStats[dateKey].accepted++;
          } else {
            categoryStats[category].rejected++;
            timelineStats[dateKey].rejected++;
          }
        });
      });

      return {
        totalRecords: records.length,
        dateRange: {
          start: earliestDate
            ? this.formatDate(earliestDate, "date_only")
            : null,
          end: latestDate ? this.formatDate(latestDate, "date_only") : null,
        },
        categoryStats: categoryStats,
        timelineStats: timelineStats,
        summary: this.generateSummaryText(records.length, categoryStats),
      };
    },

    /**
     * Generate Summary Text
     */
    generateSummaryText: function (totalRecords, categoryStats) {
      if (totalRecords === 0) {
        return "No consent records found.";
      }

      const categories = Object.keys(categoryStats);
      const totalAccepted = categories.reduce(
        (sum, cat) => sum + categoryStats[cat].accepted,
        0
      );
      const acceptanceRate = Math.round(
        (totalAccepted / (totalRecords * categories.length)) * 100
      );

      return `${totalRecords} consent records with ${acceptanceRate}% average acceptance rate across ${categories.length} categories.`;
    },

    /**
     * Export Data to CSV
     */
    exportToCSV: function (data, filename = "consent-export") {
      if (!Array.isArray(data) || data.length === 0) {
        this.showNotice("warning", "No data to export.");
        return;
      }

      // Get headers from first record
      const headers = Object.keys(data[0]);

      // Create CSV content
      let csvContent = headers.join(",") + "\n";

      data.forEach((record) => {
        const row = headers.map((header) => {
          let value = record[header] || "";
          // Escape quotes and wrap in quotes if contains comma/quote/newline
          if (
            typeof value === "string" &&
            (value.includes(",") || value.includes('"') || value.includes("\n"))
          ) {
            value = '"' + value.replace(/"/g, '""') + '"';
          }
          return value;
        });
        csvContent += row.join(",") + "\n";
      });

      // Download file
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");

      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename + ".csv");
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        this.showNotice("success", "Data exported successfully.");
      } else {
        this.showNotice("error", "Export not supported in this browser.");
      }
    },

    /**
     * Check GDPR Compliance
     */
    checkGDPRCompliance: function (records) {
      const issues = [];
      const recommendations = [];

      if (!Array.isArray(records)) {
        return { issues: ["Invalid data provided"], recommendations: [] };
      }

      // Check for records older than retention period (typically 2-3 years)
      const retentionDate = new Date();
      retentionDate.setFullYear(retentionDate.getFullYear() - 2);

      const oldRecords = records.filter(
        (record) => new Date(record.created_at) < retentionDate
      );

      if (oldRecords.length > 0) {
        issues.push(
          `${oldRecords.length} records exceed 2-year retention period`
        );
        recommendations.push("Consider anonymizing or deleting old records");
      }

      // Check for missing consent data
      const invalidRecords = records.filter((record) => {
        const validation = this.validateConsentRecord(record);
        return !validation.isValid;
      });

      if (invalidRecords.length > 0) {
        issues.push(
          `${invalidRecords.length} records have invalid or missing data`
        );
        recommendations.push("Review and clean up invalid consent records");
      }

      // Check for IP address anonymization
      const unanonymizedIPs = records.filter(
        (record) =>
          record.ip_address && record.ip_address === record.original_ip_address
      );

      if (unanonymizedIPs.length > 0) {
        recommendations.push(
          "Consider anonymizing IP addresses for better privacy protection"
        );
      }

      return {
        compliant: issues.length === 0,
        issues: issues,
        recommendations: recommendations,
        totalRecords: records.length,
        checkedAt: new Date().toISOString(),
      };
    },

    /**
     * Confirm Dialog
     */
    confirm: function (message, onConfirm, onCancel) {
      if (this.consent && this.consent.modals) {
        this.consent.modals.showBulkActionConfirmation(
          "confirm",
          1,
          onConfirm,
          onCancel
        );
      } else {
        // Fallback to native confirm
        if (confirm(message)) {
          if (onConfirm) onConfirm();
        } else {
          if (onCancel) onCancel();
        }
      }
    },

    /**
     * Show Tooltip
     */
    showTooltip: function (element, message, position = "top") {
      const $el = $(element);
      const tooltipId = this.generateRandomId("tooltip");

      const tooltip = $(`
        <div id="${tooltipId}" class="cm-tooltip" style="
          position: absolute; background: #333; color: white; padding: 5px 10px; 
          border-radius: 4px; font-size: 12px; z-index: 1000; max-width: 200px;">
          ${message}
        </div>
      `);

      $("body").append(tooltip);

      const offset = $el.offset();
      const elWidth = $el.outerWidth();
      const elHeight = $el.outerHeight();
      const tooltipWidth = tooltip.outerWidth();
      const tooltipHeight = tooltip.outerHeight();

      let top, left;

      switch (position) {
        case "top":
          top = offset.top - tooltipHeight - 5;
          left = offset.left + elWidth / 2 - tooltipWidth / 2;
          break;
        case "bottom":
          top = offset.top + elHeight + 5;
          left = offset.left + elWidth / 2 - tooltipWidth / 2;
          break;
        case "left":
          top = offset.top + elHeight / 2 - tooltipHeight / 2;
          left = offset.left - tooltipWidth - 5;
          break;
        case "right":
          top = offset.top + elHeight / 2 - tooltipHeight / 2;
          left = offset.left + elWidth + 5;
          break;
      }

      tooltip.css({ top: top, left: left });

      setTimeout(() => {
        tooltip.fadeOut(() => tooltip.remove());
      }, 3000);
    },

    /**
     * Deep Clone Object
     */
    deepClone: function (obj) {
      if (obj === null || typeof obj !== "object") return obj;
      if (obj instanceof Date) return new Date(obj.getTime());
      if (obj instanceof Array) return obj.map((item) => this.deepClone(item));
      if (typeof obj === "object") {
        const clonedObj = {};
        for (const key in obj) {
          if (obj.hasOwnProperty(key)) {
            clonedObj[key] = this.deepClone(obj[key]);
          }
        }
        return clonedObj;
      }
    },

    /**
     * Generate Hash for Record
     */
    generateRecordHash: function (record) {
      const hashData = {
        ip: record.ip_address,
        ua: record.user_agent,
        consent: record.consent_data,
        timestamp: Math.floor(new Date(record.created_at).getTime() / 1000),
      };

      return btoa(JSON.stringify(hashData))
        .replace(/[^a-zA-Z0-9]/g, "")
        .substr(0, 16);
    },

    /**
     * Check for Duplicate Records
     */
    findDuplicateRecords: function (records) {
      const hashes = new Map();
      const duplicates = [];

      records.forEach((record, index) => {
        const hash = this.generateRecordHash(record);

        if (hashes.has(hash)) {
          duplicates.push({
            original: hashes.get(hash),
            duplicate: { index: index, record: record },
          });
        } else {
          hashes.set(hash, { index: index, record: record });
        }
      });

      return duplicates;
    },
  };
})(jQuery);
