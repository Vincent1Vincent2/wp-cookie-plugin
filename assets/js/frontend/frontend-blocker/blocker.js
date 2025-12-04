/**
 * CRITICAL: Immediate Cookie Blocker - Must load BEFORE all other scripts
 * This script should be loaded in the <head> before any tracking scripts
 * File: assets/js/frontend-blocker/blocker.js
 * Version: 2.1
 */

(function () {
  ("use strict");

  /**
   * Main Frontend Blocker Object
   */
  window.CookieManagerFrontendBlocker = {
    // Core state variables
    initialized: false,
    originalDescriptor: null,

    // Module references
    actions: null,
    ajax: null,
    modal: null,
    results: null,
    utils: null,

    /**
     * Initialize all blocker functionality
     */
    init: function () {
      if (this.initialized) return;

      console.log("cm Frontend Blocker: Initializing...");

      // Initialize global state first
      this.initializeGlobalState();

      // Initialize modules
      this.initModules();

      // Check for existing consent
      this.checkExistingConsent();

      // Set up blocking mechanisms
      this.setupCookieInterceptor();
      this.setupScriptBlocking();
      this.setupIframeBlocking();
      this.setupNetworkBlocking();
      this.setupMutationObserver();

      // Test the interceptor
      this.testInterceptor();

      this.initialized = true;
      console.log("cm Frontend Blocker: Initialized successfully");
    },

    /**
     * Initialize global state variables
     */
    initializeGlobalState: function () {
      // Global state for consent
      window.CM_CONSENT_STATE = {
        given: false,
        data: {},
        timestamp: null,
      };

      // Track blocked items for later unblocking with proper ordering
      window.CM_BLOCKED_ITEMS = {
        cookies: [],
        scripts: [],
        iframes: [],
        requests: [],
      };

      // Track element order within parents for proper restoration
      window.CM_PARENT_ORDERS = new Map();
      window.CM_RESTORATION_IN_PROGRESS = false;
      window.CM_RESTORED_ELEMENTS = new Set();
    },

    /**
     * Initialize all blocker modules
     */
    initModules: function () {
      // Initialize utils first (other modules depend on it)
      if (typeof CookieManagerBlockerUtils !== "undefined") {
        this.utils = CookieManagerBlockerUtils;
        this.utils.init(this);
      }

      // Initialize other modules
      if (typeof CookieManagerBlockerActions !== "undefined") {
        this.actions = CookieManagerBlockerActions;
        this.actions.init(this);
      }

      if (typeof CookieManagerBlockerAjax !== "undefined") {
        this.ajax = CookieManagerBlockerAjax;
        this.ajax.init(this);
      }

      if (typeof CookieManagerBlockerModal !== "undefined") {
        this.modal = CookieManagerBlockerModal;
        this.modal.init(this);
      }

      if (typeof CookieManagerBlockerResults !== "undefined") {
        this.results = CookieManagerBlockerResults;
        this.results.init(this);
      }
    },

    /**
     * Check for existing consent on startup
     */
    checkExistingConsent: function () {
      if (!this.utils) return false;

      const consent = this.utils.getCookie("cm_consent");
      if (consent) {
        try {
          const consentData = JSON.parse(consent);
          window.CM_CONSENT_STATE = {
            given: true,
            data: consentData,
            timestamp: Date.now(),
          };
          console.log("cm: Found existing consent:", consentData);
          return true;
        } catch (e) {
          console.warn("cm: Invalid consent cookie, treating as no consent");
        }
      }
      return false;
    },

    /**
     * Set up document.cookie interceptor
     */
    setupCookieInterceptor: function () {
      if (!this.utils) return;

      // Get original cookie descriptor
      this.originalDescriptor =
        Object.getOwnPropertyDescriptor(Document.prototype, "cookie") ||
        Object.getOwnPropertyDescriptor(HTMLDocument.prototype, "cookie");

      if (this.originalDescriptor && this.originalDescriptor.set) {
        const self = this;

        Object.defineProperty(document, "cookie", {
          get: function () {
            return self.originalDescriptor.get.call(this);
          },
          set: function (cookieString) {
            if (!cookieString || typeof cookieString !== "string") {
              return self.originalDescriptor.set.call(this, cookieString);
            }

            const cookieName = self.utils.extractCookieName(cookieString);

            if (self.utils.isBlockedCookie(cookieName, cookieString)) {
              // Store blocked cookie info
              window.CM_BLOCKED_ITEMS.cookies.push({
                name: cookieName,
                cookieString: cookieString,
                timestamp: Date.now(),
                method: "document.cookie",
                category: self.utils.getCookieCategory(cookieName),
              });

              return; // Block the cookie
            }

            return self.originalDescriptor.set.call(this, cookieString);
          },
          configurable: true,
        });
      }
    },

    /**
     * Set up script blocking from tracking domains
     */
    setupScriptBlocking: function () {
      if (!this.utils) return;

      const self = this;
      const originalCreateElement = document.createElement;

      document.createElement = function (tagName) {
        const element = originalCreateElement.call(this, tagName);

        if (tagName.toLowerCase() === "script") {
          const originalSetAttribute = element.setAttribute;
          element.setAttribute = function (name, value) {
            if (name.toLowerCase() === "src" && value) {
              try {
                const url = new URL(value, window.location.href);
                if (
                  self.utils.isTrackingDomain(url.hostname) &&
                  !self.utils.isConsentGivenForDomain(url.hostname)
                ) {
                  // Store original position reference
                  const originalNextSibling = element.nextSibling;

                  window.CM_BLOCKED_ITEMS.scripts.push({
                    element: element,
                    src: value,
                    domain: url.hostname,
                    timestamp: Date.now(),
                    nextSibling: originalNextSibling,
                    parentElement: element.parentElement,
                  });

                  // Replace with template
                  if (self.actions) {
                    self.actions.storeOriginalElement(element);
                  }
                  return;
                }
              } catch (e) {}
            }
            return originalSetAttribute.call(this, name, value);
          };
        }

        return element;
      };
    },

    /**
     * Set up iframe blocking from tracking domains
     */
    setupIframeBlocking: function () {
      if (!this.utils) return;

      const self = this;

      if (HTMLIFrameElement.prototype.hasOwnProperty("src")) {
        const descriptor = Object.getOwnPropertyDescriptor(
          HTMLIFrameElement.prototype,
          "src"
        );
        if (descriptor && descriptor.set) {
          const originalSetter = descriptor.set;
          Object.defineProperty(HTMLIFrameElement.prototype, "src", {
            set: function (value) {
              if (value) {
                try {
                  const url = new URL(value, window.location.href);
                  if (
                    self.utils.isTrackingDomain(url.hostname) &&
                    !self.utils.isConsentGivenForDomain(url.hostname)
                  ) {
                    // Store original position reference
                    const originalNextSibling = this.nextSibling;

                    window.CM_BLOCKED_ITEMS.iframes.push({
                      element: this,
                      src: value,
                      domain: url.hostname,
                      timestamp: Date.now(),
                      nextSibling: originalNextSibling,
                      parentElement: this.parentElement,
                    });

                    // Replace with template
                    if (self.actions) {
                      self.actions.storeOriginalElement(this);
                    }
                    return;
                  }
                } catch (e) {}
              }
              return originalSetter.call(this, value);
            },
            get: descriptor.get,
            configurable: true,
          });
        }
      }
    },

    /**
     * Set up network request blocking (fetch and XMLHttpRequest)
     */
    setupNetworkBlocking: function () {
      if (!this.utils) return;

      const self = this;

      // Intercept fetch API
      if (typeof window.fetch === "function") {
        const originalFetch = window.fetch.bind(window);
        window.fetch = function (...args) {
          const url = args[0];
          if (typeof url === "string") {
            try {
              const urlObj = new URL(url, window.location.href);
              if (
                self.utils.isTrackingDomain(urlObj.hostname) &&
                !self.utils.isConsentGivenForDomain(urlObj.hostname)
              ) {
                window.CM_BLOCKED_ITEMS.requests.push({
                  url: url,
                  domain: urlObj.hostname,
                  method: "fetch",
                  timestamp: Date.now(),
                });
                return Promise.reject(
                  new Error("cm: Tracking request blocked")
                );
              }
            } catch (e) {}
          }
          return originalFetch(...args);
        };
      }

      // Intercept XMLHttpRequest
      const originalXHROpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (method, url, ...args) {
        if (typeof url === "string") {
          try {
            const urlObj = new URL(url, window.location.href);
            if (
              self.utils.isTrackingDomain(urlObj.hostname) &&
              !self.utils.isConsentGivenForDomain(urlObj.hostname)
            ) {
              this._cmBlocked = true;
              this._cmBlockedDomain = urlObj.hostname;
              window.CM_BLOCKED_ITEMS.requests.push({
                url: url,
                domain: urlObj.hostname,
                method: "xhr",
                timestamp: Date.now(),
              });
              return;
            }
          } catch (e) {}
        }
        return originalXHROpen.call(this, method, url, ...args);
      };

      const originalXHRSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function (...args) {
        if (this._cmBlocked) {
          return;
        }
        return originalXHRSend.apply(this, args);
      };
    },

    /**
     * Set up MutationObserver for dynamically inserted elements
     */
    setupMutationObserver: function () {
      if (typeof MutationObserver === "undefined" || !this.utils) return;

      const self = this;

      const observer = new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
          mutation.addedNodes.forEach(function (node) {
            if (node.nodeType === 1) {
              // Element node
              self.handleDynamicElement(node);
            }
          });
        });
      });

      // Start observing immediately
      if (document.documentElement) {
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
        });
      } else {
        document.addEventListener("DOMContentLoaded", function () {
          observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
          });
        });
      }
    },

    /**
     * Handle dynamically inserted elements
     */
    handleDynamicElement: function (node) {
      if (!this.utils) return;

      // Check iframes
      if (node.tagName === "IFRAME" && node.src) {
        // Skip if restoration is in progress or element is protected
        if (
          window.CM_RESTORATION_IN_PROGRESS ||
          window.CM_RESTORED_ELEMENTS.has(node)
        ) {
          console.log(
            `🛡️ cm: Skipping MutationObserver blocking for protected iframe: ${node.src}`
          );
          return;
        }

        try {
          const url = new URL(node.src, window.location.href);
          if (
            this.utils.isTrackingDomain(url.hostname) &&
            !this.utils.isConsentGivenForDomain(url.hostname)
          ) {
            console.log(
              `🚫 cm: MutationObserver blocking new iframe: ${node.src}`
            );

            // Track position before removal
            const nextElementSibling = this.utils.getNextElementSibling(node);
            const prevElementSibling =
              this.utils.getPreviousElementSibling(node);
            const orderIndex = this.utils.assignOrderIndex(node);

            window.CM_BLOCKED_ITEMS.iframes.push({
              element: node,
              src: node.src,
              domain: url.hostname,
              timestamp: Date.now(),
              removed: true,
              parentElement: node.parentElement,
              nextSibling: node.nextSibling,

              // Element-only position data with ordering
              position: {
                elementIndex: this.utils.getElementIndex(node),
                orderIndex: orderIndex,
                parentSelector: this.utils.getComprehensiveSelector(
                  node.parentElement
                ),
                parentTag: node.parentElement?.tagName,
                parentId: node.parentElement?.id,
                parentClass: node.parentElement?.className,

                nextElementSelector:
                  this.utils.getComprehensiveSelector(nextElementSibling),
                nextElementTag: nextElementSibling?.tagName || null,
                nextElementId: nextElementSibling?.id || null,

                prevElementSelector:
                  this.utils.getComprehensiveSelector(prevElementSibling),
                prevElementTag: prevElementSibling?.tagName || null,
                prevElementId: prevElementSibling?.id || null,

                grandParentSelector: this.utils.getComprehensiveSelector(
                  node.parentElement?.parentElement
                ),
                grandParentTag:
                  node.parentElement?.parentElement?.tagName || null,

                indexAmongSameTag: Array.from(
                  node.parentElement?.getElementsByTagName(node.tagName) || []
                ).indexOf(node),

                totalElementsInParent: node.parentElement
                  ? node.parentElement.children.length
                  : 0,
              },
            });

            node.remove();
          } else {
            console.log(
              `✅ cm: MutationObserver allowing iframe: ${node.src} (consent given)`
            );
          }
        } catch (e) {}
      }

      // Check scripts
      if (node.tagName === "SCRIPT" && node.src) {
        // Skip if restoration is in progress
        if (window.CM_RESTORATION_IN_PROGRESS) {
          console.log(
            `🛡️ cm: Skipping MutationObserver blocking for restored script: ${node.src}`
          );
          return;
        }

        try {
          const url = new URL(node.src, window.location.href);
          if (
            this.utils.isTrackingDomain(url.hostname) &&
            !this.utils.isConsentGivenForDomain(url.hostname)
          ) {
            console.log(
              `🚫 cm: MutationObserver blocking new script: ${node.src}`
            );

            // Track position before removal
            const nextElementSibling = this.utils.getNextElementSibling(node);
            const prevElementSibling =
              this.utils.getPreviousElementSibling(node);
            const orderIndex = this.utils.assignOrderIndex(node);

            window.CM_BLOCKED_ITEMS.scripts.push({
              element: node,
              src: node.src,
              domain: url.hostname,
              timestamp: Date.now(),
              removed: true,

              // Element-only position data with ordering
              position: {
                elementIndex: this.utils.getElementIndex(node),
                orderIndex: orderIndex,
                parentSelector: this.utils.getComprehensiveSelector(
                  node.parentElement
                ),
                parentTag: node.parentElement?.tagName,
                parentId: node.parentElement?.id,
                parentClass: node.parentElement?.className,

                nextElementSelector:
                  this.utils.getComprehensiveSelector(nextElementSibling),
                nextElementTag: nextElementSibling?.tagName || null,
                nextElementId: nextElementSibling?.id || null,

                prevElementSelector:
                  this.utils.getComprehensiveSelector(prevElementSibling),
                prevElementTag: prevElementSibling?.tagName || null,

                grandParentSelector: this.utils.getComprehensiveSelector(
                  node.parentElement?.parentElement
                ),
                grandParentTag:
                  node.parentElement?.parentElement?.tagName || null,

                indexAmongSameTag: Array.from(
                  node.parentElement?.getElementsByTagName(node.tagName) || []
                ).indexOf(node),

                totalElementsInParent: node.parentElement
                  ? node.parentElement.children.length
                  : 0,
              },
            });

            node.remove();
          } else {
            console.log(
              `✅ cm: MutationObserver allowing script: ${node.src} (consent given)`
            );
          }
        } catch (e) {}
      }
    },

    /**
     * Test the cookie interceptor
     */
    testInterceptor: function () {
      setTimeout(() => {
        try {
          document.cookie = "_test_ga=blocked;domain=.google.com";
          document.cookie = "_test_allowed=ok";

          const hasBlocked = document.cookie.includes("_test_ga=blocked");
          const hasAllowed = document.cookie.includes("_test_allowed=ok");

          if (hasBlocked) {
            console.warn("⚠️ cm: Test tracking cookie was NOT blocked!");
          } else {
            console.log("✅ cm: Cookie blocking is working correctly");
          }

          if (hasAllowed) {
            // Clean up
            document.cookie =
              "_test_allowed=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/";
          }
        } catch (e) {
          console.warn("cm: Error testing interceptor:", e);
        }
      }, 100);
    },

    /**
     * Update consent (called by external consent manager)
     */
    updateConsent: function (consentData) {
      if (this.actions) {
        this.actions.updateConsent(consentData);
      } else {
        // Fallback if actions module not available
        window.CM_CONSENT_STATE = {
          given: true,
          data: consentData,
          timestamp: Date.now(),
        };
      }
    },

    /**
     * Get current stats
     */
    getStats: function () {
      if (this.results) {
        return this.results.getStats();
      }

      // Fallback stats
      return {
        cookies: window.CM_BLOCKED_ITEMS?.cookies?.length || 0,
        scripts: window.CM_BLOCKED_ITEMS?.scripts?.length || 0,
        iframes: window.CM_BLOCKED_ITEMS?.iframes?.length || 0,
        requests: window.CM_BLOCKED_ITEMS?.requests?.length || 0,
        consentGiven: window.CM_CONSENT_STATE?.given || false,
      };
    },

    /**
     * Show blocking statistics modal
     */
    showStats: function () {
      if (this.modal && this.results) {
        const stats = this.results.getDetailedStats();
        this.modal.showStatisticsModal(stats);
      } else {
        console.log("Current blocking stats:", this.getStats());
      }
    },

    /**
     * Public API
     */
    api: {
      updateConsent: function (consentData) {
        return CookieManagerFrontendBlocker.updateConsent(consentData);
      },
      getStats: function () {
        return CookieManagerFrontendBlocker.getStats();
      },
      showStats: function () {
        return CookieManagerFrontendBlocker.showStats();
      },
      testCookie: function (cookieName, cookieString) {
        if (CookieManagerFrontendBlocker.results) {
          return CookieManagerFrontendBlocker.results.testCookie(
            cookieName,
            cookieString
          );
        }
        return false;
      },
      getConsentState: function () {
        return window.CM_CONSENT_STATE;
      },
      reset: function () {
        if (CookieManagerFrontendBlocker.results) {
          CookieManagerFrontendBlocker.results.resetBlockerState();
        }
      },
    },
  };

  // Initialize immediately (critical for blocking)
  CookieManagerFrontendBlocker.init();

  // Global access for consent updates
  window.cm_UPDATE_CONSENT = function (consentData) {
    CookieManagerFrontendBlocker.updateConsent(consentData);
  };

  // Global API access
  window.CMBlocker = CookieManagerFrontendBlocker.api;

  // Keep legacy CM_DEBUG for backward compatibility
  // (Results module will override this with more functionality)
})();
