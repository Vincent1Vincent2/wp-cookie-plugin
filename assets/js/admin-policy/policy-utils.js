/**
 * Cookie Manager - Policy Utils Module
 * File: assets/js/admin-policy/policy-utils.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Policy Utils Module
   */
  window.CookieManagerPolicyUtils = {
    // Reference to main policy object
    policy: null,

    /**
     * Initialize utils module
     */
    init: function (policyInstance) {
      this.policy = policyInstance;
      console.log("cm Policy Utils: Initialized");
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
     * Show Notice
     */
    showNotice: function (type, message) {
      // Remove existing notices
      $(".cm-admin-notice").remove();

      const noticeClass = `notice notice-${type} cm-admin-notice is-dismissible`;
      const notice = $(`
        <div class="${noticeClass}" style="margin: 15px 0;">
          <p>${message}</p>
          <button type="button" class="notice-dismiss">
            <span class="screen-reader-text">Dismiss this notice.</span>
          </button>
        </div>
      `);

      $(".cm-settings-footer").append(notice);

      // Handle dismiss
      notice.on("click", ".notice-dismiss", function () {
        notice.fadeOut(() => notice.remove());
      });

      // Auto-remove success notices
      if (type === "success") {
        setTimeout(() => {
          notice.fadeOut(() => notice.remove());
        }, 5000);
      }
    },

    /**
     * Update Save Indicator
     */
    updateSaveIndicator: function (state) {
      $("#save-indicator").remove();

      let indicator = "";
      switch (state) {
        case "unsaved":
          indicator =
            '<span id="save-indicator" style="color: #d63638; margin-right: 10px;">● Unsaved changes</span>';
          break;
        case "saved":
          indicator =
            '<span id="save-indicator" style="color: #46b450; margin-right: 10px;">✓ Saved</span>';
          break;
        case "hidden":
          return; // No indicator
      }

      if (indicator) {
        $(".cm-settings-footer").prepend(indicator);
      }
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
     * Select a page and show preview
     */
    selectPage: function (pageId) {
      if (pageId === "refresh") {
        $("#existing-page-select").val("");
        this.loadAvailablePages(true);
        return;
      }

      this.availablePages = this.policy.actions.loadAvailablePages();

      const page = this.availablePages.find((p) => p.id === pageId);

      if (!page) {
        this.hidePagePreview();
        return;
      }

      this.selectedPage = page;
      this.showPagePreview(page);
    },

    /**
     * Local Storage Helper
     */
    storage: {
      set: function (key, value) {
        try {
          localStorage.setItem("cm_" + key, JSON.stringify(value));
          return true;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return false;
        }
      },

      get: function (key) {
        try {
          const item = localStorage.getItem("cm_" + key);
          return item ? JSON.parse(item) : null;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return null;
        }
      },

      remove: function (key) {
        try {
          localStorage.removeItem("cm_" + key);
          return true;
        } catch (e) {
          console.warn("LocalStorage not available:", e);
          return false;
        }
      },

      clear: function () {
        try {
          const keys = Object.keys(localStorage).filter((key) =>
            key.startsWith("cm_")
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
        document.cookie = `cm_${name}=${value};expires=${expires.toUTCString()};path=/`;
      },

      get: function (name) {
        const nameEQ = `cm_${name}=`;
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

        if (value && !CookieManagerPolicyUtils.validateEmail(value)) {
          errors.push("Please enter a valid email address");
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
      if (this.policy && this.policy.modals) {
        this.policy.modals.showConfirmation(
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
  };
})(jQuery);
