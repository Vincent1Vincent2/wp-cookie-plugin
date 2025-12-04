/**
 * Cookie Manager - Frontend Blocker Results Module
 * File: assets/js/frontend-blocker/blocker-results.js
 * Version: 2.1
 */

(function () {
  "use strict";

  /**
   * Blocker Results Module
   */
  window.CookieManagerBlockerResults = {
    // Reference to main blocker object
    blocker: null,
    utils: null,

    /**
     * Initialize results module
     */
    init: function (blockerInstance) {
      this.blocker = blockerInstance;
      this.utils = window.CookieManagerBlockerUtils;
      console.log("cm Blocker Results: Initialized");
    },

    /**
     * Get blocked cookies
     */
    getBlockedCookies: function () {
      return window.CM_BLOCKED_ITEMS?.cookies || [];
    },

    /**
     * Get blocked scripts
     */
    getBlockedScripts: function () {
      return window.CM_BLOCKED_ITEMS?.scripts || [];
    },

    /**
     * Get blocked iframes
     */
    getBlockedIframes: function () {
      return window.CM_BLOCKED_ITEMS?.iframes || [];
    },

    /**
     * Get blocked requests
     */
    getBlockedRequests: function () {
      return window.CM_BLOCKED_ITEMS?.requests || [];
    },

    /**
     * Get parent orders tracking data
     */
    getParentOrders: function () {
      return window.CM_PARENT_ORDERS || new Map();
    },

    /**
     * Test if a cookie would be blocked
     */
    testCookie: function (cookieName, cookieString = "") {
      if (!this.utils) return false;
      return this.utils.isBlockedCookie(
        cookieName,
        cookieString || `${cookieName}=test`
      );
    },

    /**
     * Get comprehensive statistics
     */
    getStats: function () {
      const cookies = this.getBlockedCookies();
      const scripts = this.getBlockedScripts();
      const iframes = this.getBlockedIframes();
      const requests = this.getBlockedRequests();

      return {
        cookies: cookies.length,
        scripts: scripts.length,
        iframes: iframes.length,
        requests: requests.length,
        total:
          cookies.length + scripts.length + iframes.length + requests.length,
        consentGiven: window.CM_CONSENT_STATE?.given || false,
        consentData: window.CM_CONSENT_STATE?.data || {},
        parentOrdersTracked: this.getParentOrders().size,
        restorationInProgress: window.CM_RESTORATION_IN_PROGRESS || false,
        protectedElements: window.CM_RESTORED_ELEMENTS?.size || 0,
      };
    },

    /**
     * Get current consent state
     */
    getConsentState: function () {
      return (
        window.CM_CONSENT_STATE || {
          given: false,
          data: {},
          timestamp: null,
        }
      );
    },

    /**
     * Test element positioning logic
     */
    testElementPositioning: function (selector = 'iframe[src*="youtube.com"]') {
      if (!this.utils) return null;

      const element = document.querySelector(selector);
      if (!element) {
        return {
          error: `No element found with selector: ${selector}`,
          suggestion: "Try a different selector or ensure the element exists",
        };
      }

      console.group("🔍 Testing Element Position Logic");

      const elementIndex = this.utils.getElementIndex(element);
      const nextElementSibling = this.utils.getNextElementSibling(element);
      const prevElementSibling = this.utils.getPreviousElementSibling(element);
      const parentKey = this.utils.getParentOrderKey(element);

      // Show parent order info
      const parentOrders = this.getParentOrders();
      if (parentOrders.has(parentKey)) {
        const orderInfo = parentOrders.get(parentKey);
        console.log("Parent order info:", orderInfo);
      }

      const result = {
        element,
        elementIndex,
        nextElementSibling,
        prevElementSibling,
        parentKey,
        comprehensiveSelector: this.utils.getComprehensiveSelector(element),
        parentSelector: this.utils.getComprehensiveSelector(
          element.parentElement
        ),
        positionData: {
          elementIndex: elementIndex,
          parentTag: element.parentElement?.tagName,
          parentId: element.parentElement?.id,
          parentClass: element.parentElement?.className,
          nextElementTag: nextElementSibling?.tagName || null,
          nextElementId: nextElementSibling?.id || null,
          prevElementTag: prevElementSibling?.tagName || null,
          prevElementId: prevElementSibling?.id || null,
        },
      };

      console.log("Position test result:", result);
      console.groupEnd();

      return result;
    },

    /**
     * Get detailed blocking statistics by category
     */
    getDetailedStats: function () {
      const stats = this.getStats();
      const cookies = this.getBlockedCookies();
      const scripts = this.getBlockedScripts();
      const iframes = this.getBlockedIframes();
      const requests = this.getBlockedRequests();

      // Categorize by consent categories
      const categorizedStats = {
        analytics: { cookies: 0, scripts: 0, iframes: 0, requests: 0 },
        marketing: { cookies: 0, scripts: 0, iframes: 0, requests: 0 },
        functional: { cookies: 0, scripts: 0, iframes: 0, requests: 0 },
      };

      // Count cookies by category
      cookies.forEach((cookie) => {
        const category =
          this.utils?.getCookieCategory(cookie.name) || "marketing";
        if (categorizedStats[category]) {
          categorizedStats[category].cookies++;
        }
      });

      // Count scripts by domain category
      scripts.forEach((script) => {
        const categories = this.utils?.categorizeBlockedContent(
          script,
          "script"
        ) || ["marketing"];
        categories.forEach((category) => {
          if (categorizedStats[category]) {
            categorizedStats[category].scripts++;
          }
        });
      });

      // Count iframes by domain category
      iframes.forEach((iframe) => {
        const categories = this.utils?.categorizeBlockedContent(
          iframe,
          "iframe"
        ) || ["marketing"];
        categories.forEach((category) => {
          if (categorizedStats[category]) {
            categorizedStats[category].iframes++;
          }
        });
      });

      // Count requests by domain category
      requests.forEach((request) => {
        const categories = this.utils?.categorizeBlockedContent(
          request,
          "request"
        ) || ["marketing"];
        categories.forEach((category) => {
          if (categorizedStats[category]) {
            categorizedStats[category].requests++;
          }
        });
      });

      return {
        ...stats,
        categorized: categorizedStats,
        topDomains: this.getTopBlockedDomains(),
        recentActivity: this.getRecentBlockingActivity(),
      };
    },

    /**
     * Get top blocked domains
     */
    getTopBlockedDomains: function () {
      const domainCounts = {};
      const allItems = [
        ...this.getBlockedScripts(),
        ...this.getBlockedIframes(),
        ...this.getBlockedRequests(),
      ];

      allItems.forEach((item) => {
        if (item.domain) {
          domainCounts[item.domain] = (domainCounts[item.domain] || 0) + 1;
        }
      });

      return Object.entries(domainCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([domain, count]) => ({ domain, count }));
    },

    /**
     * Get recent blocking activity (last 10 minutes)
     */
    getRecentBlockingActivity: function () {
      const tenMinutesAgo = Date.now() - 10 * 60 * 1000;
      const allItems = [
        ...this.getBlockedCookies(),
        ...this.getBlockedScripts(),
        ...this.getBlockedIframes(),
        ...this.getBlockedRequests(),
      ];

      return allItems
        .filter((item) => item.timestamp && item.timestamp > tenMinutesAgo)
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 20);
    },

    /**
     * Generate blocking report
     */
    generateBlockingReport: function () {
      const stats = this.getDetailedStats();
      const consentState = this.getConsentState();

      const report = {
        timestamp: new Date().toISOString(),
        summary: {
          totalBlocked: stats.total,
          consentGiven: stats.consentGiven,
          categories: Object.keys(consentState.data || {}),
        },
        breakdown: {
          cookies: stats.cookies,
          scripts: stats.scripts,
          iframes: stats.iframes,
          requests: stats.requests,
        },
        categorized: stats.categorized,
        topDomains: stats.topDomains,
        recentActivity: stats.recentActivity,
        performance: {
          parentOrdersTracked: stats.parentOrdersTracked,
          restorationInProgress: stats.restorationInProgress,
          protectedElements: stats.protectedElements,
        },
        consentDetails: {
          given: consentState.given,
          timestamp: consentState.timestamp,
          data: consentState.data,
        },
      };

      return report;
    },

    /**
     * Export blocking data as JSON
     */
    exportBlockingData: function () {
      const data = {
        timestamp: new Date().toISOString(),
        cookies: this.getBlockedCookies(),
        scripts: this.getBlockedScripts(),
        iframes: this.getBlockedIframes(),
        requests: this.getBlockedRequests(),
        consentState: this.getConsentState(),
        stats: this.getDetailedStats(),
      };

      const jsonString = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `cookie-manager-blocking-data-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);

      return data;
    },

    /**
     * Monitor blocking performance
     */
    monitorPerformance: function () {
      const startTime = performance.now();
      const startStats = this.getStats();

      return {
        start: () => {
          this.performanceMonitor = {
            startTime: performance.now(),
            startStats: this.getStats(),
          };
        },
        end: () => {
          if (!this.performanceMonitor) return null;

          const endTime = performance.now();
          const endStats = this.getStats();
          const duration = endTime - this.performanceMonitor.startTime;

          const result = {
            duration: Math.round(duration * 100) / 100,
            itemsBlocked:
              endStats.total - this.performanceMonitor.startStats.total,
            breakdown: {
              cookies:
                endStats.cookies - this.performanceMonitor.startStats.cookies,
              scripts:
                endStats.scripts - this.performanceMonitor.startStats.scripts,
              iframes:
                endStats.iframes - this.performanceMonitor.startStats.iframes,
              requests:
                endStats.requests - this.performanceMonitor.startStats.requests,
            },
          };

          delete this.performanceMonitor;
          return result;
        },
      };
    },

    /**
     * Check for potential memory leaks
     */
    checkMemoryUsage: function () {
      const stats = this.getStats();
      const warnings = [];

      // Check for too many blocked items
      if (stats.total > 1000) {
        warnings.push(`High number of blocked items: ${stats.total}`);
      }

      // Check for too many parent orders
      if (stats.parentOrdersTracked > 100) {
        warnings.push(
          `High number of tracked parent orders: ${stats.parentOrdersTracked}`
        );
      }

      // Check for stuck restoration
      if (stats.restorationInProgress && window.CM_RESTORATION_IN_PROGRESS) {
        warnings.push("Restoration appears to be stuck in progress");
      }

      // Check for too many protected elements
      if (stats.protectedElements > 50) {
        warnings.push(
          `High number of protected elements: ${stats.protectedElements}`
        );
      }

      return {
        warnings,
        healthy: warnings.length === 0,
        stats,
        recommendations: this.generateMemoryRecommendations(warnings),
      };
    },

    /**
     * Generate memory optimization recommendations
     */
    generateMemoryRecommendations: function (warnings) {
      const recommendations = [];

      warnings.forEach((warning) => {
        if (warning.includes("blocked items")) {
          recommendations.push(
            "Consider clearing old blocked items periodically"
          );
        }
        if (warning.includes("parent orders")) {
          recommendations.push(
            "Clear parent order tracking for unused elements"
          );
        }
        if (warning.includes("restoration")) {
          recommendations.push(
            "Reset restoration flags and check for blocking errors"
          );
        }
        if (warning.includes("protected elements")) {
          recommendations.push("Clean up protected elements set periodically");
        }
      });

      return recommendations;
    },

    /**
     * Run diagnostics on blocker state
     */
    runDiagnostics: function () {
      const stats = this.getStats();
      const consentState = this.getConsentState();
      const memoryCheck = this.checkMemoryUsage();

      const diagnostics = {
        timestamp: new Date().toISOString(),
        blockerActive: Boolean(window.CM_BLOCKED_ITEMS),
        consentStateValid: Boolean(window.CM_CONSENT_STATE),
        globalVariablesPresent: {
          CM_BLOCKED_ITEMS: Boolean(window.CM_BLOCKED_ITEMS),
          CM_CONSENT_STATE: Boolean(window.CM_CONSENT_STATE),
          CM_PARENT_ORDERS: Boolean(window.CM_PARENT_ORDERS),
          CM_RESTORATION_IN_PROGRESS: Boolean(
            window.CM_RESTORATION_IN_PROGRESS
          ),
          CM_RESTORED_ELEMENTS: Boolean(window.CM_RESTORED_ELEMENTS),
        },
        stats,
        consentState,
        memoryUsage: memoryCheck,
        issues: [],
        recommendations: [],
      };

      // Check for common issues
      if (!window.CM_BLOCKED_ITEMS) {
        diagnostics.issues.push("CM_BLOCKED_ITEMS not initialized");
        diagnostics.recommendations.push(
          "Ensure blocker script is loaded properly"
        );
      }

      if (stats.total === 0 && !consentState.given) {
        diagnostics.issues.push("No items blocked but no consent given");
        diagnostics.recommendations.push(
          "Check if tracking scripts are present on page"
        );
      }

      if (consentState.given && stats.total > 0) {
        diagnostics.issues.push("Items still blocked despite consent given");
        diagnostics.recommendations.push("Check consent restoration logic");
      }

      return diagnostics;
    },

    /**
     * Display results in console
     */
    displayResults: function (type = "stats") {
      switch (type) {
        case "stats":
          console.group("🛡️ Cookie Manager Blocking Statistics");
          console.table(this.getStats());
          console.groupEnd();
          break;

        case "detailed":
          console.group("📊 Cookie Manager Detailed Report");
          console.log(this.getDetailedStats());
          console.groupEnd();
          break;

        case "diagnostics":
          console.group("🔧 Cookie Manager Diagnostics");
          console.log(this.runDiagnostics());
          console.groupEnd();
          break;

        case "memory":
          console.group("💾 Cookie Manager Memory Usage");
          console.log(this.checkMemoryUsage());
          console.groupEnd();
          break;

        default:
          console.log("Available types: stats, detailed, diagnostics, memory");
      }
    },

    /**
     * Clear all blocked items (for testing)
     */
    clearBlockedItems: function () {
      if (window.CM_BLOCKED_ITEMS) {
        window.CM_BLOCKED_ITEMS.cookies = [];
        window.CM_BLOCKED_ITEMS.scripts = [];
        window.CM_BLOCKED_ITEMS.iframes = [];
        window.CM_BLOCKED_ITEMS.requests = [];
      }

      if (window.CM_PARENT_ORDERS) {
        window.CM_PARENT_ORDERS.clear();
      }

      if (window.CM_RESTORED_ELEMENTS) {
        window.CM_RESTORED_ELEMENTS.clear();
      }

      console.log("🧹 Cleared all blocked items and tracking data");
    },

    /**
     * Reset blocker state (for testing)
     */
    resetBlockerState: function () {
      this.clearBlockedItems();

      window.CM_CONSENT_STATE = {
        given: false,
        data: {},
        timestamp: null,
      };

      window.CM_RESTORATION_IN_PROGRESS = false;

      console.log("🔄 Reset blocker state to initial conditions");
    },
  };

  // Global debug access
  window.CM_DEBUG = {
    getBlockedCookies: function () {
      return window.CookieManagerBlockerResults?.getBlockedCookies() || [];
    },
    getBlockedScripts: function () {
      return window.CookieManagerBlockerResults?.getBlockedScripts() || [];
    },
    getBlockedIframes: function () {
      return window.CookieManagerBlockerResults?.getBlockedIframes() || [];
    },
    getBlockedRequests: function () {
      return window.CookieManagerBlockerResults?.getBlockedRequests() || [];
    },
    getParentOrders: function () {
      return window.CookieManagerBlockerResults?.getParentOrders() || new Map();
    },
    testCookie: function (cookieName, cookieString) {
      return (
        window.CookieManagerBlockerResults?.testCookie(
          cookieName,
          cookieString
        ) || false
      );
    },
    stats: function () {
      return window.CookieManagerBlockerResults?.getStats() || {};
    },
    getConsentState: function () {
      return window.CookieManagerBlockerResults?.getConsentState() || {};
    },
    testElementPositioning: function (selector) {
      return (
        window.CookieManagerBlockerResults?.testElementPositioning(selector) ||
        null
      );
    },
    detailed: function () {
      return window.CookieManagerBlockerResults?.getDetailedStats() || {};
    },
    report: function () {
      return window.CookieManagerBlockerResults?.generateBlockingReport() || {};
    },
    export: function () {
      return window.CookieManagerBlockerResults?.exportBlockingData() || {};
    },
    diagnostics: function () {
      return window.CookieManagerBlockerResults?.runDiagnostics() || {};
    },
    display: function (type) {
      if (window.CookieManagerBlockerResults) {
        window.CookieManagerBlockerResults.displayResults(type);
      }
    },
    clear: function () {
      if (window.CookieManagerBlockerResults) {
        window.CookieManagerBlockerResults.clearBlockedItems();
      }
    },
    reset: function () {
      if (window.CookieManagerBlockerResults) {
        window.CookieManagerBlockerResults.resetBlockerState();
      }
    },
  };
})();
