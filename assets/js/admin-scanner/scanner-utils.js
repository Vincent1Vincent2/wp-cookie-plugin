/**
 * Cookie Manager - Scanner Utils
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Scanner Utilities Module
   */
  window.CookieManagerScannerUtils = {
    // Parent scanner reference
    scanner: null,

    /**
     * Initialize utils module
     */
    init: function (scanner) {
      this.scanner = scanner;
      this.setupNotificationContainer();
    },

    /**
     * Setup notification container if it doesn't exist
     */
    setupNotificationContainer: function () {
      if ($("#cm-notifications").length === 0) {
        $("body").append(
          '<div id="cm-notifications" class="cm-notifications-container"></div>'
        );
      }
    },

    /**
     * Escape HTML for safe display
     */
    escapeHtml: function (text) {
      if (!text) return "";

      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },

    /**
     * Unescape HTML
     */
    unescapeHtml: function (html) {
      if (!html) return "";

      const div = document.createElement("div");
      div.innerHTML = html;
      return div.textContent || div.innerText || "";
    },

    /**
     * Truncate URL to specified length
     */
    truncateUrl: function (url, maxLength = 50) {
      if (!url || url.length <= maxLength) return url;

      // Try to truncate intelligently
      if (url.includes("://")) {
        const parts = url.split("://");
        const protocol = parts[0] + "://";
        const remainder = parts[1];

        if (remainder.length <= maxLength - protocol.length) {
          return url;
        }

        const truncated = remainder.substring(
          0,
          maxLength - protocol.length - 3
        );
        return protocol + truncated + "...";
      }

      return url.substring(0, maxLength - 3) + "...";
    },

    /**
     * Format file size for display
     */
    formatFileSize: function (bytes) {
      if (bytes === 0) return "0 Bytes";

      const k = 1024;
      const sizes = ["Bytes", "KB", "MB", "GB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));

      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    },

    /**
     * Format timestamp for display
     */
    formatTimestamp: function (timestamp, format = "datetime") {
      if (!timestamp) return "";

      const date = new Date(timestamp);

      if (isNaN(date.getTime())) return "";

      switch (format) {
        case "date":
          return date.toLocaleDateString();
        case "time":
          return date.toLocaleTimeString();
        case "relative":
          return this.getRelativeTime(date);
        case "datetime":
        default:
          return date.toLocaleString();
      }
    },

    /**
     * Get relative time (e.g., "2 minutes ago")
     */
    getRelativeTime: function (date) {
      const now = new Date();
      const diff = now - date;
      const seconds = Math.floor(diff / 1000);

      if (seconds < 60) return "Just now";

      const minutes = Math.floor(seconds / 60);
      if (minutes < 60)
        return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`;

      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;

      const days = Math.floor(hours / 24);
      if (days < 30) return `${days} day${days !== 1 ? "s" : ""} ago`;

      const months = Math.floor(days / 30);
      if (months < 12) return `${months} month${months !== 1 ? "s" : ""} ago`;

      const years = Math.floor(months / 12);
      return `${years} year${years !== 1 ? "s" : ""} ago`;
    },

    /**
     * Show notification
     */
    showNotice: function (type, message, options = {}) {
      // Use existing CookieManagerAdmin.showNotice if available
      if (
        typeof CookieManagerAdmin !== "undefined" &&
        CookieManagerAdmin.showNotice
      ) {
        CookieManagerAdmin.showNotice(type, message);
      } else {
        // Fallback to creating our own notice
        this.createNotice(type, message, options);
      }
    },

    /**
     * Create a notice when CookieManagerAdmin is not available
     */
    createNotice: function (type, message, options = {}) {
      const defaults = {
        dismissible: true,
        duration: 5000,
        position: "top-right",
      };

      const settings = { ...defaults, ...options };

      const noticeClass = `notice notice-${type} ${
        settings.dismissible ? "is-dismissible" : ""
      }`;
      const noticeId = "notice-" + Date.now();

      const notice = $(`
        <div id="${noticeId}" class="${noticeClass} cm-notice">
          <p>${this.escapeHtml(message)}</p>
          ${
            settings.dismissible
              ? `
            <button type="button" class="notice-dismiss">
              <span class="screen-reader-text">Dismiss this notice.</span>
            </button>
          `
              : ""
          }
        </div>
      `);

      // Position notice
      if (settings.position === "top-right") {
        $("#cm-notifications").append(notice);
      } else {
        // Insert after the first h1 in wrap, or at the top of body
        const target = $(".wrap h1").first();
        if (target.length) {
          target.after(notice);
        } else {
          $("body").prepend(notice);
        }
      }

      // Auto-dismiss after duration
      if (settings.duration > 0) {
        setTimeout(() => {
          this.dismissNotice(noticeId);
        }, settings.duration);
      }

      // Handle dismiss button
      notice.find(".notice-dismiss").on("click", () => {
        this.dismissNotice(noticeId);
      });

      return noticeId;
    },

    /**
     * Dismiss a specific notice
     */
    dismissNotice: function (noticeId) {
      const notice = $(`#${noticeId}`);
      notice.fadeOut(300, function () {
        $(this).remove();
      });
    },

    /**
     * Dismiss all notices
     */
    dismissAllNotices: function () {
      $(".cm-notice").fadeOut(300, function () {
        $(this).remove();
      });
    },

    /**
     * Validate URL format
     */
    isValidUrl: function (url) {
      try {
        new URL(url);
        return true;
      } catch (e) {
        return false;
      }
    },

    /**
     * Validate email format
     */
    isValidEmail: function (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    },

    /**
     * Sanitize string for use as CSS class
     */
    sanitizeForClass: function (str) {
      if (!str) return "";

      return str
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "-")
        .replace(/--+/g, "-")
        .replace(/^-|-$/g, "");
    },

    /**
     * Deep clone an object
     */
    deepClone: function (obj) {
      if (obj === null || typeof obj !== "object") return obj;
      if (obj instanceof Date) return new Date(obj.getTime());
      if (obj instanceof Array) return obj.map((item) => this.deepClone(item));
      if (typeof obj === "object") {
        const cloned = {};
        Object.keys(obj).forEach((key) => {
          cloned[key] = this.deepClone(obj[key]);
        });
        return cloned;
      }
    },

    /**
     * Debounce function execution
     */
    debounce: function (func, wait, immediate = false) {
      let timeout;
      return function executedFunction(...args) {
        const later = () => {
          timeout = null;
          if (!immediate) func.apply(this, args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func.apply(this, args);
      };
    },

    /**
     * Throttle function execution
     */
    throttle: function (func, limit) {
      let inThrottle;
      return function (...args) {
        if (!inThrottle) {
          func.apply(this, args);
          inThrottle = true;
          setTimeout(() => (inThrottle = false), limit);
        }
      };
    },

    /**
     * Generate unique ID
     */
    generateId: function (prefix = "cm") {
      return `${prefix}-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;
    },

    /**
     * Parse query string into object
     */
    parseQueryString: function (queryString) {
      const params = {};
      const queries = (queryString || window.location.search)
        .slice(1)
        .split("&");

      queries.forEach((query) => {
        const [key, value] = query.split("=");
        if (key) {
          params[decodeURIComponent(key)] = decodeURIComponent(value || "");
        }
      });

      return params;
    },

    /**
     * Build query string from object
     */
    buildQueryString: function (params) {
      return Object.keys(params)
        .filter((key) => params[key] !== undefined && params[key] !== null)
        .map(
          (key) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`
        )
        .join("&");
    },

    /**
     * Storage utilities (localStorage wrapper with error handling)
     */
    storage: {
      get: function (key, defaultValue = null) {
        try {
          const item = localStorage.getItem(key);
          return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
          console.warn("Failed to get from localStorage:", e);
          return defaultValue;
        }
      },

      set: function (key, value) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (e) {
          console.warn("Failed to set localStorage:", e);
          return false;
        }
      },

      remove: function (key) {
        try {
          localStorage.removeItem(key);
          return true;
        } catch (e) {
          console.warn("Failed to remove from localStorage:", e);
          return false;
        }
      },

      clear: function () {
        try {
          localStorage.clear();
          return true;
        } catch (e) {
          console.warn("Failed to clear localStorage:", e);
          return false;
        }
      },
    },

    /**
     * Cookie utilities
     */
    cookies: {
      get: function (name) {
        const nameEQ = name + "=";
        const ca = document.cookie.split(";");
        for (let i = 0; i < ca.length; i++) {
          let c = ca[i];
          while (c.charAt(0) === " ") c = c.substring(1, c.length);
          if (c.indexOf(nameEQ) === 0)
            return c.substring(nameEQ.length, c.length);
        }
        return null;
      },

      set: function (name, value, days = 7) {
        let expires = "";
        if (days) {
          const date = new Date();
          date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
          expires = "; expires=" + date.toUTCString();
        }
        document.cookie = name + "=" + (value || "") + expires + "; path=/";
      },

      remove: function (name) {
        document.cookie =
          name + "=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;";
      },
    },

    /**
     * Color utilities
     */
    colors: {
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

      rgbToHex: function (r, g, b) {
        return (
          "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
        );
      },

      isLight: function (color) {
        const rgb = typeof color === "string" ? this.hexToRgb(color) : color;
        if (!rgb) return false;

        const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
        return brightness > 128;
      },
    },

    /**
     * Array utilities
     */
    arrays: {
      unique: function (arr) {
        return [...new Set(arr)];
      },

      groupBy: function (arr, key) {
        return arr.reduce((groups, item) => {
          const group = item[key] || "undefined";
          groups[group] = groups[group] || [];
          groups[group].push(item);
          return groups;
        }, {});
      },

      sortBy: function (arr, key, direction = "asc") {
        return [...arr].sort((a, b) => {
          let aVal = a[key];
          let bVal = b[key];

          if (typeof aVal === "string") {
            aVal = aVal.toLowerCase();
            bVal = bVal.toLowerCase();
          }

          if (direction === "asc") {
            return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
          } else {
            return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
          }
        });
      },

      chunk: function (arr, size) {
        const chunks = [];
        for (let i = 0; i < arr.length; i += size) {
          chunks.push(arr.slice(i, i + size));
        }
        return chunks;
      },
    },

    /**
     * Loading state utilities
     */
    loading: {
      show: function (element, text = "Loading...") {
        const $el = $(element);
        const loadingHtml = `<div class="cm-loading-overlay">
          <div class="cm-loading-spinner"></div>
          <div class="cm-loading-text">${text}</div>
        </div>`;

        $el.addClass("cm-loading").append(loadingHtml);
      },

      hide: function (element) {
        const $el = $(element);
        $el.removeClass("cm-loading").find(".cm-loading-overlay").remove();
      },
    },

    /**
     * Get user agent information
     */
    getUserAgent: function () {
      const ua = navigator.userAgent;
      const browser = {
        chrome: /chrome/i.test(ua),
        firefox: /firefox/i.test(ua),
        safari: /safari/i.test(ua) && !/chrome/i.test(ua),
        edge: /edge/i.test(ua),
        ie: /msie|trident/i.test(ua),
      };

      return {
        userAgent: ua,
        browser: browser,
        isMobile: /mobile|android|iphone|ipad/i.test(ua),
        isTouch: "ontouchstart" in window,
      };
    },

    /**
     * Performance measurement utilities
     */
    performance: {
      start: function (label) {
        if (window.performance && window.performance.mark) {
          window.performance.mark(`${label}-start`);
        }
      },

      end: function (label) {
        if (
          window.performance &&
          window.performance.mark &&
          window.performance.measure
        ) {
          window.performance.mark(`${label}-end`);
          window.performance.measure(label, `${label}-start`, `${label}-end`);

          const measure = window.performance.getEntriesByName(label)[0];
          return measure ? measure.duration : 0;
        }
        return 0;
      },
    },
  };
})(jQuery);
