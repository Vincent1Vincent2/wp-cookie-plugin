/**
 * Cookie Manager - Settings Utils Module
 * File: assets/js/admin-settings/settings-utils.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Settings Utils Module
   */
  window.CookieManagerSettingsUtils = {
    // Reference to main settings object
    settings: null,

    /**
     * Initialize utils module
     */
    init: function (settingsInstance) {
      this.settings = settingsInstance;
      console.log("cm Settings Utils: Initialized");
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
      $(".cm-settings-notice").remove();

      const notice = $(
        '<div class="cm-settings-notice notice notice-' +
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
     * Copy to Clipboard
     */
    copyToClipboard: function (text) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
      } else {
        // Fallback
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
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
     * Throttle Function
     */
    throttle: function (func, limit) {
      let inThrottle;
      return function () {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
          func.apply(context, args);
          inThrottle = true;
          setTimeout(() => (inThrottle = false), limit);
        }
      };
    },

    /**
     * Format File Size
     */
    formatFileSize: function (bytes) {
      if (bytes === 0) return "0 Bytes";
      const k = 1024;
      const sizes = ["Bytes", "KB", "MB", "GB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    },

    /**
     * Format Date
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
      };

      return d.toLocaleString("en-US", options[format] || options.full);
    },

    /**
     * Validate Email
     */
    validateEmail: function (email) {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return re.test(email);
    },

    /**
     * Validate URL
     */
    validateURL: function (url) {
      try {
        new URL(url);
        return true;
      } catch (e) {
        return false;
      }
    },

    /**
     * Validate Hex Color
     */
    validateHexColor: function (color) {
      return /^#[0-9A-F]{6}$/i.test(color);
    },

    /**
     * Convert Hex to RGB
     */
    hexToRgb: function (hex) {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result
        ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16),
          }
        : null;
    },

    /**
     * Calculate Color Luminance
     */
    calculateLuminance: function (hex) {
      const rgb = this.hexToRgb(hex);
      if (!rgb) return 0;

      // Convert to linear RGB
      const toLinear = (c) => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };

      const r = toLinear(rgb.r);
      const g = toLinear(rgb.g);
      const b = toLinear(rgb.b);

      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    },

    /**
     * Check Color Contrast Ratio
     */
    checkColorContrast: function (color1, color2) {
      const lum1 = this.calculateLuminance(color1);
      const lum2 = this.calculateLuminance(color2);

      const brightest = Math.max(lum1, lum2);
      const darkest = Math.min(lum1, lum2);

      return (brightest + 0.05) / (darkest + 0.05);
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
     * Strip HTML Tags
     */
    stripHTML: function (html) {
      const tmp = document.createElement("div");
      tmp.innerHTML = html;
      return tmp.textContent || tmp.innerText || "";
    },

    /**
     * Generate Random ID
     */
    generateRandomId: function (prefix = "cm") {
      return prefix + "_" + Math.random().toString(36).substr(2, 9);
    },

    /**
     * Check if Element is Visible
     */
    isElementVisible: function (element) {
      const $el = $(element);
      return $el.length > 0 && $el.is(":visible");
    },

    /**
     * Scroll to Element
     */
    scrollToElement: function (element, offset = 0) {
      const $el = $(element);
      if ($el.length > 0) {
        $("html, body").animate(
          {
            scrollTop: $el.offset().top - offset,
          },
          500
        );
      }
    },

    /**
     * Local Storage Helper
     */
    storage: {
      set: function (key, value) {
        try {
          localStorage.setItem("cm_settings_" + key, JSON.stringify(value));
          return true;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return false;
        }
      },

      get: function (key) {
        try {
          const item = localStorage.getItem("cm_settings_" + key);
          return item ? JSON.parse(item) : null;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return null;
        }
      },

      remove: function (key) {
        try {
          localStorage.removeItem("cm_settings_" + key);
          return true;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return false;
        }
      },

      clear: function () {
        try {
          const keys = Object.keys(localStorage).filter((key) =>
            key.startsWith("cm_settings_")
          );
          keys.forEach((key) => localStorage.removeItem(key));
          return true;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return false;
        }
      },
    },

    /**
     * Cookie Helper
     */
    cookie: {
      set: function (name, value, days = 30) {
        const expires = new Date();
        expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
        document.cookie = `cm_settings_${name}=${value};expires=${expires.toUTCString()};path=/`;
      },

      get: function (name) {
        const nameEQ = `cm_settings_${name}=`;
        const ca = document.cookie.split(";");
        for (let i = 0; i < ca.length; i++) {
          let c = ca[i];
          while (c.charAt(0) === " ") c = c.substring(1, c.length);
          if (c.indexOf(nameEQ) === 0)
            return c.substring(nameEQ.length, c.length);
        }
        return null;
      },

      remove: function (name) {
        this.set(name, "", -1);
      },
    },

    /**
     * Form Validation Helper
     */
    validateForm: function (formSelector) {
      const $form = $(formSelector);
      const errors = [];

      $form.find("[required]").each(function () {
        const $field = $(this);
        const value = $field.val().trim();
        const fieldName = $field.attr("name") || $field.attr("id") || "Field";

        if (!value) {
          errors.push(`${fieldName} is required`);
          $field.addClass("error");
        } else {
          $field.removeClass("error");
        }
      });

      $form.find('[type="email"]').each(function () {
        const $field = $(this);
        const value = $field.val().trim();

        if (value && !CookieManagerSettingsUtils.validateEmail(value)) {
          errors.push("Please enter a valid email address");
          $field.addClass("error");
        }
      });

      $form.find('[type="url"]').each(function () {
        const $field = $(this);
        const value = $field.val().trim();

        if (value && !CookieManagerSettingsUtils.validateURL(value)) {
          errors.push("Please enter a valid URL");
          $field.addClass("error");
        }
      });

      $form.find('[type="color"]').each(function () {
        const $field = $(this);
        const value = $field.val().trim();

        if (value && !CookieManagerSettingsUtils.validateHexColor(value)) {
          errors.push("Please enter a valid hex color");
          $field.addClass("error");
        }
      });

      return {
        isValid: errors.length === 0,
        errors: errors,
      };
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
     * Confirm Dialog
     */
    confirm: function (message, onConfirm, onCancel) {
      if (this.settings && this.settings.modals) {
        this.settings.modals.showConfirmation(
          "Confirm Action",
          message,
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
     * Get Query Parameter
     */
    getQueryParam: function (name) {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get(name);
    },

    /**
     * Set Query Parameter
     */
    setQueryParam: function (name, value) {
      const url = new URL(window.location);
      url.searchParams.set(name, value);
      window.history.replaceState({}, "", url);
    },

    /**
     * Remove Query Parameter
     */
    removeQueryParam: function (name) {
      const url = new URL(window.location);
      url.searchParams.delete(name);
      window.history.replaceState({}, "", url);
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
     * Compare Objects
     */
    compareObjects: function (obj1, obj2) {
      return JSON.stringify(obj1) === JSON.stringify(obj2);
    },

    /**
     * Merge Objects
     */
    mergeObjects: function (target, ...sources) {
      if (!sources.length) return target;
      const source = sources.shift();

      if (this.isObject(target) && this.isObject(source)) {
        for (const key in source) {
          if (this.isObject(source[key])) {
            if (!target[key]) Object.assign(target, { [key]: {} });
            this.mergeObjects(target[key], source[key]);
          } else {
            Object.assign(target, { [key]: source[key] });
          }
        }
      }

      return this.mergeObjects(target, ...sources);
    },

    /**
     * Check if value is object
     */
    isObject: function (item) {
      return item && typeof item === "object" && !Array.isArray(item);
    },

    /**
     * Format Settings for Export
     */
    formatSettingsForExport: function (settings) {
      const formatted = this.deepClone(settings);

      // Add metadata
      formatted._meta = {
        exported_at: new Date().toISOString(),
        version: "2.1.0",
        type: "settings",
      };

      return formatted;
    },

    /**
     * Validate Imported Settings
     */
    validateImportedSettings: function (data) {
      const validation = {
        isValid: true,
        errors: [],
        warnings: [],
      };

      // Check if it's a settings export
      if (!data._meta || data._meta.type !== "settings") {
        validation.isValid = false;
        validation.errors.push("Invalid settings file format");
        return validation;
      }

      // Check version compatibility
      if (data._meta.version && data._meta.version !== "2.1.0") {
        validation.warnings.push(
          "Settings from different version - some features may not work correctly"
        );
      }

      // Validate required fields
      const requiredFields = [
        "consent_type",
        "banner_position",
        "banner_style",
      ];
      requiredFields.forEach((field) => {
        if (!data[field]) {
          validation.warnings.push(`Missing field: ${field}`);
        }
      });

      return validation;
    },
  };
})(jQuery);
