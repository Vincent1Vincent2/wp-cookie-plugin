/**
 * Cookie Manager - Frontend Blocker Utils Module
 * File: assets/js/frontend-blocker/blocker-utils.js
 * Version: 2.1
 */

(function () {
  "use strict";

  /**
   * Blocker Utils Module
   */
  window.CookieManagerBlockerUtils = {
    // Reference to main blocker object
    blocker: null,

    // Constants
    IMMEDIATE_BLOCK_PATTERNS: [
      // Google Analytics & Ads
      /^_ga/i,
      /^_gid/i,
      /^_gat/i,
      /^__utm/i,
      /^_gcl_/i,
      /^_dc_gtm_/i,
      // Google Services (YouTube, etc.)
      /^SID$/i,
      /^SSID$/i,
      /^APISID/i,
      /^SAPISID/i,
      /^HSID/i,
      /^YSC/i,
      /^VISITOR_INFO1_LIVE/i,
      /^VISITOR_PRIVACY_METADATA/i,
      /^PREF/i,
      /^CONSENT/i,
      /^NID/i,
      /^1P_JAR/i,
      /^ANID/i,
      /^IDE/i,
      /^DSID/i,
      // Facebook
      /^fb/i,
      /^_fbp/i,
      /^fr$/i,
      /^datr/i,
      /^sb$/i,
      /^wd$/i,
      /^xs$/i,
      /^c_user/i,
      // Twitter
      /^__cf_bm/i,
      /^twid/i,
      /^auth_token/i,
      /^ct0/i,
      /^personalization_id/i,
      /^guest_id/i,
      /^external_referer/i,
      // TikTok
      /^_ttp/i,
      /^tt_/i,
      /^tiktok_/i,
      // Analytics platforms
      /^__hstc/i,
      /^__hssc/i,
      /^_hjid/i,
      /^_hjSession/i,
      /^mp_/i,
      /^ajs_/i,
      // Ad networks
      /^test_cookie/i,
      /^TDID/i,
      /^anj/i,
      /^uuid2/i,
      // CloudFlare tracking
      /^__cflb/i,
      /^__cfruid/i,
    ],

    ALLOWED_PATTERNS: [
      /^cm_consent$/i,
      /^wordpress_/i,
      /^wp-/i,
      /^PHPSESSID$/i,
      /^session_/i,
      /^csrf_/i,
      /^auth_/i,
      /^cart_/i,
      /^user_preferences$/i,
    ],

    TRACKING_DOMAINS: [
      "google.com",
      "google-analytics.com",
      "googletagmanager.com",
      "googlesyndication.com",
      "doubleclick.net",
      "youtube.com",
      "facebook.com",
      "facebook.net",
      "connect.facebook.net",
      "twitter.com",
      "platform.twitter.com",
      "tiktok.com",
      "analytics.tiktok.com",
      "hotjar.com",
      "mixpanel.com",
      "segment.com",
    ],

    COOKIE_CATEGORIES: {
      // Analytics
      analytics: [
        /^_ga/i,
        /^_gid/i,
        /^_gat/i,
        /^__utm/i,
        /^_hjid/i,
        /^_hjSession/i,
        /^mp_/i,
      ],
      // Marketing
      marketing: [
        /^_fbp/i,
        /^fb/i,
        /^fr$/i,
        /^datr/i,
        /^_ttp/i,
        /^twid/i,
        /^personalization_id/i,
        /^__cf_bm/i,
      ],
      // Functional (YouTube, etc.)
      functional: [
        /^SID$/i,
        /^SSID/i,
        /^YSC/i,
        /^VISITOR_INFO1_LIVE/i,
        /^VISITOR_PRIVACY_METADATA/i,
        /^PREF/i,
      ],
    },

    DOMAIN_CATEGORIES: {
      // Analytics domains
      "google-analytics.com": ["analytics"],
      "googletagmanager.com": ["analytics"],
      "hotjar.com": ["analytics"],
      "mixpanel.com": ["analytics"],
      "segment.com": ["analytics"],

      // Marketing/Advertising domains
      "googlesyndication.com": ["marketing"],
      "doubleclick.net": ["marketing"],
      "facebook.com": ["marketing"],
      "facebook.net": ["marketing"],
      "connect.facebook.net": ["marketing"],
      "twitter.com": ["marketing"],
      "platform.twitter.com": ["marketing"],
      "tiktok.com": ["marketing"],
      "analytics.tiktok.com": ["marketing"],

      // Functional domains (embedded content, etc.)
      "youtube.com": ["functional"],
      "vimeo.com": ["functional"],
      "maps.google.com": ["functional"],
      "google.com": ["functional"], // For maps, translate, etc.
      "gstatic.com": ["functional"], // Google static content
      "googleapis.com": ["functional"],

      // Multi-category domains (Google services can be both functional and analytics)
      "google.com": ["functional", "analytics"], // Needs special handling
    },

    /**
     * Initialize utils module
     */
    init: function (blockerInstance) {
      this.blocker = blockerInstance;
      console.log("cm Blocker Utils: Initialized");
    },

    /**
     * Simple cookie getter
     */
    getCookie: function (name) {
      const value = "; " + document.cookie;
      const parts = value.split("; " + name + "=");
      if (parts.length === 2) {
        try {
          return decodeURIComponent(parts.pop().split(";").shift());
        } catch (e) {
          return parts.pop().split(";").shift();
        }
      }
      return null;
    },

    /**
     * Extract cookie name from cookie string
     */
    extractCookieName: function (cookieString) {
      if (!cookieString) return "";
      const equalIndex = cookieString.indexOf("=");
      return equalIndex === -1
        ? cookieString.trim()
        : cookieString.substring(0, equalIndex).trim();
    },

    /**
     * Check if domain is tracking domain
     */
    isTrackingDomain: function (domain) {
      if (!domain) return false;
      domain = domain.toLowerCase().replace(/^\./, "");
      return this.TRACKING_DOMAINS.some(
        (trackingDomain) =>
          domain === trackingDomain || domain.endsWith("." + trackingDomain)
      );
    },

    /**
     * Get cookie category
     */
    getCookieCategory: function (cookieName) {
      for (const [category, patterns] of Object.entries(
        this.COOKIE_CATEGORIES
      )) {
        if (patterns.some((pattern) => pattern.test(cookieName))) {
          return category;
        }
      }
      return "marketing"; // Default to most restrictive
    },

    /**
     * Check if consent is given for cookie
     */
    isConsentGivenForCookie: function (cookieName, cookieString) {
      // Always allow necessary cookies
      for (let pattern of this.ALLOWED_PATTERNS) {
        if (pattern.test(cookieName)) {
          return true;
        }
      }

      // If no consent given, block all non-necessary
      if (!window.CM_CONSENT_STATE.given) {
        return false;
      }

      // Check consent for specific category
      const category = this.getCookieCategory(cookieName);
      return window.CM_CONSENT_STATE.data[category] === true;
    },

    /**
     * Check if cookie should be blocked
     */
    isBlockedCookie: function (cookieName, cookieString) {
      // Check if consent allows this cookie
      if (this.isConsentGivenForCookie(cookieName, cookieString)) {
        return false;
      }

      // Check blocked patterns
      for (let pattern of this.IMMEDIATE_BLOCK_PATTERNS) {
        if (pattern.test(cookieName)) {
          return true;
        }
      }

      // Check domain-based blocking
      const domainMatch = cookieString.match(/domain=([^;]+)/i);
      if (domainMatch) {
        const domain = domainMatch[1].trim();
        if (this.isTrackingDomain(domain)) {
          return true;
        }
      }

      // Check current location for third-party context
      const currentDomain = window.location.hostname.toLowerCase();
      if (document.referrer) {
        try {
          const referrerDomain = new URL(
            document.referrer
          ).hostname.toLowerCase();
          if (
            this.isTrackingDomain(referrerDomain) &&
            referrerDomain !== currentDomain
          ) {
            return true;
          }
        } catch (e) {}
      }

      return false;
    },

    /**
     * Check if consent is given for domain
     */
    isConsentGivenForDomain: function (domain) {
      if (!window.CM_CONSENT_STATE.given) return false;

      // Map domains to categories
      const domainCategoryMap = {
        "google.com": ["analytics", "functional"],
        "googletagmanager.com": ["analytics"],
        "google-analytics.com": ["analytics"],
        "youtube.com": ["functional"],
        "www.youtube.com": ["functional"],
        "youtu.be": ["functional"],
        "facebook.com": ["marketing"],
        "facebook.net": ["marketing"],
        "www.facebook.com": ["marketing"],
        "connect.facebook.net": ["marketing"],
        "twitter.com": ["marketing"],
        "www.twitter.com": ["marketing"],
        "platform.twitter.com": ["marketing"],
        "tiktok.com": ["marketing"],
        "www.tiktok.com": ["marketing"],
        "analytics.tiktok.com": ["marketing"],
      };

      const categories = domainCategoryMap[domain.toLowerCase()] || [
        "marketing",
      ];
      return categories.some(
        (category) => window.CM_CONSENT_STATE.data[category] === true
      );
    },

    /**
     * Get next element sibling (ignoring text nodes)
     */
    getNextElementSibling: function (element) {
      let sibling = element.nextSibling;
      while (sibling && sibling.nodeType !== 1) {
        sibling = sibling.nextSibling;
      }
      return sibling;
    },

    /**
     * Get previous element sibling (ignoring text nodes)
     */
    getPreviousElementSibling: function (element) {
      let sibling = element.previousSibling;
      while (sibling && sibling.nodeType !== 1) {
        sibling = sibling.previousSibling;
      }
      return sibling;
    },

    /**
     * Get element index (ignoring comments, text nodes)
     */
    getElementIndex: function (element) {
      if (!element.parentElement) return -1;
      return Array.from(element.parentElement.children).indexOf(element);
    },

    /**
     * Get parent order key for tracking element positions
     */
    getParentOrderKey: function (element) {
      if (!element.parentElement) return null;

      const parent = element.parentElement;
      const parentSelector = this.getComprehensiveSelector(parent);
      const parentId = parent.id || "";
      const parentClass = parent.className || "";

      // Create a unique key for this parent
      return `${parentSelector}||${parentId}||${parentClass}`;
    },

    /**
     * Assign order index for proper restoration
     */
    assignOrderIndex: function (element) {
      const parentKey = this.getParentOrderKey(element);
      if (!parentKey) return -1;

      if (!window.CM_PARENT_ORDERS.has(parentKey)) {
        window.CM_PARENT_ORDERS.set(parentKey, {
          nextOrderIndex: 0,
          blockedElements: [],
        });
      }

      const parentOrder = window.CM_PARENT_ORDERS.get(parentKey);
      const orderIndex = parentOrder.nextOrderIndex++;

      parentOrder.blockedElements.push({
        element,
        orderIndex,
        elementIndex: this.getElementIndex(element),
      });

      return orderIndex;
    },

    /**
     * Generate comprehensive CSS selector for element
     */
    getComprehensiveSelector: function (node) {
      if (!node || node.nodeType !== 1) return null;

      const tag = node.tagName.toLowerCase();
      const escapeCSS = (str) =>
        CSS.escape
          ? CSS.escape(str)
          : str.replace(/([!"#$%&'()*+,.\/:;<=>?@[\]^`{|}~])/g, "\\$1");

      if (node.id) {
        return `${tag}#${escapeCSS(node.id)}`;
      }

      if (node.classList && node.classList.length > 0) {
        for (const cls of node.classList) {
          const testSelector = `${tag}.${escapeCSS(cls)}`;
          if (document.querySelectorAll(testSelector).length === 1) {
            return testSelector;
          }
        }
        return `${tag}.${escapeCSS(node.classList[0])}`;
      }

      // Try data-* attribute fallback
      const dataAttr = Array.from(node.attributes || []).find((attr) =>
        attr.name.startsWith("data-")
      );
      if (dataAttr) {
        return `${tag}[${dataAttr.name}="${escapeCSS(dataAttr.value)}"]`;
      }

      // Fallback to nth-child
      if (node.parentElement) {
        const siblings = Array.from(node.parentElement.children);
        const index = siblings.indexOf(node) + 1;
        return `${tag}:nth-child(${index})`;
      }

      return tag;
    },

    /**
     * Categorize blocked content by type
     */
    categorizeBlockedContent: function (item, itemType) {
      const categories = [];

      switch (itemType) {
        case "cookie":
          // Use existing cookie categorization
          const cookieCategory = this.getCookieCategory(item.name);
          categories.push(cookieCategory);
          break;

        case "script":
        case "iframe":
        case "request":
          // Categorize by domain
          const domain = item.domain.toLowerCase();

          // Check exact domain match first
          if (this.DOMAIN_CATEGORIES[domain]) {
            categories.push(...this.DOMAIN_CATEGORIES[domain]);
          } else {
            // Check for subdomain matches
            for (const [mappedDomain, domainCategories] of Object.entries(
              this.DOMAIN_CATEGORIES
            )) {
              if (
                domain.endsWith("." + mappedDomain) ||
                domain === mappedDomain
              ) {
                categories.push(...domainCategories);
                break;
              }
            }
          }

          // Default to marketing if no specific categorization
          if (categories.length === 0) {
            categories.push("marketing");
          }
          break;
      }

      return categories;
    },

    /**
     * Check if item has consent
     */
    hasConsentForItem: function (item, itemType) {
      if (!window.CM_CONSENT_STATE.given) {
        return false;
      }

      const itemCategories = this.categorizeBlockedContent(item, itemType);
      const consentData = window.CM_CONSENT_STATE.data;

      // Item needs consent for ALL its categories (AND logic)
      // OR you could use ANY category (OR logic) - depends on your privacy needs

      // Using ANY logic (more permissive - if any category is consented, allow)
      return itemCategories.some((category) => consentData[category] === true);

      // Alternative: ALL logic (more restrictive - all categories must be consented)
      // return itemCategories.every(category => consentData[category] === true);
    },

    /**
     * Extract domain from element attributes
     */
    extractDomainFromAttributes: function (attributes, elementType) {
      const src = attributes.src || attributes.href || "";
      if (!src) return "";

      try {
        return new URL(src, window.location.href).hostname;
      } catch (e) {
        return "";
      }
    },

    /**
     * Generate random ID
     */
    generateRandomId: function (prefix = "cm") {
      return prefix + "_" + Math.random().toString(36).substr(2, 9);
    },

    /**
     * Deep clone object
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
     * Sanitize HTML string
     */
    sanitizeHTML: function (str) {
      const temp = document.createElement("div");
      temp.textContent = str;
      return temp.innerHTML;
    },

    /**
     * Check if string is valid URL
     */
    isValidURL: function (string) {
      try {
        new URL(string);
        return true;
      } catch (_) {
        return false;
      }
    },

    /**
     * Get current timestamp
     */
    getCurrentTimestamp: function () {
      return Date.now();
    },

    /**
     * Format timestamp for display
     */
    formatTimestamp: function (timestamp) {
      return new Date(timestamp).toLocaleString();
    },

    /**
     * Check if element is visible
     */
    isElementVisible: function (element) {
      if (!element || !element.isConnected) return false;

      try {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();

        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          style.opacity !== "0" &&
          rect.width > 0 &&
          rect.height > 0
        );
      } catch (e) {
        return false;
      }
    },

    /**
     * Debounce function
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
     * Throttle function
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
  };
})();
