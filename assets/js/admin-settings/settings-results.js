/**
 * Cookie Manager - Settings Results Module
 * File: assets/js/admin-settings/settings-results.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Settings Results Module
   */
  window.CookieManagerSettingsResults = {
    // Reference to main settings object
    settings: null,
    appended: null,

    /**
     * Initialize results module
     */
    init: function (settingsInstance) {
      this.settings = settingsInstance;
      this.appended = false;
      console.log("cm Settings Results: Initialized");
    },

    /**
     * Update banner preview with proper category filtering
     */
    updatePreview: function (previewState) {
      if (!previewState) {
        previewState = this.settings.previewState;
      }

      const $container = $("#banner-preview-container");

      // Build the exact frontend HTML structure with category filtering
      const bannerHTML = this.buildFrontendHTML(previewState);
      const overlay =
        '<div id="cm-banner-overlay" class="cm-banner-overlay"></div>';

      // Replace the entire banner preview
      $("#banner-preview").replaceWith(bannerHTML);

      if (previewState.banner_style == "modal" && !this.appended) {
        this.appended = true;
        $container.append(overlay);
      } else {
        console.log("not modal");
      }

      // Update container classes for positioning demo
      $container.removeClass(
        "position-top position-bottom position-center style-bar style-box style-modal"
      );
      $container.addClass(
        "position-" +
          previewState.banner_position +
          " style-" +
          previewState.banner_style
      );

      // Update dynamic styles
      this.updatePreviewStyles(previewState);

      // Re-bind events for new elements
      this.bindPreviewEvents();

      // Add visual feedback for update
      this.addUpdateAnimation();

      // Show category status
      this.updateCategoryStatus(previewState);
    },

    /**
     * Update category status display
     */
    updateCategoryStatus: function (previewState) {
      // Remove existing status
      $(".cm-category-status-display").remove();

      // Add category status display
      const enabledCount = previewState.enabled_categories.length;
      const statusText =
        enabledCount +
        " categories enabled: " +
        previewState.enabled_categories.join(", ");

      const $status = $(
        '<div class="cm-category-status-display">' + statusText + "</div>"
      );
      $("#banner-preview-container").append($status);

      // Auto-remove after 3 seconds
      setTimeout(function () {
        $status.fadeOut(function () {
          $status.remove();
        });
      }, 3000);
    },

    /**
     * Build HTML using exact frontend structure with category filtering
     */
    buildFrontendHTML: function (previewState) {
      const position = previewState.banner_position;
      const style = previewState.banner_style;
      const enabledCategories = previewState.enabled_categories || [
        "necessary",
      ];

      // Use EXACT same classes as frontend
      let bannerClass =
        "cm-banner cm-banner-" +
        position +
        " cm-banner-" +
        style +
        " cm-banner-show";

      let html = '<div id="banner-preview" class="' + bannerClass + '">';
      html += '<div class="cm-banner-content">';

      // Banner message - exact same structure as frontend
      html += '<div class="cm-banner-text">';
      html += previewState.banner_text;
      html += "</div>";

      // Buttons - exact same logic as frontend WITH category filtering
      html += '<div class="cm-banner-buttons">';

      if (previewState.consent_type === "accept_all") {
        html +=
          '<button class="cm-btn cm-btn-primary" id="preview-accept-all">';
        html += this.escapeHtml(previewState.accept_all_text);
        html += "</button>";

        this.addPolicyLinks(html, previewState);
      } else if (previewState.consent_type === "necessary_only") {
        html +=
          '<button class="cm-btn cm-btn-primary" id="preview-necessary-only">';
        html += this.escapeHtml(previewState.necessary_only_text);
        html += "</button>";

        // Only show "Accept All" if there are categories beyond necessary
        if (enabledCategories.length > 1) {
          html +=
            '<button class="cm-btn cm-btn-secondary" id="preview-accept-all">';
          html += this.escapeHtml(previewState.accept_all_text);
          html += "</button>";
        }

        this.addPolicyLinks(html, previewState);
      } else if (previewState.consent_type === "custom") {
        // Always show Accept All for custom
        html +=
          '<button class="cm-btn cm-btn-primary" id="preview-accept-all">';
        html += this.escapeHtml(previewState.accept_all_text);
        html += "</button>";

        // Show Necessary Only
        html +=
          '<button class="cm-btn cm-btn-secondary" id="preview-necessary-only">';
        html += this.escapeHtml(previewState.necessary_only_text);
        html += "</button>";

        // Only show Customize if there are categories to customize
        if (enabledCategories.length > 1) {
          html +=
            '<button class="cm-btn cm-btn-secondary" id="preview-customize">';
          html += this.escapeHtml(previewState.customize_text);
          html += "</button>";
        }

        this.addPolicyLinks(html, previewState);
      }

      html += "</div>"; // .cm-banner-buttons
      html += "</div>"; // .cm-banner-content

      return html;
    },

    /**
     * Add policy links to banner HTML
     */
    addPolicyLinks: function (html, previewState) {
      if (
        previewState.privacy_policy_page &&
        !previewState.cookie_policy_page
      ) {
        html += '<div class="cm-banner-buttons">';
        html +=
          '<a href="#" class="cm-btn cm-btn-link" onclick="return false;">';
        html += this.escapeHtml(previewState.privacy_policy_text);
        html += "</a>";
        html += "</div>";
      }
      if (
        previewState.cookie_policy_page &&
        !previewState.privacy_policy_page
      ) {
        html += '<div class="cm-banner-buttons">';
        html +=
          '<a href="#" class="cm-btn cm-btn-link" onclick="return false;">';
        html += this.escapeHtml(previewState.cookie_policy_text);
        html += "</a>";
        html += "</div>";
      }
      if (previewState.privacy_policy_page && previewState.cookie_policy_page) {
        html += '<div class="cm-banner-buttons">';
        html +=
          '<a href="#" class="cm-btn cm-btn-link" onclick="return false;">';
        html += this.escapeHtml(previewState.privacy_policy_text);
        html += "</a>";
        html +=
          '<a href="#" class="cm-btn cm-btn-link" onclick="return false;">';
        html += this.escapeHtml(previewState.cookie_policy_text);
        html += "</a>";
        html += "</div>";
      }

      return html;
    },

    /**
     * Update preview styles dynamically
     */
    updatePreviewStyles: function (previewState) {
      // Remove old style element
      $("#cm-preview-dynamic-styles").remove();

      // Create new style element with current color
      const styles = `
        <style id="cm-preview-dynamic-styles">
          #banner-preview .cm-btn-primary { 
            background-color: ${previewState.primary_color} !important; 
            border-color: ${previewState.primary_color} !important;
          }
          #banner-preview .cm-btn-primary:hover { 
            opacity: 0.9; 
          }
        </style>
      `;

      $("head").append(styles);
    },

    /**
     * Add visual animation on update
     */
    addUpdateAnimation: function () {
      const $banner = $("#banner-preview");
      $banner.addClass("updating");

      setTimeout(function () {
        $banner.removeClass("updating");
      }, 300);
    },

    /**
     * Bind events for preview elements
     */
    bindPreviewEvents: function () {
      // Events are handled by document delegation, so no need to rebind
    },

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml: function (text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },

    /**
     * Show preview in modal
     */
    showPreviewModal: function () {
      if (this.settings && this.settings.modals) {
        this.settings.modals.showBannerPreviewModal();
      }
    },

    /**
     * Generate preview report
     */
    generatePreviewReport: function () {
      if (!this.settings) return null;

      const previewState = this.settings.previewState;

      return {
        consent_type: previewState.consent_type,
        banner_style: previewState.banner_style,
        banner_position: previewState.banner_position,
        enabled_categories: previewState.enabled_categories,
        category_count: previewState.enabled_categories.length,
        has_policy_links: !!(
          previewState.privacy_policy_page || previewState.cookie_policy_page
        ),
        banner_text_length: previewState.banner_text.length,
        button_texts: {
          accept_all: previewState.accept_all_text,
          necessary_only: previewState.necessary_only_text,
          customize: previewState.customize_text,
        },
        primary_color: previewState.primary_color,
        secondary_color: previewState.secondary_color,
        text_color: previewState.text_color,

        generated_at: new Date().toISOString(),
      };
    },

    /**
     * Validate preview settings
     */
    validatePreview: function (previewState) {
      const validation = {
        isValid: true,
        warnings: [],
        errors: [],
      };

      // Check banner text
      if (
        !previewState.banner_text ||
        previewState.banner_text.trim().length === 0
      ) {
        validation.isValid = false;
        validation.errors.push("Banner text is required");
      }

      // Check button texts
      if (
        !previewState.accept_all_text ||
        previewState.accept_all_text.trim().length === 0
      ) {
        validation.isValid = false;
        validation.errors.push("Accept All button text is required");
      }

      // Check categories for custom consent type
      if (
        previewState.consent_type === "custom" &&
        previewState.enabled_categories.length <= 1
      ) {
        validation.warnings.push(
          "Custom consent type with only necessary category may confuse users"
        );
      }

      // Check color contrast (basic check)
      if (
        previewState.primary_color === "#ffffffff" ||
        previewState.primary_color === "#00000000"
      ) {
        validation.warnings.push(
          "Consider using a more accessible button color"
        );
      }

      // Check text length
      if (previewState.banner_text.length > 300) {
        validation.warnings.push(
          "Banner text is quite long - consider shortening for better user experience"
        );
      }

      return validation;
    },

    /**
     * Export preview as image (placeholder)
     */
    exportPreviewImage: function () {
      // This would require html2canvas or similar library
      if (this.settings) {
        this.settings.showNotice(
          "info",
          "Preview image export feature coming soon!"
        );
      }
    },

    /**
     * Compare preview states
     */
    comparePreviewStates: function (state1, state2) {
      const differences = [];

      const keys = [
        "consent_type",
        "banner_position",
        "banner_style",
        "primary_color",
        "secondary_color",
        "text_color",
        "banner_text",
        "accept_all_text",
        "necessary_only_text",
        "customize_text",
      ];

      keys.forEach((key) => {
        if (state1[key] !== state2[key]) {
          differences.push({
            field: key,
            old_value: state1[key],
            new_value: state2[key],
          });
        }
      });

      // Compare arrays
      const categories1 = JSON.stringify(state1.enabled_categories || []);
      const categories2 = JSON.stringify(state2.enabled_categories || []);

      if (categories1 !== categories2) {
        differences.push({
          field: "enabled_categories",
          old_value: state1.enabled_categories,
          new_value: state2.enabled_categories,
        });
      }

      return differences;
    },

    /**
     * Get preview statistics
     */
    getPreviewStats: function () {
      if (!this.settings) return null;

      const previewState = this.settings.previewState;

      return {
        total_buttons: this.countVisibleButtons(previewState),
        text_characters: previewState.banner_text.length,
        enabled_categories: previewState.enabled_categories.length,
        has_close_button: previewState.banner_style === "modal",
        estimated_height: this.estimateBannerHeight(previewState),
        color_contrast_score: this.calculateColorContrast(
          previewState.primary_color
        ),
      };
    },

    /**
     * Count visible buttons in preview
     */
    countVisibleButtons: function (previewState) {
      let count = 0;

      if (previewState.consent_type === "accept_all") {
        count = 1; // Accept All
      } else if (previewState.consent_type === "necessary_only") {
        count = previewState.enabled_categories.length > 1 ? 2 : 1; // Necessary + Accept All (if categories)
      } else if (previewState.consent_type === "custom") {
        count = 2; // Accept All + Necessary
        if (previewState.enabled_categories.length > 1) {
          count++; // Customize
        }
      }

      // Add policy links
      if (previewState.privacy_policy_page) count++;
      if (previewState.cookie_policy_page) count++;

      return count;
    },

    /**
     * Estimate banner height (rough calculation)
     */
    estimateBannerHeight: function (previewState) {
      let height = 60; // Base height

      // Add for text length
      height += Math.ceil(previewState.banner_text.length / 50) * 20;

      // Add for buttons
      const buttonCount = this.countVisibleButtons(previewState);
      if (buttonCount > 3) {
        height += 40; // Extra row
      }

      // Style adjustments
      if (previewState.banner_style === "box") {
        height += 20; // Compact
      } else if (previewState.banner_style === "modal") {
        height += 40; // More padding
      }

      return height;
    },

    /**
     * Calculate basic color contrast score
     */
    calculateColorContrast: function (color) {
      // Basic luminance calculation
      const hex = color.replace("#", "");
      const r = parseInt(hex.substr(0, 2), 16);
      const g = parseInt(hex.substr(2, 2), 16);
      const b = parseInt(hex.substr(4, 2), 16);

      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Return score out of 10
      return Math.round((luminance > 0.5 ? 1 - luminance : luminance) * 10);
    },

    /**
     * Reset preview to defaults
     */
    resetPreview: function () {
      if (!this.settings) return;

      const defaultState = {
        consent_type: "accept_all",
        banner_position: "bottom",
        banner_style: "bar",
        primary_color: "#000000",
        secondary_color: "#ffffff",
        text_color: "#000000",
        banner_text:
          'We use cookies to enhance your browsing experience and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.',
        accept_all_text: "Accept All Cookies",
        necessary_only_text: "Accept Necessary Only",
        customize_text: "Customize Settings",
        close_text: "Close",
        privacy_policy_page: "",
        privacy_policy_text: "Privacy Policy",
        cookie_policy_page: "",
        cookie_policy_text: "Cookie Policy",
        enabled_categories: ["necessary"],
      };

      this.settings.previewState = defaultState;
      this.updatePreview(defaultState);
    },
  };
})(jQuery);
