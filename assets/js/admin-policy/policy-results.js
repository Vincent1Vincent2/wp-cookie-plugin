/**
 * Cookie Manager - Policy Results Module
 * File: assets/js/admin-policy/policy-results.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Policy Results Module
   */
  window.CookieManagerPolicyResults = {
    // Reference to main policy object
    policy: null,

    /**
     * Initialize results module
     */
    init: function (policyInstance) {
      this.policy = policyInstance;
      console.log("cm Policy Results: Initialized");
    },

    /**
     * Refresh Preview
     */
    refreshPreview: function () {
      if (!this.policy) return;

      const content = this.policy.getEditorContent();
      const showCookieList = $("#show-cookie-list").is(":checked");
      const cookieListPosition = $("#cookie-list-position").val();

      let previewContent = content;

      if (showCookieList && cookieListPosition !== "shortcode") {
        this.loadCookieListPreview(function (cookieListHtml) {
          if (cookieListPosition === "top") {
            previewContent = cookieListHtml + "<br><br>" + previewContent;
          } else {
            previewContent = previewContent + "<br><br>" + cookieListHtml;
          }
          $("#policy-preview-content").html(previewContent);
        });
      } else {
        $("#policy-preview-content").html(previewContent);
      }

      this.updatePreviewTimestamp();
    },

    /**
     * Update Preview Timestamp
     */
    updatePreviewTimestamp: function () {
      const now = new Date();
      const timestamp =
        now.toLocaleDateString() + " " + now.toLocaleTimeString();

      $(".cm-preview-actions").find(".preview-timestamp").remove();
      $(".cm-preview-actions").append(
        '<span class="preview-timestamp" style="margin-left: 15px; color: #666; font-style: italic;">Updated: ' +
          timestamp +
          "</span>"
      );
    },

    /**
     * Refresh Cookie List Preview
     */
    refreshCookieListPreview: function () {
      const showCookieList = $("#show-cookie-list").is(":checked");

      if (!showCookieList) {
        $("#cookie-list-live-preview").html(
          '<p style="font-style: italic; color: #666;">Cookie list display is disabled.</p>'
        );
        return;
      }

      this.loadCookieListPreview(function (cookieListHtml) {
        $("#cookie-list-live-preview").html(cookieListHtml);
      });
    },

    /**
     * Load Cookie List Preview
     */
    loadCookieListPreview: function (callback) {
      if (!this.policy || !this.policy.ajax) return;

      this.policy.ajax.loadCookieListPreview(callback);
    },

    /**
     * Format preview content
     */
    formatPreviewContent: function (content, settings) {
      let formattedContent = content;

      // Replace shortcodes with actual content
      formattedContent = this.processShortcodes(formattedContent, settings);

      // Add CSS styling for preview
      formattedContent = this.addPreviewStyling(formattedContent);

      return formattedContent;
    },

    /**
     * Process shortcodes in content
     */
    processShortcodes: function (content, settings) {
      let processedContent = content;

      // Process [cm_last_updated] shortcode
      const lastUpdated = new Date().toLocaleDateString();
      processedContent = processedContent.replace(
        /\[cm_last_updated\]/g,
        `<span class="cm-last-updated">Last updated: ${lastUpdated}</span>`
      );

      // Process [cm_consent_button] shortcode
      processedContent = processedContent.replace(
        /\[cm_consent_button\]/g,
        '<button class="cm-consent-button" style="background: #0073aa; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer;">Manage Cookie Preferences</button>'
      );

      // Process [cm_cookie_list] shortcode
      if (settings && settings.show_cookie_list) {
        this.loadCookieListPreview(function (cookieListHtml) {
          processedContent = processedContent.replace(
            /\[cm_cookie_list\]/g,
            cookieListHtml
          );
        });
      } else {
        processedContent = processedContent.replace(
          /\[cm_cookie_list\]/g,
          '<p style="font-style: italic; color: #666;">[Cookie list would appear here]</p>'
        );
      }

      return processedContent;
    },

    /**
     * Add preview styling
     */
    addPreviewStyling: function (content) {
      const styledContent = `
        <div class="cm-policy-preview" style="
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          line-height: 1.6; color: #333; max-width: none;">
          ${content}
        </div>
        <style>
          .cm-policy-preview h1, .cm-policy-preview h2, .cm-policy-preview h3 {
            color: #23282d; margin: 1.5em 0 0.5em;
          }
          .cm-policy-preview p { margin: 1em 0; }
          .cm-policy-preview ul, .cm-policy-preview ol { margin: 1em 0; padding-left: 2em; }
          .cm-policy-preview li { margin: 0.5em 0; }
          .cm-policy-preview table { border-collapse: collapse; width: 100%; margin: 1em 0; }
          .cm-policy-preview th, .cm-policy-preview td { 
            border: 1px solid #ddd; padding: 8px; text-align: left; 
          }
          .cm-policy-preview th { background-color: #f9f9f9; font-weight: bold; }
          .cm-last-updated { font-style: italic; color: #666; font-size: 0.9em; }
          .cm-consent-button:hover { background: #005a87 !important; }
        </style>
      `;

      return styledContent;
    },

    /**
     * Show preview in modal
     */
    showPreviewModal: function () {
      if (!this.policy) return;

      const content = this.policy.getEditorContent();
      const settings = this.getPolicySettings();
      const formattedContent = this.formatPreviewContent(content, settings);

      if (this.policy.modals) {
        this.policy.modals.showPreviewModal(formattedContent);
      }
    },

    /**
     * Get policy settings for preview
     */
    getPolicySettings: function () {
      return {
        show_cookie_list: $("#show-cookie-list").is(":checked"),
        cookie_list_position: $("#cookie-list-position").val(),
        group_by_category: $("#group-by-category").is(":checked"),
      };
    },

    /**
     * Export preview as HTML
     */
    exportPreviewHTML: function () {
      if (!this.policy) return;

      const content = this.policy.getEditorContent();
      const settings = this.getPolicySettings();
      const formattedContent = this.formatPreviewContent(content, settings);

      const fullHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cookie Policy Preview</title>
</head>
<body>
    ${formattedContent}
</body>
</html>
      `;

      this.downloadHTML(fullHTML, "cookie-policy-preview");
    },

    /**
     * Download HTML content
     */
    downloadHTML: function (content, filename) {
      const blob = new Blob([content], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download =
        filename + "-" + new Date().toISOString().split("T")[0] + ".html";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },

    /**
     * Validate preview content
     */
    validatePreviewContent: function (content) {
      const validation = {
        isValid: true,
        warnings: [],
        errors: [],
      };

      // Check for empty content
      if (!content || content.trim().length === 0) {
        validation.isValid = false;
        validation.errors.push("Policy content is empty");
      }

      // Check for required sections
      const requiredSections = [
        { pattern: /cookie/i, name: "Cookie information" },
        { pattern: /purpose|use/i, name: "Purpose of cookies" },
        { pattern: /contact|email/i, name: "Contact information" },
      ];

      requiredSections.forEach((section) => {
        if (!section.pattern.test(content)) {
          validation.warnings.push(`Consider adding ${section.name}`);
        }
      });

      // Check for shortcodes
      const shortcodePattern = /\[cm_[^\]]+\]/g;
      const shortcodes = content.match(shortcodePattern);
      if (shortcodes) {
        validation.warnings.push(
          `Found ${shortcodes.length} shortcode(s): ${shortcodes.join(", ")}`
        );
      }

      return validation;
    },

    /**
     * Show validation results
     */
    showValidationResults: function (validation) {
      if (!this.policy) return;

      let message = "";
      let type = "success";

      if (!validation.isValid) {
        type = "error";
        message = "Validation failed:\n" + validation.errors.join("\n");
      } else if (validation.warnings.length > 0) {
        type = "warning";
        message =
          "Validation passed with warnings:\n" + validation.warnings.join("\n");
      } else {
        message = "Content validation passed successfully!";
      }

      this.policy.showNotice(type, message);
    },

    /**
     * Generate policy statistics
     */
    generatePolicyStats: function () {
      if (!this.policy) return null;

      const content = this.policy.getEditorContent();
      const plainText = content.replace(/<[^>]*>/g, "");

      return {
        wordCount: plainText.split(/\s+/).filter((word) => word.length > 0)
          .length,
        characterCount: plainText.length,
        characterCountNoSpaces: plainText.replace(/\s/g, "").length,
        htmlSize: content.length,
        shortcodeCount: (content.match(/\[cm_[^\]]+\]/g) || []).length,
        headingCount: (content.match(/<h[1-6][^>]*>/gi) || []).length,
        paragraphCount: (content.match(/<p[^>]*>/gi) || []).length,
        linkCount: (content.match(/<a[^>]*>/gi) || []).length,
      };
    },

    /**
     * Display policy statistics
     */
    displayPolicyStats: function () {
      const stats = this.generatePolicyStats();
      if (!stats) return;

      const statsHtml = `
        <div class="cm-policy-stats">
          <h4>Policy Statistics</h4>
          <table class="widefat">
            <tr><td>Word Count:</td><td>${stats.wordCount}</td></tr>
            <tr><td>Characters:</td><td>${stats.characterCount}</td></tr>
            <tr><td>Characters (no spaces):</td><td>${stats.characterCountNoSpaces}</td></tr>
            <tr><td>HTML Size:</td><td>${stats.htmlSize} bytes</td></tr>
            <tr><td>Shortcodes:</td><td>${stats.shortcodeCount}</td></tr>
            <tr><td>Headings:</td><td>${stats.headingCount}</td></tr>
            <tr><td>Paragraphs:</td><td>${stats.paragraphCount}</td></tr>
            <tr><td>Links:</td><td>${stats.linkCount}</td></tr>
          </table>
        </div>
      `;

      if (this.policy.modals) {
        this.policy.modals.showPreviewModal(statsHtml);
      }
    },
  };
})(jQuery);
