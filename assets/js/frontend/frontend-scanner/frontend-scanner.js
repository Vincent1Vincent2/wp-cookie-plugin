/**
 * Cookie Manager - Frontend Cookie Scanner
 * File: assets/js/frontend-scanner.js
 *
 * Real-time cookie detection and scanning functionality
 */

(function ($) {
  "use strict";

  // Initialize when document is ready
  $(document).ready(function () {
    CookieManagerScanner.init();
  });

  /**
   * Frontend Cookie Scanner Object
   */
  window.CookieManagerScanner = {
    settings: {},
    scanningActive: false,
    foundCookies: new Map(),
    detectionMethods: [
      "document_cookie",
      "set_cookie_calls",
      "third_party_scripts",
      "local_storage",
      "session_storage",
    ],

    /**
     * Initialize scanner
     */
    init: function () {
      this.settings = window.cmScanner || {};

      // Only start if explicitly requested or if scan is in progress
      if (this.settings.scanInProgress || this.shouldAutoScan()) {
        this.startRealTimeScanning();
      }

      this.bindEvents();
      this.interceptCookieOperations();
      this.scanThirdPartyScripts();
    },

    /**
     * Check if auto-scanning should be enabled
     */
    shouldAutoScan: function () {
      // Only auto-scan if user has admin capabilities and is on admin pages
      return (
        window.location.href.includes("wp-admin") &&
        this.settings.nonce &&
        this.settings.ajaxUrl
      );
    },

    /**
     * Bind scanner events
     */
    bindEvents: function () {
      // Listen for admin scanning requests
      $(document).on("cm:start-scan", this.startRealTimeScanning.bind(this));
      $(document).on("cm:stop-scan", this.stopRealTimeScanning.bind(this));

      // Listen for cookie changes
      $(document).on(
        "cm:cookie-detected",
        this.handleCookieDetected.bind(this)
      );

      // Scan on DOM changes (for dynamic content)
      if (window.MutationObserver) {
        this.observeDOM();
      }
    },

    /**
     * Start real-time cookie scanning
     */
    startRealTimeScanning: function () {
      if (this.scanningActive) return;

      console.log("Cookie Manager: Starting real-time cookie scanning...");
      this.scanningActive = true;

      // Initial scan
      this.performInitialScan();

      // Set up periodic scanning
      this.scanInterval = setInterval(() => {
        this.scanForNewCookies();
      }, 2000); // Scan every 2 seconds

      // Report progress
      this.reportScanProgress();
    },

    /**
     * Stop real-time scanning
     */
    stopRealTimeScanning: function () {
      if (!this.scanningActive) return;

      console.log("Cookie Manager: Stopping real-time cookie scanning...");
      this.scanningActive = false;

      if (this.scanInterval) {
        clearInterval(this.scanInterval);
        this.scanInterval = null;
      }

      // Send final results
      this.sendFoundCookies();
    },

    /**
     * Perform initial comprehensive scan
     */
    performInitialScan: function () {
      // Scan existing cookies
      this.scanDocumentCookies();

      // Scan localStorage and sessionStorage
      this.scanWebStorage();

      // Scan for third-party scripts
      this.scanThirdPartyScripts();

      // Scan for inline JavaScript cookie operations
      this.scanInlineScripts();

      console.log(
        `Cookie Manager: Initial scan found ${this.foundCookies.size} cookies`
      );
    },

    /**
     * Scan document.cookie for existing cookies
     */
    scanDocumentCookies: function () {
      const cookies = document.cookie.split(";");

      cookies.forEach((cookie) => {
        const trimmed = cookie.trim();
        if (trimmed) {
          const [name, value] = trimmed.split("=");
          if (name && name.trim()) {
            this.addFoundCookie({
              name: name.trim(),
              value: value ? value.trim() : "",
              domain: window.location.hostname,
              path: "/",
              detection_method: "document_cookie",
              timestamp: Date.now(),
            });
          }
        }
      });
    },

    /**
     * Scan web storage (localStorage and sessionStorage)
     */
    scanWebStorage: function () {
      // Check localStorage
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key) {
            this.addFoundCookie({
              name: key,
              value: localStorage.getItem(key) || "",
              domain: window.location.hostname,
              path: "/",
              detection_method: "local_storage",
              storage_type: "localStorage",
              timestamp: Date.now(),
            });
          }
        }
      } catch (e) {
        console.warn("Cookie Manager: Could not access localStorage");
      }

      // Check sessionStorage
      try {
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          if (key && key) {
            this.addFoundCookie({
              name: key,
              value: sessionStorage.getItem(key) || "",
              domain: window.location.hostname,
              path: "/",
              detection_method: "session_storage",
              storage_type: "sessionStorage",
              timestamp: Date.now(),
            });
          }
        }
      } catch (e) {
        console.warn("Cookie Manager: Could not access sessionStorage");
      }
    },

    /**
     * Scan for third-party scripts
     */
    scanThirdPartyScripts: function () {
      const scripts = document.querySelectorAll("script[src]");
      const knownServices = this.getKnownServices();

      scripts.forEach((script) => {
        const src = script.src;
        if (src) {
          const service = this.identifyService(src, knownServices);
          if (service) {
            service.cookies.forEach((cookieName) => {
              this.addFoundCookie({
                name: cookieName,
                value: "",
                domain: this.extractDomain(src),
                path: "/",
                detection_method: "third_party_script",
                service: service.name,
                category: service.category,
                script_url: src,
                timestamp: Date.now(),
              });
            });
          }
        }
      });
    },

    /**
     * Scan inline scripts for cookie operations
     */
    scanInlineScripts: function () {
      const scripts = document.querySelectorAll("script:not([src])");
      const cookiePatterns = [
        /document\.cookie\s*=\s*['"](.*?)['"]/gi,
        /\.cookie\(['"]([^'"]+)['"]/gi,
        /setCookie\(['"]([^'"]+)['"]/gi,
        /Cookies\.set\(['"]([^'"]+)['"]/gi,
      ];

      scripts.forEach((script) => {
        const content = script.textContent || script.innerHTML;

        cookiePatterns.forEach((pattern) => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const cookieString = match[1];
            const cookieData = this.parseJavaScriptCookie(cookieString);

            if (cookieData && cookieData.name) {
              this.addFoundCookie({
                ...cookieData,
                detection_method: "inline_javascript",
                timestamp: Date.now(),
              });
            }
          }
        });
      });
    },

    /**
     * Intercept cookie operations for real-time detection
     */
    interceptCookieOperations: function () {
      // Intercept document.cookie setter
      const originalCookieDescriptor =
        Object.getOwnPropertyDescriptor(Document.prototype, "cookie") ||
        Object.getOwnPropertyDescriptor(HTMLDocument.prototype, "cookie");

      if (originalCookieDescriptor && originalCookieDescriptor.configurable) {
        Object.defineProperty(document, "cookie", {
          get: originalCookieDescriptor.get,
          set: function (val) {
            // Parse the cookie being set
            const cookieData = CookieManagerScanner.parseSetCookie(val);
            if (cookieData && cookieData.name) {
              CookieManagerScanner.addFoundCookie({
                ...cookieData,
                detection_method: "document_cookie_set",
                timestamp: Date.now(),
              });
            }

            // Call original setter
            return originalCookieDescriptor.set.call(this, val);
          },
          enumerable: true,
          configurable: true,
        });
      }

      // Intercept localStorage and sessionStorage
      this.interceptStorageOperations();
    },

    /**
     * Intercept storage operations
     */
    interceptStorageOperations: function () {
      const originalSetItem = Storage.prototype.setItem;

      Storage.prototype.setItem = function (key, value) {
        if (key) {
          const storageType =
            this === localStorage ? "localStorage" : "sessionStorage";
          CookieManagerScanner.addFoundCookie({
            name: key,
            value: value,
            domain: window.location.hostname,
            path: "/",
            detection_method: "storage_set",
            storage_type: storageType,
            timestamp: Date.now(),
          });
        }

        return originalSetItem.call(this, key, value);
      };
    },

    /**
     * Observe DOM for dynamic content changes
     */
    observeDOM: function () {
      if (!document.body) {
        console.warn(
          "Cookie Manager: Document body not ready for DOM observation"
        );
        return;
      }

      const observer = new MutationObserver((mutations) => {
        if (!this.scanningActive) return;

        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Check for new script tags
              if (node.tagName === "SCRIPT") {
                this.scanSingleScript(node);
              }

              // Check for scripts within added elements
              const scripts =
                node.querySelectorAll && node.querySelectorAll("script");
              if (scripts) {
                scripts.forEach((script) => this.scanSingleScript(script));
              }
            }
          });
        });
      });

      try {
        observer.observe(document.body, {
          childList: true,
          subtree: true,
        });

        this.domObserver = observer;
      } catch (e) {
        console.warn("Cookie Manager: Failed to create DOM observer:", e);
      }
    },

    /**
     * Scan a single script element
     */
    scanSingleScript: function (script) {
      if (script.src) {
        // External script
        const service = this.identifyService(
          script.src,
          this.getKnownServices()
        );
        if (service) {
          service.cookies.forEach((cookieName) => {
            this.addFoundCookie({
              name: cookieName,
              value: "",
              domain: this.extractDomain(script.src),
              path: "/",
              detection_method: "dynamic_script",
              service: service.name,
              category: service.category,
              script_url: script.src,
              timestamp: Date.now(),
            });
          });
        }
      } else {
        // Inline script
        const content = script.textContent || script.innerHTML;
        this.scanScriptContent(content);
      }
    },

    /**
     * Scan script content for cookie operations
     */
    scanScriptContent: function (content) {
      const cookiePatterns = [
        /document\.cookie\s*=\s*['"](.*?)['"]/gi,
        /\.cookie\(['"]([^'"]+)['"]/gi,
        /setCookie\(['"]([^'"]+)['"]/gi,
        /Cookies\.set\(['"]([^'"]+)['"]/gi,
      ];

      cookiePatterns.forEach((pattern) => {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          const cookieString = match[1];
          const cookieData = this.parseJavaScriptCookie(cookieString);

          if (cookieData && cookieData.name) {
            this.addFoundCookie({
              ...cookieData,
              detection_method: "inline_javascript_dynamic",
              timestamp: Date.now(),
            });
          }
        }
      });
    },

    /**
     * Scan for new cookies periodically
     */
    scanForNewCookies: function () {
      const currentCookies = document.cookie.split(";");

      currentCookies.forEach((cookie) => {
        const trimmed = cookie.trim();
        if (trimmed) {
          const [name, value] = trimmed.split("=");
          const cookieName = name ? name.trim() : "";

          if (cookieName && cookieName && !this.foundCookies.has(cookieName)) {
            this.addFoundCookie({
              name: cookieName,
              value: value ? value.trim() : "",
              domain: window.location.hostname,
              path: "/",
              detection_method: "periodic_scan",
              timestamp: Date.now(),
            });
          }
        }
      });
    },

    /**
     * Add found cookie to collection
     */
    addFoundCookie: function (cookieData) {
      const key = cookieData.name;

      if (!this.foundCookies.has(key)) {
        this.foundCookies.set(key, cookieData);

        // Trigger event for real-time updates
        $(document).trigger("cm:cookie-detected", [cookieData]);

        console.log(
          "Cookie Manager: Detected cookie -",
          cookieData.name,
          "(" + cookieData.detection_method + ")"
        );
      }
    },

    /**
     * Handle cookie detection event
     */
    handleCookieDetected: function (event, cookieData) {
      // Update UI or perform additional processing
      if (
        typeof CookieManagerAdmin !== "undefined" &&
        CookieManagerAdmin.updateScanProgress
      ) {
        CookieManagerAdmin.updateScanProgress(this.foundCookies.size);
      }
    },

    /**
     * Parse Set-Cookie string
     */
    parseSetCookie: function (cookieString) {
      const parts = cookieString.split(";");
      const cookiePart = parts[0].trim();

      if (!cookiePart.includes("=")) return null;

      const [name, value] = cookiePart.split("=");

      const cookie = {
        name: name.trim(),
        value: value ? value.trim() : "",
        domain: window.location.hostname,
        path: "/",
        expires: "",
        secure: false,
        httponly: false,
        samesite: "",
      };

      // Parse attributes
      for (let i = 1; i < parts.length; i++) {
        const part = parts[i].trim().toLowerCase();

        if (part.startsWith("domain=")) {
          cookie.domain = part.substring(7);
        } else if (part.startsWith("path=")) {
          cookie.path = part.substring(5);
        } else if (part.startsWith("expires=")) {
          cookie.expires = part.substring(8);
        } else if (part === "secure") {
          cookie.secure = true;
        } else if (part === "httponly") {
          cookie.httponly = true;
        } else if (part.startsWith("samesite=")) {
          cookie.samesite = part.substring(9);
        }
      }

      return cookie;
    },

    /**
     * Parse JavaScript cookie string
     */
    parseJavaScriptCookie: function (cookieString) {
      const [name, ...rest] = cookieString.split("=");
      return {
        name: name.trim(),
        value: rest.join("=").trim(),
        domain: window.location.hostname,
        path: "/",
      };
    },

    /**
     * Get known services and their cookie patterns
     */
    getKnownServices: function () {
      return {
        google_analytics: {
          name: "Google Analytics",
          category: "analytics",
          domains: ["google-analytics.com", "googletagmanager.com"],
          patterns: ["ga.js", "analytics.js", "gtag/js", "gtm.js"],
          cookies: [
            "_ga",
            "_gid",
            "_gat",
            "__utma",
            "__utmb",
            "__utmc",
            "__utmt",
            "__utmz",
          ],
        },
        google_ads: {
          name: "Google Ads",
          category: "marketing",
          domains: ["doubleclick.net", "googleadservices.com"],
          patterns: ["conversion.js", "adnxs.com"],
          cookies: ["_gcl_au", "_gcl_aw", "_gcl_dc", "IDE", "DSID"],
        },
        facebook: {
          name: "Facebook Pixel",
          category: "marketing",
          domains: ["facebook.com", "connect.facebook.net"],
          patterns: ["fbevents.js", "all.js"],
          cookies: ["_fbp", "_fbc", "fr", "sb", "datr"],
        },
        youtube: {
          name: "YouTube",
          category: "functional",
          domains: ["youtube.com", "youtube-nocookie.com"],
          patterns: ["iframe_api"],
          cookies: ["VISITOR_INFO1_LIVE", "YSC", "PREF", "CONSENT"],
        },
        hotjar: {
          name: "Hotjar",
          category: "analytics",
          domains: ["hotjar.com", "hotjar.io"],
          patterns: ["static.hotjar.com"],
          cookies: [
            "_hjid",
            "_hjFirstSeen",
            "_hjIncludedInPageviewSample",
            "_hjSessionUser_",
          ],
        },
        stripe: {
          name: "Stripe",
          category: "necessary",
          domains: ["stripe.com", "js.stripe.com"],
          patterns: ["stripe.js"],
          cookies: ["__stripe_mid", "__stripe_sid"],
        },
        paypal: {
          name: "PayPal",
          category: "necessary",
          domains: ["paypal.com", "paypalobjects.com"],
          patterns: ["paypal"],
          cookies: ["LANG", "x-pp-s", "nsid"],
        },
        woocommerce: {
          name: "WooCommerce",
          category: "necessary",
          domains: [],
          patterns: [],
          cookies: [
            "woocommerce_cart_hash",
            "woocommerce_items_in_cart",
            "wp_woocommerce_session_",
          ],
        },
        wordpress: {
          name: "WordPress",
          category: "necessary",
          domains: [],
          patterns: [],
          cookies: [
            "wordpress_logged_in_",
            "wordpress_sec_",
            "wp-settings-",
            "wordpress_test_cookie",
          ],
        },
      };
    },

    /**
     * Identify service from script URL
     */
    identifyService: function (url, services) {
      for (const [key, service] of Object.entries(services)) {
        // Check domains
        for (const domain of service.domains) {
          if (url.includes(domain)) {
            return service;
          }
        }

        // Check patterns
        for (const pattern of service.patterns) {
          if (url.includes(pattern)) {
            return service;
          }
        }
      }

      return null;
    },

    /**
     * Extract domain from URL
     */
    extractDomain: function (url) {
      try {
        return new URL(url).hostname;
      } catch (e) {
        return window.location.hostname;
      }
    },

    /**
     * Report scan progress to backend
     */
    reportScanProgress: function () {
      if (!this.scanningActive) return;

      if (!this.settings.nonce || !this.settings.ajaxUrl) {
        console.warn(
          "Cookie Manager: Scanner settings not properly configured"
        );
        return;
      }

      const data = {
        action: "cm_scan_page",
        nonce: this.settings.nonce,
        url: window.location.href,
        cookies: JSON.stringify(Array.from(this.foundCookies.values())),
      };

      $.ajax({
        url: this.settings.ajaxUrl,
        type: "POST",
        data: data,
        timeout: 10000, // 10 second timeout
        success: function (response) {
          if (response.success) {
            console.log("Cookie Manager: Scan progress reported");
          } else {
            console.warn(
              "Cookie Manager: Server rejected scan progress:",
              response.data?.message
            );
          }
        },
        error: function (xhr, status, error) {
          console.warn(
            "Cookie Manager: Failed to report scan progress:",
            error
          );
        },
      });

      // Schedule next report
      if (this.scanningActive) {
        setTimeout(() => {
          this.reportScanProgress();
        }, 5000); // Report every 5 seconds
      }
    },

    /**
     * Send all found cookies to backend
     */
    sendFoundCookies: function () {
      if (this.foundCookies.size === 0) return;

      if (!this.settings.nonce || !this.settings.ajaxUrl) {
        console.warn(
          "Cookie Manager: Cannot send cookies - settings not configured"
        );
        return;
      }

      const data = {
        action: "cm_scan_page",
        nonce: this.settings.nonce,
        url: window.location.href,
        cookies: JSON.stringify(Array.from(this.foundCookies.values())),
      };

      $.ajax({
        url: this.settings.ajaxUrl,
        type: "POST",
        data: data,
        timeout: 15000, // 15 second timeout for final send
        success: function (response) {
          if (response.success) {
            console.log("Cookie Manager: Final scan results sent");
          } else {
            console.warn(
              "Cookie Manager: Server rejected final results:",
              response.data?.message
            );
          }
        },
        error: function (xhr, status, error) {
          console.error("Cookie Manager: Failed to send scan results:", error);
        },
      });
    },

    /**
     * Get scan results
     */
    getScanResults: function () {
      return {
        total: this.foundCookies.size,
        cookies: Array.from(this.foundCookies.values()),
        byMethod: this.groupByDetectionMethod(),
        byCategory: this.groupByCategory(),
      };
    },

    /**
     * Group cookies by detection method
     */
    groupByDetectionMethod: function () {
      const groups = {};

      this.foundCookies.forEach((cookie) => {
        const method = cookie.detection_method;
        if (!groups[method]) {
          groups[method] = [];
        }
        groups[method].push(cookie);
      });

      return groups;
    },

    /**
     * Group cookies by category
     */
    groupByCategory: function () {
      const groups = {};

      this.foundCookies.forEach((cookie) => {
        const category = cookie.category || "other";
        if (!groups[category]) {
          groups[category] = [];
        }
        groups[category].push(cookie);
      });

      return groups;
    },

    /**
     * Clear scan results
     */
    clearResults: function () {
      this.foundCookies.clear();
      console.log("Cookie Manager: Scan results cleared");
    },

    /**
     * Cleanup scanner
     */
    cleanup: function () {
      this.stopRealTimeScanning();

      if (this.domObserver) {
        this.domObserver.disconnect();
        this.domObserver = null;
      }

      this.clearResults();
    },
  };

  // Global API for external access
  window.CookieManagerScannerAPI = {
    startScan: function () {
      return CookieManagerScanner.startRealTimeScanning();
    },

    stopScan: function () {
      return CookieManagerScanner.stopRealTimeScanning();
    },

    getResults: function () {
      return CookieManagerScanner.getScanResults();
    },

    isScanning: function () {
      return CookieManagerScanner.scanningActive;
    },
  };

  // Cleanup on page unload
  $(window).on("beforeunload", function () {
    if (CookieManagerScanner.scanningActive) {
      CookieManagerScanner.sendFoundCookies();
    }
    CookieManagerScanner.cleanup();
  });
})(jQuery);
