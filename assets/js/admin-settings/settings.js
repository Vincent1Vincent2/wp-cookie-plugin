/**
 * Cookie Manager - Main Settings Coordinator (WYSIWYG Enhanced)
 * File: assets/js/admin-settings/settings.js
 * Version: 2.2
 */

(function ($) {
  "use strict";

  // Initialize when document is ready
  $(document).ready(function () {
    if (CookieManagerAdminSettings.isSettingsPage()) {
      CookieManagerAdminSettings.init();
    }
  });

  /**
   * Main Settings Management Object
   */
  window.CookieManagerAdminSettings = {
    // Core state variables
    settings: {},
    previewUpdateTimeout: null,
    editorReady: false,

    // Preview state to track changes
    previewState: {
      consent_type: "accept_all",
      banner_position: "bottom",
      banner_style: "bar",
      primary_color: "#000000",
      secondary_color: "#ffffff",
      text_color: "#000000",
      banner_text: "",
      accept_all_text: "",
      necessary_only_text: "",
      customize_text: "",
      close_text: "",
      privacy_policy_page: "",
      privacy_policy_text: "",
      cookie_policy_page: "",
      cookie_policy_text: "",
      enabled_categories: [],
    },

    // Module references
    actions: null,
    ajax: null,
    modals: null,
    progress: null,
    results: null,
    utils: null,

    /**
     * Check if we're on the settings page
     */
    isSettingsPage: function () {
      return $("#cm-settings-form").length > 0;
    },

    /**
     * Initialize all settings functionality
     */
    init: function () {
      console.log("cm Settings: Initializing...");

      // Initialize settings from multiple sources
      this.initSettings();

      // Initialize modules
      this.initModules();

      // Initialize WYSIWYG editor monitoring
      this.initWysiwygEditor();

      // Initialize core components
      this.initConsentTypeHandler();
      this.initCategoryFiltering();
      this.initColorPicker();
      this.initPreview();
      this.initFormSubmission();
      this.initCharacterCounter();
      this.initRealTimePreview();
      this.initAdvancedSettings();

      // Initialize preview state
      this.updatePreviewState();

      // Trigger initial preview update
      this.updatePreview();

      console.log("Cookie Manager Settings with WYSIWYG initialized");
    },

    /**
     * Initialize WYSIWYG editor monitoring
     */
    initWysiwygEditor: function () {
      const self = this;

      // Check if TinyMCE is available
      if (typeof tinymce !== "undefined") {
        // Wait for TinyMCE to be ready
        tinymce.on("AddEditor", function (e) {
          if (e.editor.id === "banner-text") {
            self.setupEditorListeners(e.editor);
          }
        });

        // If editor already exists
        if (tinymce.get("banner-text")) {
          this.setupEditorListeners(tinymce.get("banner-text"));
        }
      }

      // Fallback: monitor textarea directly
      setTimeout(function () {
        self.setupTextareaFallback();
      }, 1000);
    },

    /**
     * Setup TinyMCE editor listeners
     */
    setupEditorListeners: function (editor) {
      const self = this;
      this.editorReady = true;

      console.log("TinyMCE editor ready for banner text");

      // Listen for content changes
      editor.on("input change keyup", function () {
        self.updateCharacterCount();
        clearTimeout(self.previewUpdateTimeout);
        self.previewUpdateTimeout = setTimeout(function () {
          if (self.updatePreviewState()) {
            self.updatePreview();
          }
        }, 300);
      });

      // Initial character count
      editor.on("init", function () {
        self.updateCharacterCount();
      });
    },

    /**
     * Setup textarea fallback monitoring
     */
    setupTextareaFallback: function () {
      const self = this;
      const $textarea = $("#banner-text");

      if ($textarea.length && !this.editorReady) {
        console.log("Using textarea fallback for banner text");

        $textarea.on("input change keyup", function () {
          self.updateCharacterCount();
          clearTimeout(self.previewUpdateTimeout);
          self.previewUpdateTimeout = setTimeout(function () {
            if (self.updatePreviewState()) {
              self.updatePreview();
            }
          }, 300);
        });

        // Initial character count
        this.updateCharacterCount();
      }
    },

    /**
     * Get banner text content from editor or textarea
     */
    getBannerTextContent: function () {
      // Try TinyMCE first
      if (typeof tinymce !== "undefined") {
        const editor = tinymce.get("banner-text");
        if (editor) {
          return editor.getContent();
        }
      }

      // Fallback to textarea
      const $textarea = $("#banner-text");
      if ($textarea.length) {
        return $textarea.val();
      }

      return "";
    },

    /**
     * Get plain text from banner content (for character counting)
     */
    getBannerTextPlain: function () {
      const content = this.getBannerTextContent();

      // Create a temporary div to strip HTML
      const tempDiv = $("<div>").html(content);
      return tempDiv.text();
    },

    /**
     * Update character counter for WYSIWYG content
     */
    updateCharacterCount: function () {
      const $charCount = $(".cm-char-count .current");
      const $charWarning = $(".cm-char-warning");
      const maxChars = 500;

      if ($charCount.length) {
        const plainText = this.getBannerTextPlain();
        const current = plainText.length;

        $charCount.text(current);

        // Visual feedback for character limits
        if (current > maxChars) {
          $charCount.addClass("error");
          $charWarning.show();
        } else if (current > maxChars * 0.9) {
          $charCount.addClass("warning").removeClass("error");
          $charWarning.hide();
        } else {
          $charCount.removeClass("warning error");
          $charWarning.hide();
        }
      }
    },

    /**
     * Initialize settings from available sources
     */
    initSettings: function () {
      // Start with localized cmAdminSettings if available
      if (typeof window.cmAdminSettings !== "undefined") {
        this.settings = Object.assign({}, window.cmAdminSettings);
        console.log("Settings loaded from cmAdminSettings:", this.settings);
      }

      // Fallback to cmAdminSettings if available
      if (
        Object.keys(this.settings).length === 0 &&
        typeof window.cmAdminSettings !== "undefined"
      ) {
        this.settings = Object.assign({}, window.cmAdminSettings);
        console.log("Settings loaded from cmAdminSettings:", this.settings);
      }

      // Fallback to cm_ajax if available
      if (
        Object.keys(this.settings).length === 0 &&
        typeof window.cm_ajax !== "undefined"
      ) {
        this.settings = {
          ajaxUrl: window.cm_ajax.ajax_url,
          nonce: window.cm_ajax.nonce,
          adminUrl: window.cm_ajax.admin_url,
        };
        console.log("Settings loaded from cm_ajax:", this.settings);
      }

      // Ensure we have minimum required settings
      if (!this.settings.ajaxUrl) {
        this.settings.ajaxUrl = window.ajaxurl || "/wp-admin/admin-ajax.php";
      }

      if (!this.settings.nonce) {
        // Try to get nonce from form field
        const formNonce = $('input[name="cm_settings_nonce"]').val();
        if (formNonce) {
          this.settings.nonce = formNonce;
        }
      }

      console.log("Final settings object:", this.settings);
    },

    /**
     * Initialize all settings modules
     */
    initModules: function () {
      if (typeof CookieManagerSettingsActions !== "undefined") {
        this.actions = CookieManagerSettingsActions;
        this.actions.init(this);
      }

      if (typeof CookieManagerSettingsAjax !== "undefined") {
        this.ajax = CookieManagerSettingsAjax;
        this.ajax.init(this);
      }

      if (typeof CookieManagerSettingsModals !== "undefined") {
        this.modals = CookieManagerSettingsModals;
        this.modals.init(this);
      }

      if (typeof CookieManagerSettingsProgress !== "undefined") {
        this.progress = CookieManagerSettingsProgress;
        this.progress.init(this);
      }

      if (typeof CookieManagerSettingsResults !== "undefined") {
        this.results = CookieManagerSettingsResults;
        this.results.init(this);
      }

      if (typeof CookieManagerSettingsUtils !== "undefined") {
        this.utils = CookieManagerSettingsUtils;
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
     * Initialize category filtering functionality
     */
    initCategoryFiltering: function () {
      const self = this;

      // Handle category checkbox changes
      $('input[name="enabled_categories[]"]').on("change", function () {
        const category = $(this).val();
        const isChecked = $(this).is(":checked");

        console.log("Category changed:", category, isChecked);

        // Update preview state and refresh preview
        self.updatePreviewState();
        self.updatePreview();

        // Show visual feedback
        self.showCategoryFeedback(category, isChecked);
      });

      // Handle consent type changes that affect category display
      $("#consent-type").on("change", function () {
        self.updateCategoryVisibility();
      });

      // Initial category visibility update
      this.updateCategoryVisibility();
    },

    /**
     * Update category visibility based on consent type
     */
    updateCategoryVisibility: function () {
      const consentType = $("#consent-type").val();
      const $customOptions = $("#custom-consent-options");

      if (consentType === "custom") {
        $customOptions.slideDown(300);
        this.showCategoryInfo(
          "Categories are used for custom consent options."
        );
      } else {
        $customOptions.slideUp(300);
        if (consentType === "accept_all") {
          this.showCategoryInfo(
            'All enabled categories will be accepted when user clicks "Accept All".'
          );
        } else if (consentType === "necessary_only") {
          this.showCategoryInfo(
            "Only necessary cookies will be accepted by default."
          );
        }
      }
    },

    /**
     * Show category information message
     */
    showCategoryInfo: function (message) {
      // Remove existing info
      $(".cm-category-info").remove();

      // Add new info message
      const $info = $(
        '<div class="cm-category-info notice notice-info inline"><p>' +
          message +
          "</p></div>"
      );
      $("#custom-consent-options").after($info);

      // Auto-remove after 5 seconds
      setTimeout(function () {
        $info.fadeOut(function () {
          $info.remove();
        });
      }, 5000);
    },

    /**
     * Show visual feedback for category changes
     */
    showCategoryFeedback: function (category, isEnabled) {
      const message = isEnabled
        ? 'Category "' + this.getCategoryName(category) + '" enabled'
        : 'Category "' + this.getCategoryName(category) + '" disabled';

      this.showPreviewMessage(message);
    },

    /**
     * Get category display name
     */
    getCategoryName: function (category) {
      const names = {
        necessary: "Necessary",
        functional: "Functional",
        analytics: "Analytics",
        marketing: "Marketing",
        other: "Other",
      };
      return names[category] || category;
    },

    /**
     * Initialize real-time preview updates
     */
    initRealTimePreview: function () {
      const self = this;

      // Watch all form changes for real-time updates (excluding the editor)
      $("#cm-settings-form").on(
        "input change",
        "input:not(#banner-text), select, textarea:not(#banner-text)",
        function () {
          // Small delay to prevent too frequent updates
          clearTimeout(self.previewUpdateTimeout);
          self.previewUpdateTimeout = setTimeout(function () {
            if (self.updatePreviewState()) {
              self.updatePreview();
            }
          }, 150);
        }
      );

      // Watch checkbox changes specifically (including categories)
      $("#cm-settings-form").on(
        "change",
        'input[type="checkbox"]',
        function () {
          if (self.updatePreviewState()) {
            self.updatePreview();
          }
        }
      );
    },

    /**
     * Update preview state from form values
     */
    updatePreviewState: function () {
      const newState = {
        consent_type: $("#consent-type").val() || "accept_all",
        banner_position: $("#banner-position").val() || "bottom",
        banner_style: $("#banner-style").val() || "bar",
        primary_color: $("#primary-color").val() || "#000000",
        secondary_color: $("#secondary-color").val() || "#ffffff",
        text_color: $("#text-color").val() || "#000000",
        banner_text:
          this.getBannerTextContent() ||
          'We use cookies to enhance your browsing experience and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.',
        accept_all_text: $("#accept-all-text").val() || "Accept All Cookies",
        necessary_only_text:
          $("#necessary-only-text").val() || "Accept Necessary Only",
        customize_text: $("#customize-text").val() || "Customize Settings",
        close_text: $("#close-text").val() || "Close",
        privacy_policy_page: $("#privacy-policy-page").val(),
        privacy_policy_text:
          $("#privacy-policy-text").val() || "Privacy Policy",
        cookie_policy_page: $("#cookie-policy-page").val(),
        cookie_policy_text: $("#cookie-policy-text").val() || "Cookie Policy",
        enabled_categories: this.getSelectedCategories(),
      };

      // Check if state actually changed
      const stateChanged =
        JSON.stringify(this.previewState) !== JSON.stringify(newState);

      if (stateChanged) {
        this.previewState = newState;
        console.log("Preview state updated:", this.previewState);
        return true;
      }

      return false;
    },

    /**
     * Get selected categories (properly)
     */
    getSelectedCategories: function () {
      const categories = ["necessary"]; // Always include necessary

      $('input[name="enabled_categories[]"]:checked').each(function () {
        const category = $(this).val();
        if (category !== "necessary" && categories.indexOf(category) === -1) {
          categories.push(category);
        }
      });

      console.log("Selected categories:", categories);
      return categories;
    },

    /**
     * Initialize consent type change handler
     */
    initConsentTypeHandler: function () {
      const self = this;

      $("#consent-type").on("change", function () {
        const consentType = $(this).val();
        const customOptions = $("#custom-consent-options");

        if (consentType === "custom") {
          customOptions.slideDown(300);
        } else {
          customOptions.slideUp(300);
        }

        self.updatePreviewState();
        self.updatePreview();
        self.updateCategoryVisibility();
      });

      // Trigger initial state
      $("#consent-type").trigger("change");
    },

    /**
     * Initialize color picker functionality
     */
    initColorPicker: function () {
      const self = this;

      $("#primary-color").on("change input", function () {
        const color = $(this).val();
        $(".cm-color-text").val(color);
        self.updatePreviewState();
        self.updatePreview();
      });

      // Sync text input with color picker
      $(".cm-color-text").on("input", function () {
        const color = $(this).val();
        if (/^#[0-9A-F]{6}$/i.test(color)) {
          $("#primary-color").val(color);
          self.updatePreviewState();
          self.updatePreview();
        }
      });

      // Secondary color
      $("#secondary-color").on("change input", function () {
        const color = $(this).val();
        $(".cm-secondary-color-text").val(color);
        self.updatePreviewState();
        self.updatePreview();
      });

      // Text color
      $("#text-color").on("change input", function () {
        const color = $(this).val();
        $(".cm-text-color-text").val(color);
        self.updatePreviewState();
        self.updatePreview();
      });
    },

    /**
     * Initialize character counter
     */
    initCharacterCounter: function () {
      // Character counting is now handled in the WYSIWYG setup
      // This is kept for compatibility
      this.updateCharacterCount();
    },

    /**
     * Initialize live preview functionality
     */
    initPreview: function () {
      const self = this;

      // Banner style and position handlers
      $("#banner-position, #banner-style").on("change", function () {
        self.updatePreviewState();
        self.updatePreview();
      });

      // Policy page selection handlers
      $("#privacy-policy-page, #cookie-policy-page").on("change", function () {
        self.validatePolicyPages();
        self.updatePreviewState();
        self.updatePreview();
      });

      // Initialize banner preview functionality
      this.initBannerPreview();
    },

    /**
     * Initialize banner preview functionality
     */
    initBannerPreview: function () {
      const self = this;

      // Refresh preview button
      $("#refresh-preview").on("click", function () {
        self.updatePreviewState();
        self.updatePreview();
        self.showPreviewMessage("Preview refreshed!");
      });

      // Mobile view toggle
      $("#preview-mobile").on("change", function () {
        const $container = $("#banner-preview-container");
        if ($(this).is(":checked")) {
          $container.addClass("mobile-preview");
        } else {
          $container.removeClass("mobile-preview");
        }
      });

      // Make preview buttons interactive
      $(document).on("click", "#preview-accept-all", function (e) {
        e.preventDefault();
        self.showPreviewMessage("✓ Accept All clicked!");
      });

      $(document).on("click", "#preview-necessary-only", function (e) {
        e.preventDefault();
        self.showPreviewMessage("✓ Necessary Only clicked!");
      });

      $(document).on("click", "#preview-customize", function (e) {
        e.preventDefault();
        self.showPreviewMessage("✓ Customize clicked!");
      });

      $(document).on("click", "#preview-close", function (e) {
        e.preventDefault();
        self.showPreviewMessage("✓ Close clicked!");
      });

      // Test banner on frontend
      $("#test-banner").on("click", function () {
        self.testBannerOnFrontend();
      });
    },

    /**
     * Initialize form submission
     */
    initFormSubmission: function () {
      const self = this;

      $("#cm-settings-form").on("submit", function (e) {
        e.preventDefault();

        if (self.validateForm()) {
          if (self.actions) {
            self.actions.saveSettings();
          }
        }
      });

      // Add confirmation for significant changes
      $("#script-blocking, #geolocation-eu").on("change", function () {
        if ($(this).is(":checked")) {
          const message =
            $(this).attr("id") === "script-blocking"
              ? "Enabling script blocking may affect site functionality. Are you sure?"
              : "EU-only mode requires geolocation services. Continue?";

          if (!confirm(message)) {
            $(this).prop("checked", false);
          }
        }
      });

      // Settings actions
      $("#reset-settings").on("click", function () {
        if (self.actions) {
          self.actions.resetSettings();
        }
      });

      $("#export-settings").on("click", function () {
        if (self.actions) {
          self.actions.exportSettings();
        }
      });

      $("#import-settings").on("click", function () {
        $("#import-settings-file").click();
      });

      $("#import-settings-file").on("change", function () {
        const file = this.files[0];
        if (file && self.actions) {
          self.actions.importSettings(file);
        }
      });
    },

    /**
     * Initialize advanced settings
     */
    initAdvancedSettings: function () {
      // Scan frequency handler
      $("#scan-frequency").on("change", function () {
        const frequency = $(this).val();
        const $autoScanOptions = $(".auto-scan-options");

        if (frequency === "manual") {
          $autoScanOptions.slideUp();
        } else {
          $autoScanOptions.slideDown();
        }
      });

      // Auto scan enable/disable
      $("#auto-scan-enabled").on("change", function () {
        const enabled = $(this).is(":checked");
        const $autoScanOptions = $(".auto-scan-options");

        if (enabled) {
          $autoScanOptions.slideDown();
          $("#scan-frequency").prop("disabled", false);
          $('input[name="scan_pages[]"]').prop("disabled", false);
        } else {
          $autoScanOptions.slideUp();
          $("#scan-frequency").prop("disabled", true);
          $('input[name="scan_pages[]"]').prop("disabled", true);
        }
      });

      // Trigger initial states
      $("#scan-frequency").trigger("change");
      $("#auto-scan-enabled").trigger("change");
    },

    /**
     * Update banner preview with proper category filtering
     */
    updatePreview: function () {
      if (this.results) {
        this.results.updatePreview(this.previewState);
      }
    },

    /**
     * Test banner on frontend
     */
    testBannerOnFrontend: function () {
      const homeUrl = window.location.origin;
      const testUrl = homeUrl + "?cm_test_banner=1";

      this.showNotice("info", "Opening frontend test in new tab...");
      window.open(testUrl, "_blank");
    },

    /**
     * Validate policy pages selection
     */
    validatePolicyPages: function () {
      const privacyPage = $("#privacy-policy-page").val();
      const cookiePage = $("#cookie-policy-page").val();

      if (privacyPage === cookiePage && privacyPage !== "") {
        this.showWarning(
          "Using the same page for both privacy and cookie policy is not recommended."
        );
      }
    },

    /**
     * Validate form before submission (including category validation)
     */
    validateForm: function () {
      let isValid = true;
      const errors = [];

      // Clear previous validation states
      $(".cm-field-error").removeClass("cm-field-error");

      // Validate banner text (get from editor)
      const bannerTextContent = this.getBannerTextContent();
      const bannerTextPlain = this.getBannerTextPlain();

      if (bannerTextPlain.trim().length === 0) {
        errors.push("Banner message cannot be empty.");
        $("#banner-text").addClass("cm-field-error");
        isValid = false;
      } else if (bannerTextPlain.length > 500) {
        errors.push("Banner message is too long (maximum 500 characters).");
        $("#banner-text").addClass("cm-field-error");
        isValid = false;
      }

      // Validate button texts
      const requiredTexts = [
        {
          field: "#accept-all-text",
          name: "Accept All button text",
          maxLength: 50,
        },
        {
          field: "#necessary-only-text",
          name: "Necessary Only button text",
          maxLength: 50,
        },
        {
          field: "#customize-text",
          name: "Customize button text",
          maxLength: 50,
        },
      ];

      requiredTexts.forEach(function (item) {
        const value = $(item.field).val().trim();
        if (value.length === 0) {
          errors.push(item.name + " cannot be empty.");
          $(item.field).addClass("cm-field-error");
          isValid = false;
        } else if (value.length > item.maxLength) {
          errors.push(
            item.name +
              " is too long (maximum " +
              item.maxLength +
              " characters)."
          );
          $(item.field).addClass("cm-field-error");
          isValid = false;
        }
      });

      // Validate color
      const color = $("#primary-color").val();
      if (!/^#[0-9A-F]{6}$/i.test(color)) {
        errors.push("Primary color must be a valid hex color.");
        $("#primary-color").addClass("cm-field-error");
        isValid = false;
      }

      // Validate categories for custom consent type
      const consentType = $("#consent-type").val();
      const enabledCategories = this.getSelectedCategories();

      if (consentType === "custom" && enabledCategories.length <= 1) {
        errors.push(
          "Custom consent type requires at least one category beyond 'necessary'."
        );
        $("#custom-consent-options").addClass("cm-field-error");
        isValid = false;
      }

      // Show validation errors
      if (!isValid) {
        this.showNotice(
          "error",
          "Please fix the following errors:<br>• " + errors.join("<br>• ")
        );

        // Scroll to first error
        const $firstError = $(".cm-field-error").first();
        if ($firstError.length) {
          $("html, body").animate(
            {
              scrollTop: $firstError.offset().top - 100,
            },
            500
          );
        }
      }

      return isValid;
    },

    /**
     * Show preview message for button clicks
     */
    showPreviewMessage: function (message) {
      const $messagesContainer = $("#preview-messages");
      const $message = $('<div class="preview-message">' + message + "</div>");

      $messagesContainer.append($message);
      $message
        .fadeIn()
        .delay(2000)
        .fadeOut(function () {
          $(this).remove();
        });
    },

    /**
     * Show admin notice
     */
    showNotice: function (type, message) {
      if (this.utils) {
        this.utils.showNotice(type, message);
      } else {
        // Fallback notification method
        console.log(`[${type.toUpperCase()}] ${message}`);
        alert(message);
      }
    },

    /**
     * Show warning message
     */
    showWarning: function (message) {
      this.showNotice("warning", message);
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
  };
})(jQuery);
