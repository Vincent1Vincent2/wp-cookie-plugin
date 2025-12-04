/**
 * Cookie Manager - Settings Actions Module (WYSIWYG Enhanced)
 * File: assets/js/admin-settings/settings-actions.js
 * Version: 2.2
 */

(function ($) {
  "use strict";

  /**
   * Settings Actions Module
   */
  window.CookieManagerSettingsActions = {
    // Reference to main settings object
    settings: null,

    /**
     * Initialize actions module
     */
    init: function (settingsInstance) {
      this.settings = settingsInstance;
      console.log("cm Settings Actions: Initialized");
    },

    /**
     * Save settings via AJAX
     */
    saveSettings: async function () {
      if (!this.settings || !this.settings.ajax) return;

      const self = this;
      const $form = $("#cm-settings-form");

      // Create FormData and ensure WYSIWYG content is captured
      const formData = new FormData($form[0]);

      // Override banner_text with WYSIWYG content
      const bannerTextContent = this.settings.getBannerTextContent();
      formData.set("banner_text", bannerTextContent);

      this.settings.showLoading("Saving settings...");
      this.disableForm($form);

      this.settings.ajax
        .saveSettings(formData)
        .then(function (response) {
          self.settings.showNotice("success", "Settings saved successfully!");

          // Update preview with saved settings
          self.settings.updatePreviewState();
          self.settings.updatePreview();
        })
        .catch(function (error) {
          console.error("Settings save error:", error);
          self.settings.showNotice(
            "error",
            error.message || "Failed to save settings."
          );
        })
        .finally(function () {
          self.settings.hideLoading($form);
          self.enableForm($form);
        });
    },

    /**
     * Reset settings to defaults
     */
    resetSettings: function () {
      if (!this.settings || !this.settings.ajax) return;

      const self = this;
      const confirmMessage =
        "Are you sure you want to reset all settings to defaults?\n\nThis will:\n- Reset all banner settings\n- Clear custom text\n- Reset colors and styling\n- Reset scanning preferences\n\nThis action cannot be undone.";

      if (!confirm(confirmMessage)) {
        return;
      }

      this.settings.showNotice("info", "Resetting settings...");

      this.settings.ajax
        .resetSettings()
        .then(function (response) {
          self.settings.showNotice(
            "success",
            "Settings reset successfully! Reloading page..."
          );
          setTimeout(function () {
            location.reload();
          }, 1500);
        })
        .catch(function (error) {
          self.settings.showNotice(
            "error",
            error.message || "Failed to reset settings."
          );
        });
    },

    /**
     * Export Settings
     */
    exportSettings: function () {
      if (!this.settings) return;

      const settingsData = this.getExportData();
      const exportData = {
        settings: settingsData,
        exported_at: new Date().toISOString(),
        plugin_version: "2.2.0",
        export_type: "settings",
        includes_wysiwyg: true,
      };

      this.downloadJSON(exportData, "cookie-manager-settings");
      this.settings.showNotice("success", "Settings exported successfully.");
    },

    /**
     * Import Settings
     */
    importSettings: function (file) {
      if (!this.settings) return;

      const self = this;

      if (!file.type.includes("json") && !file.name.endsWith(".json")) {
        this.settings.showNotice("error", "Please select a valid JSON file.");
        return;
      }

      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const data = JSON.parse(e.target.result);
          self.processImportData(data);
        } catch (error) {
          self.settings.showNotice("error", "Invalid file format.");
        }
      };

      reader.onerror = function () {
        self.settings.showNotice("error", "Failed to read file.");
      };

      reader.readAsText(file);
    },

    /**
     * Process Import Data
     */
    processImportData: function (data) {
      if (!this.settings) return;

      // Validate import data
      if (!data.settings || data.export_type !== "settings") {
        this.settings.showNotice("error", "Invalid settings file format.");
        return;
      }

      // Confirm import
      const confirmMessage =
        "This will replace your current settings with the imported ones. Continue?";

      if (!confirm(confirmMessage)) {
        return;
      }

      try {
        this.applyImportedSettings(data.settings);
        this.settings.showNotice("success", "Settings imported successfully.");

        // Update preview
        this.settings.updatePreviewState();
        this.settings.updatePreview();
      } catch (error) {
        this.settings.showNotice("error", "Failed to apply imported settings.");
        console.error("Import error:", error);
      }
    },

    /**
     * Apply Imported Settings to Form
     */
    applyImportedSettings: function (importedSettings) {
      // Apply text settings
      const textFields = [
        "accept_all_text",
        "necessary_only_text",
        "customize_text",
        "close_text",
        "privacy_policy_text",
        "cookie_policy_text",
      ];

      textFields.forEach(function (field) {
        if (importedSettings[field] !== undefined) {
          const $field = $("#" + field.replace(/_/g, "-"));
          if ($field.length) {
            $field.val(importedSettings[field]);
          }
        }
      });

      // Apply banner text to WYSIWYG editor
      if (importedSettings.banner_text !== undefined) {
        this.setBannerTextContent(importedSettings.banner_text);
      }

      // Apply select settings
      const selectFields = [
        "consent_type",
        "banner_position",
        "banner_style",
        "privacy_policy_page",
        "cookie_policy_page",
      ];

      selectFields.forEach(function (field) {
        if (importedSettings[field] !== undefined) {
          const $field = $("#" + field.replace(/_/g, "-"));
          if ($field.length) {
            $field.val(importedSettings[field]);
          }
        }
      });

      // Apply color settings
      if (importedSettings.primary_color) {
        $("#primary-color").val(importedSettings.primary_color);
        $(".cm-color-text").val(importedSettings.primary_color);
      }

      if (importedSettings.secondary_color) {
        $("#secondary-color").val(importedSettings.secondary_color);
        $(".cm-secondary-color-text").val(importedSettings.secondary_color);
      }

      if (importedSettings.text_color) {
        $("#text-color").val(importedSettings.text_color);
        $(".cm-text-color-text").val(importedSettings.text_color);
      }

      // Apply checkbox settings
      const checkboxFields = [
        "script_blocking",
        "geolocation_eu",
        "auto_scan_enabled",
      ];

      checkboxFields.forEach(function (field) {
        if (importedSettings[field] !== undefined) {
          const $field = $("#" + field.replace(/_/g, "-"));
          if ($field.length) {
            $field.prop("checked", importedSettings[field]);
          }
        }
      });

      // Apply enabled categories
      if (
        importedSettings.enabled_categories &&
        Array.isArray(importedSettings.enabled_categories)
      ) {
        $('input[name="enabled_categories[]"]').prop("checked", false);
        importedSettings.enabled_categories.forEach(function (category) {
          $(
            'input[name="enabled_categories[]"][value="' + category + '"]'
          ).prop("checked", true);
        });
      }

      // Apply scan settings
      if (importedSettings.scan_frequency) {
        $("#scan-frequency").val(importedSettings.scan_frequency);
      }

      if (
        importedSettings.scan_pages &&
        Array.isArray(importedSettings.scan_pages)
      ) {
        $('input[name="scan_pages[]"]').prop("checked", false);
        importedSettings.scan_pages.forEach(function (page) {
          $('input[name="scan_pages[]"][value="' + page + '"]').prop(
            "checked",
            true
          );
        });
      }

      // Trigger change events to update UI
      $("#consent-type").trigger("change");
      $("#scan-frequency").trigger("change");
      $("#auto-scan-enabled").trigger("change");
    },

    /**
     * Set banner text content in WYSIWYG editor or textarea
     */
    setBannerTextContent: function (content) {
      // Try TinyMCE first
      if (typeof tinymce !== "undefined") {
        const editor = tinymce.get("banner-text");
        if (editor) {
          editor.setContent(content);
          return;
        }
      }

      // Fallback to textarea
      const $textarea = $("#banner-text");
      if ($textarea.length) {
        $textarea.val(content);
      }
    },

    /**
     * Get Export Data
     */
    getExportData: function () {
      const data = {};

      // Get form data
      const $form = $("#cm-settings-form");
      const formData = $form.serializeArray();

      // Convert form data to object
      formData.forEach(function (item) {
        if (data[item.name]) {
          // Handle multiple values (arrays)
          if (!Array.isArray(data[item.name])) {
            data[item.name] = [data[item.name]];
          }
          data[item.name].push(item.value);
        } else {
          data[item.name] = item.value;
        }
      });

      // Override banner_text with WYSIWYG content
      if (this.settings && this.settings.getBannerTextContent) {
        data.banner_text = this.settings.getBannerTextContent();
      }

      // Add checkbox states
      $('input[type="checkbox"]').each(function () {
        const name = $(this).attr("name");
        if (name && !name.includes("[]")) {
          data[name] = $(this).is(":checked");
        }
      });

      // Get selected categories
      if (this.settings && this.settings.getSelectedCategories) {
        data.enabled_categories = this.settings.getSelectedCategories();
      }

      // Get all colors
      data.primary_color = $("#primary-color").val();
      data.secondary_color = $("#secondary-color").val();
      data.text_color = $("#text-color").val();

      return data;
    },

    /**
     * Download JSON Data
     */
    downloadJSON: function (data, filename) {
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download =
        filename + "-" + new Date().toISOString().split("T")[0] + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },

    /**
     * Test Settings
     */
    testSettings: function () {
      if (!this.settings || !this.settings.ajax) return;

      const self = this;

      this.settings.showNotice("info", "Testing settings...");

      this.settings.ajax
        .testSettings()
        .then(function (response) {
          self.settings.showNotice(
            "success",
            "Settings test completed successfully!"
          );
        })
        .catch(function (error) {
          self.settings.showNotice(
            "error",
            error.message || "Settings test failed."
          );
        });
    },

    /**
     * Validate Current Settings
     */
    validateCurrentSettings: function () {
      return this.settings.validateForm();
    },

    /**
     * Reset Single Setting
     */
    resetSetting: function (settingName) {
      if (!confirm("Reset this setting to default?")) {
        return;
      }

      // Default values
      const defaults = {
        banner_text:
          'We use cookies to enhance your browsing experience and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.',
        accept_all_text: "Accept All Cookies",
        necessary_only_text: "Accept Necessary Only",
        customize_text: "Customize Settings",
        close_text: "Close",
        primary_color: "#000000",
        secondary_color: "#ffffff",
        text_color: "#000000",
        banner_position: "bottom",
        banner_style: "bar",
        consent_type: "accept_all",
      };

      if (defaults[settingName] !== undefined) {
        if (settingName === "banner_text") {
          // Set banner text in WYSIWYG editor
          this.setBannerTextContent(defaults[settingName]);
        } else {
          const fieldId = "#" + settingName.replace(/_/g, "-");
          $(fieldId).val(defaults[settingName]);
        }

        if (settingName === "primary_color") {
          $(".cm-color-text").val(defaults[settingName]);
        } else if (settingName === "secondary_color") {
          $(".cm-secondary-color-text").val(defaults[settingName]);
        } else if (settingName === "text_color") {
          $(".cm-text-color-text").val(defaults[settingName]);
        }

        // Update preview
        this.settings.updatePreviewState();
        this.settings.updatePreview();

        this.settings.showNotice("success", "Setting reset to default.");
      }
    },

    /**
     * Show loading state
     */
    showLoading: function ($element) {
      $element.addClass("cm-loading");
      const $submitBtn = $element.find('button[type="submit"]');
      $submitBtn.data("original-text", $submitBtn.text());
      $submitBtn.html(" Saving...");
    },

    /**
     * Hide loading state
     */
    hideLoading: function ($element) {
      $element.removeClass("cm-loading");
      const $submitBtn = $element.find('button[type="submit"]');
      const originalText = $submitBtn.data("original-text");
      if (originalText) {
        $submitBtn.html(originalText);
      }
    },

    /**
     * Disable form during submission
     */
    disableForm: function ($form) {
      $form.find("input, select, textarea, button").prop("disabled", true);

      // Also disable TinyMCE editor if available
      if (typeof tinymce !== "undefined") {
        const editor = tinymce.get("banner-text");
        if (editor) {
          editor.getBody().setAttribute("contenteditable", false);
        }
      }
    },

    /**
     * Enable form after submission
     */
    enableForm: function ($form) {
      $form.find("input, select, textarea, button").prop("disabled", false);

      // Also enable TinyMCE editor if available
      if (typeof tinymce !== "undefined") {
        const editor = tinymce.get("banner-text");
        if (editor) {
          editor.getBody().setAttribute("contenteditable", true);
        }
      }
    },
  };
})(jQuery);
