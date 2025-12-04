/**
 * Cookie Manager - Frontend JavaScript with Cookie Blocking and Server Communication
 * File: assets/js/frontend.js
 */

(function () {
  "use strict";

  // CRITICAL: Block scripts AND cookies BEFORE they execute/set
  window.CookieManagerFrontend = {
    settings: {},
    consentGiven: false,
    consentData: {},
    blockedScripts: [],
    blockedCookies: [],
    originalCreateElement: null,
    originalCookieDescriptor: null,

    /**
     * Initialize frontend functionality
     */
    init: function () {
      this.loadSettings();

      // Check if immediate blocking is already active
      if (window.CM_BLOCKED_ITEMS) {
        const totalBlocked =
          (window.CM_BLOCKED_ITEMS.cookies || []).length +
          (window.CM_BLOCKED_ITEMS.scripts || []).length;

        this.integrateWithImmediateBlocking();
      } else {
        // Fallback if immediate blocking didn't work
        if (this.settings.script_blocking) {
          this.setupScriptBlocking();
        }
        if (this.settings.cookie_blocking) {
          this.setupCookieBlocking();
        }
      }

      this.checkExistingConsent();

      // Scan existing cookies after consent check
      if (this.settings.cookie_blocking) {
        this.scanAndBlockExistingCookies();
      }

      // Only create banner and bind events if we have DOM access
      if (document.readyState !== "loading") {
        // DOM is ready
        this.createBanner();
        this.bindEvents();
        this.scanPageCookies();
      } else {
        // Wait for DOM to be ready
        const self = this;
        document.addEventListener("DOMContentLoaded", function () {
          self.createBanner();
          self.bindEvents();
          self.scanPageCookies();
        });
      }
    },

    /**
     * Integrate with immediate blocking system
     */
    integrateWithImmediateBlocking: function () {
      // Copy blocked cookies from immediate system
      if (
        window.CM_BLOCKED_ITEMS &&
        window.CM_BLOCKED_ITEMS.cookies &&
        window.CM_BLOCKED_ITEMS.cookies.length > 0
      ) {
        window.CM_BLOCKED_ITEMS.cookies.forEach((cookie) => {
          // Convert immediate blocks to proper categorized blocks for main system tracking
          const category = this.categorizeCookie(
            cookie.name,
            cookie.cookieString || `${cookie.name}=blocked`
          );
          // Note: We store these for reference but immediate blocker will handle the actual unblocking
          this.storeBlockedCookie(
            cookie.name,
            cookie.cookieString || `${cookie.name}=blocked`,
            category
          );
        });
      }

      // Set up script blocking for any scripts that weren't caught by immediate blocking
      if (this.settings.script_blocking) {
        this.setupScriptBlocking();
      }
    },

    /**
     * Object extend helper (no jQuery needed)
     */
    extendObject: function (target, source) {
      return Object.assign({}, target, source);
    },

    /**
     * Load plugin settings
     */
    loadSettings: function () {
      // This would be populated by wp_localize_script in the PHP file
      this.settings = window.cm_frontend_settings || {};
      console.log(window.cm_frontend);
      // Set defaults if not provided
      this.settings = this.extendObject(
        {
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
          save_preferences_text: "Save Preferences",
          privacy_policy_text: "Privacy Policy",
          cookie_policy_text: "Cookie Policy",
          enabled_categories: ["functional", "analytics", "marketing"],
          consent_duration: "365",
          script_blocking: true,
          cookie_blocking: true, // Enable cookie blocking
          block_all_third_party: true, // Block all third-party cookies by default
          allow_third_party_functional: false, // Whether to allow third-party functional cookies
          // Server communication settings
          ajax_url: "", // Will be set by wp_localize_script
          nonce: "", // Will be set by wp_localize_script
          report_cookies: true, // Whether to report found cookies to server
          report_blocking: true, // Whether to report blocked cookies
          third_party_whitelist: [
            // Domains to allow even if third-party
            "cdnjs.cloudflare.com",
            "fonts.googleapis.com",
            "ajax.googleapis.com",
            // Add trusted CDNs and services here
          ],
          geolocation_eu: false,
          respect_dnt: false,
          // Cookie blocking settings
          allowed_local_cookies: [
            "cm_consent", // Our own consent cookie
            "wordpress_*", // WordPress session cookies
            "wp-*", // WordPress cookies
            "PHPSESSID", // PHP session
            "session_*", // Session cookies
            "csrf_*", // CSRF tokens
            "auth_*", // Authentication cookies
            "cart_*", // Shopping cart
            "user_preferences", // User preferences
          ],
          blocked_cookie_patterns: [
            // Google Analytics & Ads
            "_ga*",
            "_gid*",
            "_gat*",
            "__utm*",
            "_gcl_*",
            "_dc_gtm_*",
            // Google Services (YouTube, etc.)
            "SID*",
            "SSID*",
            "APISID*",
            "SAPISID*",
            "HSID*",
            "__Secure-*SID*",
            "YSC*",
            "VISITOR_INFO1_LIVE*",
            "VISITOR_PRIVACY_METADATA*",
            "PREF*",
            "GPS*",
            "CONSENT*",
            "NID*",
            "1P_JAR*",
            "ANID*",
            "IDE*",
            "DSID*",
            // Facebook
            "fb*",
            "_fbp*",
            "fr*",
            "datr*",
            "sb*",
            "wd*",
            "xs*",
            "c_user*",
            // Twitter
            "__cf_bm*",
            "twid*",
            "auth_token*",
            "ct0*",
            "personalization_id*",
            "guest_id*",
            "external_referer*",
            "mbox*",
            // TikTok
            "_ttp*",
            "tt_*",
            "tiktok_*",
            // Other tracking
            "__hstc*",
            "__hssc*",
            "__hssrc*",
            "hubspotutk*",
            "_hjid*",
            "_hjSession*",
            "_hjTLDTest*",
            "mp_*",
            "ajs_*",
            "amplitude_*",
            // Ad networks
            "test_cookie*",
            "TDID*",
            "TDCPM*",
            "anj*",
            "uuid2*",
            "sess*",
            // CloudFlare (when used for tracking)
            "__cflb*",
            "__cfwaitingroom*",
            "__cfruid*",
          ],
          // Known third-party tracking domains
          known_tracking_domains: [
            "google.com",
            "google-analytics.com",
            "googletagmanager.com",
            "googlesyndication.com",
            "googleadservices.com",
            "doubleclick.net",
            "youtube.com",
            "ytimg.com",
            "ggpht.com",
            "facebook.com",
            "facebook.net",
            "connect.facebook.net",
            "twitter.com",
            "twimg.com",
            "t.co",
            "tiktok.com",
            "musical.ly",
            "byteoversea.com",
            "linkedin.com",
            "licdn.com",
            "instagram.com",
            "hotjar.com",
            "hotjar.io",
            "mixpanel.com",
            "segment.com",
            "amplitude.com",
            "intercom.io",
            "zendesk.com",
            "hubspot.com",
            "hsforms.com",
            "hs-scripts.com",
            "amazon-adsystem.com",
            "adsystem.amazon.com",
            "criteo.com",
            "outbrain.com",
            "taboola.com",
            "cloudflare.com",
            "cf-script.com", // Only when used for tracking
          ],
        },
        this.settings
      );

      // Debug log settings
    },

    /**
     * Setup cookie blocking - to work with immediate blocking
     */
    setupCookieBlocking: function () {
      if (!this.settings.cookie_blocking) return;

      // Check if immediate blocking is already active - DON'T install fallback if it is
      if (window.CM_BLOCKED_ITEMS) {
        return;
      }

      // CRITICAL: Install interceptor immediately, regardless of consent status
      this.installCookieInterceptor();
    },

    /**
     * Install cookie interceptor (separated for clarity)
     */
    installCookieInterceptor: function () {
      // Fallback: Install our own interceptor if immediate blocking failed
      this.originalCookieDescriptor =
        Object.getOwnPropertyDescriptor(Document.prototype, "cookie") ||
        Object.getOwnPropertyDescriptor(HTMLDocument.prototype, "cookie");

      if (this.originalCookieDescriptor && this.originalCookieDescriptor.set) {
        const self = this;

        Object.defineProperty(document, "cookie", {
          get: function () {
            return self.originalCookieDescriptor.get.call(document);
          },
          set: function (value) {
            return self.interceptCookieSet(value);
          },
          configurable: true,
        });

        // Test the interceptor immediately
        this.testCookieInterceptor();
      } else {
        console.warn(
          "cm: Could not install cookie blocking - descriptor not found"
        );
      }
    },

    /**
     * Test cookie interceptor installation
     */
    testCookieInterceptor: function () {
      // Try to set a test tracking cookie
      try {
        document.cookie = "_test_tracking=blocked; domain=.example.com";

        // Check if it was actually set
        const wasSet = document.cookie.includes("_test_tracking=blocked");
        if (wasSet) {
          console.warn(
            "cm: ⚠️ Test tracking cookie was NOT blocked - interceptor may not be working"
          );
          // Clean up the test cookie
          document.cookie =
            "_test_tracking=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/";
        }
      } catch (e) {}
    },

    /**
     * Intercept cookie setting attempts - LOGGING & DEBUGGING
     */
    interceptCookieSet: function (cookieString) {
      if (!cookieString || typeof cookieString !== "string") {
        return this.originalCookieDescriptor.set.call(document, cookieString);
      }

      // Parse the cookie string to extract name
      const cookieName = this.extractCookieName(cookieString);

      if (!cookieName) {
        return this.originalCookieDescriptor.set.call(document, cookieString);
      }

      const cookieCategory = this.categorizeCookie(cookieName, cookieString);
      const isThirdParty = this.isThirdPartyCookie(cookieString);

      // logging with more details
      console.group(`cm: 🔍 Cookie Analysis - "${cookieName}"`);

      // Check specific patterns
      this.debugCookiePatterns(cookieName);

      console.groupEnd();

      // CRITICAL: Block all non-necessary cookies if no consent given
      if (!this.consentGiven) {
        if (cookieCategory !== "necessary") {
          this.storeBlockedCookie(cookieName, cookieString, cookieCategory);
          return; // Don't set the cookie
        }
      }

      // Allow necessary cookies or if consent is given for the category
      if (
        cookieCategory === "necessary" ||
        (this.consentGiven && this.consentData[cookieCategory])
      ) {
        return this.originalCookieDescriptor.set.call(document, cookieString);
      }

      // Block the cookie
      this.storeBlockedCookie(cookieName, cookieString, cookieCategory);

      // Don't actually set the cookie
      return;
    },

    /**
     * Debug cookie against patterns for troubleshooting
     */
    debugCookiePatterns: function (cookieName) {
      // Test against allowed patterns
      let matchedAllowed = false;
      for (let pattern of this.settings.allowed_local_cookies) {
        if (this.matchesPattern(cookieName, pattern)) {
          matchedAllowed = true;
          break;
        }
      }

      if (!matchedAllowed) {
      }

      // Test against blocked patterns
      let matchedBlocked = false;
      for (let pattern of this.settings.blocked_cookie_patterns) {
        if (this.matchesPattern(cookieName, pattern)) {
          matchedBlocked = true;
          break;
        }
      }

      if (!matchedBlocked) {
      }
    },

    /**
     * Scan and re-evaluate existing cookies
     */
    scanAndBlockExistingCookies: function () {
      const existingCookies = document.cookie.split(";");
      const violatingCookies = [];

      existingCookies.forEach((cookie) => {
        if (!cookie.trim()) return;

        const cookieName = cookie.trim().split("=")[0];
        const category = this.categorizeCookie(cookieName, cookie);

        // Check if this cookie should be blocked
        if (
          category !== "necessary" &&
          (!this.consentGiven || !this.consentData[category])
        ) {
          violatingCookies.push({
            name: cookieName,
            category: category,
            value: cookie.trim(),
          });

          // Try to delete the violating cookie
          this.deleteCookie(cookieName);
        }
      });

      if (violatingCookies.length > 0) {
        console.warn(
          `cm: Found and removed ${violatingCookies.length} violating cookies:`,
          violatingCookies
        );
      } else {
      }

      return violatingCookies;
    },

    /**
     * Extract cookie name from cookie string
     */
    extractCookieName: function (cookieString) {
      if (!cookieString || typeof cookieString !== "string") {
        return "";
      }

      // Handle both setting format (name=value; attributes) and reading format (name=value)
      let nameValuePart = cookieString;

      // If it contains attributes, take only the first part
      const attributeIndex = cookieString.search(
        /;\s*(domain|path|expires|max-age|secure|httponly|samesite)/i
      );
      if (attributeIndex !== -1) {
        nameValuePart = cookieString.substring(0, attributeIndex);
      }

      // Extract just the name part
      const equalIndex = nameValuePart.indexOf("=");
      if (equalIndex === -1) {
        return nameValuePart.trim();
      }

      const cookieName = nameValuePart.substring(0, equalIndex).trim();

      return cookieName;
    },

    /**
     * Categorize cookie based on name and content
     */
    categorizeCookie: function (cookieName, cookieString) {
      // First check if it's in allowed local cookies (necessary)
      for (let pattern of this.settings.allowed_local_cookies) {
        if (this.matchesPattern(cookieName, pattern)) {
          return "necessary";
        }
      }

      // Check if it's a third-party cookie
      const isThirdParty = this.isThirdPartyCookie(cookieString);

      // Check against ALL blocked cookie patterns first (regardless of domain)
      for (let pattern of this.settings.blocked_cookie_patterns) {
        if (this.matchesPattern(cookieName, pattern)) {
          return this.getCategoryForBlockedPattern(pattern);
        }
      }

      // Check if domain is from known tracking services
      if (isThirdParty && this.isFromKnownTrackingDomain(cookieString)) {
        return "marketing"; // Always treat known trackers as marketing
      }

      if (isThirdParty) {
        // Check if domain is whitelisted
        if (this.isWhitelistedThirdParty(cookieString)) {
          return this.settings.allow_third_party_functional
            ? "functional"
            : "necessary";
        }

        // If we're blocking all third-party cookies, categorize as marketing
        if (this.settings.block_all_third_party) {
          return "marketing"; // Most restrictive category
        }

        // Unknown third-party defaults to marketing
        return "marketing";
      }

      // For first-party cookies, default to functional
      return "functional";
    },

    /**
     * Get category for blocked cookie patterns
     */
    getCategoryForBlockedPattern: function (pattern) {
      // Google services patterns
      const googlePatterns = [
        "_ga*",
        "_gid*",
        "_gat*",
        "__utm*",
        "_gcl_*",
        "_dc_gtm_*",
      ];
      const googleServicePatterns = [
        "SID*",
        "SSID*",
        "APISID*",
        "YSC*",
        "VISITOR_*",
        "NID*",
        "1P_JAR*",
      ];

      // Social media patterns
      const socialPatterns = [
        "fb*",
        "_fbp*",
        "fr*",
        "datr*",
        "twid*",
        "__cf_bm*",
        "personalization_id*",
      ];

      // Analytics patterns
      const analyticsPatterns = [
        "_hjid*",
        "_hjSession*",
        "mp_*",
        "ajs_*",
        "amplitude_*",
      ];

      if (
        googlePatterns.includes(pattern) ||
        analyticsPatterns.includes(pattern)
      ) {
        return "analytics";
      }

      if (
        googleServicePatterns.includes(pattern) ||
        socialPatterns.includes(pattern)
      ) {
        return "marketing";
      }

      // Default to marketing for unknown blocked patterns
      return "marketing";
    },

    /**
     * Check if cookie is from known tracking domain
     */
    isFromKnownTrackingDomain: function (cookieString) {
      // Extract domain from cookie string
      const domainMatch = cookieString.match(/domain=([^;]+)/i);
      if (domainMatch) {
        const cookieDomain = domainMatch[1]
          .trim()
          .replace(/^\./, "")
          .toLowerCase();

        // Check against known tracking domains
        for (let trackingDomain of this.settings.known_tracking_domains) {
          if (
            cookieDomain === trackingDomain.toLowerCase() ||
            cookieDomain.endsWith("." + trackingDomain.toLowerCase())
          ) {
            return true;
          }
        }
      }

      // Also check referrer for tracking domains
      if (document.referrer && !domainMatch) {
        try {
          const referrerDomain = new URL(
            document.referrer
          ).hostname.toLowerCase();
          for (let trackingDomain of this.settings.known_tracking_domains) {
            if (
              referrerDomain === trackingDomain.toLowerCase() ||
              referrerDomain.endsWith("." + trackingDomain.toLowerCase())
            ) {
              return true;
            }
          }
        } catch (e) {
          // Invalid referrer
        }
      }

      return false;
    },

    /**
     * Check if third-party domain is whitelisted
     */
    isWhitelistedThirdParty: function (cookieString) {
      // Extract domain from cookie string
      const domainMatch = cookieString.match(/domain=([^;]+)/i);
      if (domainMatch) {
        const cookieDomain = domainMatch[1].trim().replace(/^\./, "");

        // Check against whitelist
        for (let whitelistedDomain of this.settings.third_party_whitelist) {
          if (this.isSameDomainOrSubdomain(cookieDomain, whitelistedDomain)) {
            return true;
          }
        }
      }

      // Also check against referrer if no explicit domain
      if (document.referrer && !domainMatch) {
        try {
          const referrerDomain = new URL(document.referrer).hostname;
          for (let whitelistedDomain of this.settings.third_party_whitelist) {
            if (
              this.isSameDomainOrSubdomain(referrerDomain, whitelistedDomain)
            ) {
              return true;
            }
          }
        } catch (e) {
          // Invalid referrer
        }
      }

      return false;
    },

    /**
     * Check if pattern matches cookie name
     */
    matchesPattern: function (cookieName, pattern) {
      // Convert pattern to regex (handle * wildcards)
      const regexPattern = pattern.replace(/\*/g, ".*");
      const regex = new RegExp("^" + regexPattern + "$", "i");
      return regex.test(cookieName);
    },

    /**
     * Check if cookie is from external/third-party site
     */
    isThirdPartyCookie: function (cookieString) {
      const currentDomain = window.location.hostname.toLowerCase();

      // Check for explicit domain attribute
      const domainMatch = cookieString.match(/domain=([^;]+)/i);
      if (domainMatch) {
        const cookieDomain = domainMatch[1]
          .trim()
          .replace(/^\./, "")
          .toLowerCase();

        // STRICT: If cookie domain is different from current domain, it's third-party
        if (!this.isSameDomainOrSubdomain(currentDomain, cookieDomain)) {
          return true;
        }
      }

      // Check against known tracking domains even without explicit domain
      if (this.isFromKnownTrackingDomain(cookieString)) {
        return true;
      }

      // Check the referrer to see if cookie is being set by external script
      if (document.referrer) {
        try {
          const referrerDomain = new URL(
            document.referrer
          ).hostname.toLowerCase();
          if (!this.isSameDomainOrSubdomain(currentDomain, referrerDomain)) {
            // Check if referrer is a known tracking domain
            for (let trackingDomain of this.settings.known_tracking_domains) {
              if (
                referrerDomain === trackingDomain.toLowerCase() ||
                referrerDomain.endsWith("." + trackingDomain.toLowerCase())
              ) {
                return true;
              }
            }
          }
        } catch (e) {
          // Invalid referrer URL
        }
      }

      // Check if cookie is being set from an iframe context
      if (window !== window.top) {
        try {
          const parentDomain = window.top.location.hostname.toLowerCase();
          if (!this.isSameDomainOrSubdomain(currentDomain, parentDomain)) {
            return true;
          }
        } catch (e) {
          // Cross-origin iframe - likely third-party
          return true;
        }
      }

      // Check if cookie is being set from a known third-party context
      if (this.isKnownThirdPartyContext()) {
        return true;
      }

      // Check if cookie name suggests third-party origin
      if (this.cookieNameSuggestsThirdParty(cookieString)) {
        return true;
      }

      return false; // Default to first-party if no indicators found
    },

    /**
     * Check if cookie name pattern suggests third-party origin
     */
    cookieNameSuggestsThirdParty: function (cookieString) {
      const cookieName = this.extractCookieName(cookieString).toLowerCase();

      // Patterns that strongly suggest third-party tracking
      const thirdPartyIndicators = [
        /^_ga/,
        /^_gid/,
        /^_gat/, // Google Analytics
        /^sid$/,
        /^ssid$/,
        /^apisid/,
        /^sapisid/,
        /^hsid/, // Google services
        /^ysc/,
        /^visitor_/,
        /^pref/,
        /^consent/, // YouTube/Google
        /^fb/,
        /^_fbp/,
        /^datr/,
        /^fr$/, // Facebook
        /^twid/,
        /^auth_token/,
        /^ct0/,
        /^guest_id/, // Twitter
        /__cf_bm/,
        /__cflb/, // CloudFlare tracking
        /^_hjid/,
        /^_hjsession/, // Hotjar
        /^mp_/,
        /^ajs_/, // Mixpanel, Segment
      ];

      for (let pattern of thirdPartyIndicators) {
        if (pattern.test(cookieName)) {
          return true;
        }
      }

      return false;
    },

    /**
     * Check if domains are same or subdomain relationship
     */
    isSameDomainOrSubdomain: function (domain1, domain2) {
      // Normalize domains (remove www, convert to lowercase)
      const normalize = (domain) => domain.toLowerCase().replace(/^www\./, "");

      const norm1 = normalize(domain1);
      const norm2 = normalize(domain2);

      // Exact match
      if (norm1 === norm2) return true;

      // Check if one is subdomain of the other
      return norm1.endsWith("." + norm2) || norm2.endsWith("." + norm1);
    },

    /**
     * Detect known third-party contexts
     */
    isKnownThirdPartyContext: function () {
      // Check for common third-party script indicators in the call stack
      const stack = new Error().stack || "";

      // third-party script patterns based on known tracking domains
      const thirdPartyPatterns = [
        // Google services
        /google-analytics|googletagmanager|googlesyndication|googleadservices/i,
        /youtube\.com|ytimg\.com|ggpht\.com/i,
        /doubleclick|adsystem/i,
        // Social media
        /facebook\.net|connect\.facebook|facebook\.com/i,
        /twitter\.com|twimg\.com|t\.co/i,
        /linkedin\.com|licdn\.com/i,
        /instagram\.com/i,
        // Analytics & tracking
        /hotjar|mixpanel|segment\.com|amplitude/i,
        /intercom|zendesk/i,
        // Marketing automation
        /hubspot|marketo|salesforce/i,
        // Ad networks
        /criteo|outbrain|taboola|amazon-adsystem/i,
        // CDNs used for tracking
        /cloudflare\.com|cf-script\.com/i,
      ];

      // Check if any third-party patterns match the stack trace
      for (let pattern of thirdPartyPatterns) {
        if (pattern.test(stack)) {
          return true;
        }
      }

      // Check for third-party scripts in the current document
      const scripts = document.querySelectorAll("script[src]");
      const currentTime = Date.now();

      for (let script of scripts) {
        const src = script.src;
        if (src && this.isExternalScriptDomain(src)) {
          // Check if it's from a known tracking domain
          try {
            const scriptDomain = new URL(src).hostname.toLowerCase();
            for (let trackingDomain of this.settings.known_tracking_domains) {
              if (
                scriptDomain === trackingDomain.toLowerCase() ||
                scriptDomain.endsWith("." + trackingDomain.toLowerCase())
              ) {
                // If tracking script was loaded recently, assume cookie might be from it
                if (!script.dataset.cmLoadTime) {
                  script.dataset.cmLoadTime = currentTime;
                }

                const loadTime = parseInt(script.dataset.cmLoadTime);
                if (currentTime - loadTime < 500) {
                  // Extended window for slow scripts
                  return true;
                }
              }
            }
          } catch (e) {
            // Invalid script URL
          }
        }
      }

      return false;
    },

    /**
     * Check if script source is from external domain
     */
    isExternalScriptDomain: function (scriptSrc) {
      try {
        const scriptDomain = new URL(scriptSrc).hostname;
        const currentDomain = window.location.hostname;

        return !this.isSameDomainOrSubdomain(currentDomain, scriptDomain);
      } catch (e) {
        return false; // Invalid URL
      }
    },

    /**
     * Store blocked cookie for later setting
     */
    storeBlockedCookie: function (name, cookieString, category) {
      this.blockedCookies.push({
        name: name,
        cookieString: cookieString,
        category: category,
        timestamp: Date.now(),
      });

      // Report the blocking event to server
      if (this.settings.report_blocking) {
        this.reportCookieBlocked(name, category, "consent_not_given");
      }

      // Trigger event for other scripts (native DOM)
      this.triggerCookieBlockedNative(name, category);
    },

    /**
     * Trigger cookie blocked event using native DOM
     */
    triggerCookieBlockedNative: function (name, category) {
      const event = new CustomEvent("cm:cookie-blocked", {
        detail: { name: name, category: category },
      });
      document.dispatchEvent(event);
    },

    /**
     * Set blocked cookies when consent is given
     */
    setBlockedCookies: function () {
      this.blockedCookies.forEach((cookie) => {
        if (this.consentData[cookie.category]) {
          // Use the immediate blocker's original descriptor if available,
          // otherwise fall back to direct document.cookie
          if (window.originalDescriptor && window.originalDescriptor.set) {
            window.originalDescriptor.set.call(document, cookie.cookieString);
          } else if (
            this.originalCookieDescriptor &&
            this.originalCookieDescriptor.set
          ) {
            this.originalCookieDescriptor.set.call(
              document,
              cookie.cookieString
            );
          } else {
            // Direct fallback - this will go through current interceptor but should be allowed
            try {
              document.cookie = cookie.cookieString;
            } catch (e) {
              console.warn(`cm: Failed to set cookie ${cookie.name}:`, e);
            }
          }
        }
      });

      // Clear processed cookies
      this.blockedCookies = this.blockedCookies.filter(
        (cookie) => !this.consentData[cookie.category]
      );
    },

    /**
     * Setup script blocking - MUST run before any other scripts
     */
    setupScriptBlocking: function () {
      // Override document.createElement to catch dynamically created scripts
      if (!this.originalCreateElement) {
        this.originalCreateElement = document.createElement;
        const self = this;

        document.createElement = function (tagName) {
          const element = self.originalCreateElement.call(document, tagName);

          if (tagName.toLowerCase() === "script" && !self.consentGiven) {
            // Intercept script creation
            const originalSetAttribute = element.setAttribute;
            element.setAttribute = function (name, value) {
              if (name === "src" && self.shouldBlockScript(value)) {
                element.setAttribute("data-cm-blocked-src", value);
                element.setAttribute("data-cm-blocked", "true");
                return;
              }
              return originalSetAttribute.call(element, name, value);
            };
          }

          return element;
        };
      }

      // Block existing scripts in the page
      this.blockExistingScripts();

      // Monitor for new scripts being inserted
      this.observeScriptInsertion();
    },

    /**
     * Block existing scripts on the page
     */
    blockExistingScripts: function () {
      // Find all script tags with data-cm-category attribute
      document
        .querySelectorAll("script[data-cm-category]")
        .forEach((script) => {
          const category = script.getAttribute("data-cm-category");

          if (category && category !== "necessary") {
            // Store original src
            if (script.src) {
              script.setAttribute("data-cm-blocked-src", script.src);
              script.removeAttribute("src");
            }

            // Store inline script content
            if (script.innerHTML.trim()) {
              script.setAttribute("data-cm-blocked-content", script.innerHTML);
              script.innerHTML = "";
            }

            script.setAttribute("data-cm-blocked", "true");
            script.setAttribute("data-cm-category-blocked", category);
          }
        });

      // Also block scripts based on common patterns
      this.blockCommonTrackingScripts();
    },

    /**
     * Block common tracking scripts even without explicit categorization
     */
    blockCommonTrackingScripts: function () {
      const trackingPatterns = [
        // Google Analytics
        {
          pattern: /google-analytics\.com|googletagmanager\.com|gtag|ga\(/,
          category: "analytics",
        },
        // Facebook Pixel
        { pattern: /facebook\.net|fbevents\.js|fbq\(/, category: "marketing" },
        // Other common trackers
        {
          pattern: /hotjar|mixpanel|segment|amplitude|intercom/i,
          category: "analytics",
        },
        // Ad networks
        {
          pattern: /googlesyndication|doubleclick|adsystem/i,
          category: "marketing",
        },
      ];

      document.querySelectorAll("script").forEach((script) => {
        if (script.getAttribute("data-cm-blocked")) return; // Already processed

        const src = script.src || "";
        const content = script.innerHTML || "";

        for (let pattern of trackingPatterns) {
          if (pattern.pattern.test(src) || pattern.pattern.test(content)) {
            // Store original data
            if (script.src) {
              script.setAttribute("data-cm-blocked-src", script.src);
              script.removeAttribute("src");
            }

            if (script.innerHTML.trim()) {
              script.setAttribute("data-cm-blocked-content", script.innerHTML);
              script.innerHTML = "";
            }

            script.setAttribute("data-cm-blocked", "true");
            script.setAttribute("data-cm-category-blocked", pattern.category);
            script.setAttribute("data-cm-auto-detected", "true");
            break;
          }
        }
      });
    },

    /**
     * Observe for new script insertions
     */
    observeScriptInsertion: function () {
      if (typeof MutationObserver !== "undefined") {
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === 1) {
                // Element node
                if (node.tagName === "SCRIPT") {
                  this.handleNewScript(node);
                } else {
                  // Check for scripts inside added elements
                  const scripts = node.querySelectorAll
                    ? node.querySelectorAll("script")
                    : [];
                  scripts.forEach((script) => this.handleNewScript(script));
                }
              }
            });
          });
        });

        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
        });
      }
    },

    /**
     * Handle newly inserted scripts
     */
    handleNewScript: function (script) {
      if (
        !this.consentGiven &&
        script.getAttribute("data-cm-blocked") !== "true"
      ) {
        const category = script.getAttribute("data-cm-category");

        if (category && category !== "necessary") {
          if (script.src) {
            script.setAttribute("data-cm-blocked-src", script.src);
            script.removeAttribute("src");
          }

          if (script.innerHTML.trim()) {
            script.setAttribute("data-cm-blocked-content", script.innerHTML);
            script.innerHTML = "";
          }

          script.setAttribute("data-cm-blocked", "true");
          script.setAttribute("data-cm-category-blocked", category);
        }
      }
    },

    /**
     * Check if a script should be blocked
     */
    shouldBlockScript: function (src) {
      // Check against tracking patterns
      const trackingPatterns = [
        /google-analytics\.com|googletagmanager\.com/,
        /facebook\.net|connect\.facebook\.net/,
        /hotjar|mixpanel|segment|amplitude/i,
        /googlesyndication|doubleclick/i,
      ];

      return trackingPatterns.some((pattern) => pattern.test(src));
    },

    /**
     * Check for existing consent
     */
    checkExistingConsent: function () {
      const consent = this.getCookie("cm_consent");

      if (consent) {
        try {
          this.consentData = JSON.parse(consent);
          this.consentGiven = true;

          this.applyConsent();
          return true;
        } catch (e) {
          console.warn("cm: Invalid consent data, clearing cookie:", e);
          this.deleteCookie("cm_consent");
        }
      }
      return false;
    },

    /**
     * Apply consent settings
     */
    applyConsent: function () {
      // Unblock allowed scripts FIRST
      if (this.settings.script_blocking) {
        this.unblockAllowedScripts();
      }

      // Set previously blocked cookies - BUT ONLY if immediate blocking is not handling it
      if (this.settings.cookie_blocking && !window.CM_BLOCKED_ITEMS) {
        // Only handle cookie unblocking if immediate blocker is not active
        this.setBlockedCookies();
      }

      // Trigger custom events for other scripts to listen to (native DOM)
      this.triggerConsentEvents();

      // Add consent class to body for CSS targeting (native DOM)
      this.addConsentClass();
    },

    /**
     * Trigger consent events (native DOM only)
     */
    triggerConsentEvents: function () {
      // Native DOM events
      const event = new CustomEvent("cm:consent-updated", {
        detail: { consentData: this.consentData },
      });
      document.dispatchEvent(event);

      // Trigger individual category events
      Object.keys(this.consentData).forEach(
        function (category) {
          const allowed = this.consentData[category];
          const categoryEvent = new CustomEvent(
            "cm:category-" + (allowed ? "allowed" : "blocked"),
            { detail: { category: category, allowed: allowed } }
          );
          document.dispatchEvent(categoryEvent);
        }.bind(this)
      );
    },

    /**
     * Add consent class using native DOM
     */
    addConsentClass: function () {
      document.body.className += " cm-consent-given";
      document.body.setAttribute(
        "data-cm-consent",
        JSON.stringify(this.consentData)
      );
    },

    /**
     * Unblock allowed scripts
     */
    unblockAllowedScripts: function () {
      document
        .querySelectorAll('script[data-cm-blocked="true"]')
        .forEach((script) => {
          const category =
            script.getAttribute("data-cm-category-blocked") ||
            script.getAttribute("data-cm-category");

          if (category && this.consentData[category]) {
            // Restore original src
            const originalSrc = script.getAttribute("data-cm-blocked-src");
            if (originalSrc) {
              // Create new script element to ensure execution
              const newScript = document.createElement("script");
              newScript.src = originalSrc;

              // Copy attributes except the blocked ones
              Array.from(script.attributes).forEach((attr) => {
                if (
                  !attr.name.startsWith("data-cm-blocked") &&
                  attr.name !== "data-cm-category-blocked"
                ) {
                  newScript.setAttribute(attr.name, attr.value);
                }
              });

              // Insert after original script
              script.parentNode.insertBefore(newScript, script.nextSibling);
            }

            // Restore inline content
            const originalContent = script.getAttribute(
              "data-cm-blocked-content"
            );
            if (originalContent) {
              // Create new script element for inline content
              const newScript = document.createElement("script");
              newScript.innerHTML = originalContent;

              // Copy attributes
              Array.from(script.attributes).forEach((attr) => {
                if (
                  !attr.name.startsWith("data-cm-blocked") &&
                  attr.name !== "data-cm-category-blocked"
                ) {
                  newScript.setAttribute(attr.name, attr.value);
                }
              });

              script.parentNode.insertBefore(newScript, script.nextSibling);
            }

            // Remove blocked attributes but keep original script for reference
            script.removeAttribute("data-cm-blocked");
            script.setAttribute("data-cm-unblocked", "true");
          }
        });

      // Initialize common tracking codes
      this.initTrackingCodes();
    },

    /**
     * Initialize tracking codes after consent
     */
    initTrackingCodes: function () {
      // Google Analytics
      if (this.consentData.analytics) {
        this.initGoogleAnalytics();
      }

      // Facebook Pixel
      if (this.consentData.marketing) {
        this.initFacebookPixel();
      }

      // Other tracking codes can be added here
    },

    /**
     * Initialize Google Analytics if consented
     */
    initGoogleAnalytics: function () {
      // Check if GA is already loaded
      if (typeof gtag !== "undefined" || typeof ga !== "undefined") {
        return;
      }

      // Look for GA tracking ID in script tags or settings
      const gaScripts = document.querySelectorAll(
        'script[src*="googletagmanager.com"]'
      );
      gaScripts.forEach((script) => {
        if (script.getAttribute("data-cm-unblocked")) {
        }
      });
    },

    /**
     * Initialize Facebook Pixel if consented
     */
    initFacebookPixel: function () {
      if (typeof fbq !== "undefined") {
        return;
      }

      // FB Pixel will be loaded by unblocked scripts
    },

    /**
     * Create and display cookie banner
     */
    createBanner: function () {
      if (this.consentGiven) {
        return;
      }

      // Check for test mode
      const urlParams = new URLSearchParams(window.location.search);
      const isTestMode = urlParams.get("cm_test_banner") === "1";

      // Check if we should respect Do Not Track
      if (
        this.settings.respect_dnt &&
        navigator.doNotTrack === "1" &&
        !isTestMode
      ) {
        this.setConsent({ necessary: true }, true);
        return;
      }

      const banner = this.buildBannerHTML();

      // Use native DOM
      document.body.insertAdjacentHTML("beforeend", banner);

      // Show banner with animation
      setTimeout(function () {
        const bannerEl = document.getElementById("cm-banner");
        if (bannerEl) {
          bannerEl.classList.add("cm-banner-show");
        }
      }, 100);
    },

    /**
     * Build banner HTML
     */
    buildBannerHTML: function () {
      const settings = this.settings;
      console.log(settings);
      const position = settings.banner_position || "bottom";
      const style = settings.banner_style || "bar";
      const primaryColor = settings.primary_color || "#000000";
      const secondaryColor = settings.secondary_color || "#ffffff";
      const textColor = settings.text_color || "#000000";

      let bannerClass =
        "cm-banner cm-banner-" + position + " cm-banner-" + style;
      let html = '<div id="cm-banner" class="' + bannerClass + '">';
      html += '<div class="cm-banner-content">';
      html += '<div class="cm-banner-text">' + settings.banner_text + "</div>";
      html += '<div class="cm-banner-buttons">';

      if (settings.consent_type === "accept_all") {
        html +=
          '<button class="cm-btn cm-btn-primary" data-action="accept-all">';
        html += this.escapeHtml(settings.accept_all_text) + "</button>";
      } else {
        html +=
          '<button class="cm-btn cm-btn-primary" data-action="accept-all">';
        html += this.escapeHtml(settings.accept_all_text) + "</button>";
        html +=
          '<button class="cm-btn cm-btn-secondary" data-action="necessary-only">';
        html += this.escapeHtml(settings.necessary_only_text) + "</button>";

        if (settings.consent_type === "custom") {
          html +=
            '<button class="cm-btn cm-btn-secondary" data-action="customize">';
          html += this.escapeHtml(settings.customize_text) + "</button>";
        }
      }

      html += "</div></div>";

      html += "</div>";

      // Add styles
      html += '<style id="cm-banner-styles">';
      html +=
        ".cm-btn-primary { background-color: " +
        primaryColor +
        " !important; }";
      html += "</style>";
      if (style === "modal") {
        html += '<div id="cm-banner-overlay" class="cm-banner-overlay"></div>';
      }
      return html;
    },

    /**
     * Build preferences modal HTML
     */
    buildPreferencesModal: function () {
      const settings = this.settings;
      const categories = settings.enabled_categories || [
        "functional",
        "analytics",
        "marketing",
      ];

      let html = '<div id="cm-preferences-modal" class="cm-modal">';
      html += '<div class="cm-modal-content">';

      // Header
      html += '<div class="cm-modal-header">';
      html += "<h3>Cookie Preferences</h3>";
      html +=
        '<button class="cm-modal-close" data-action="cm-modal-close">&times;</button>';
      html += "</div>";

      // Body
      html += '<div class="cm-modal-body">';
      html +=
        "<p>Choose which types of cookies you want to accept. Your choices will be saved for future visits.</p>";

      // Always show necessary cookies
      html += '<div class="cm-category">';
      html += '<div class="cm-category-header">';
      html += '<label class="cm-category-label">';
      html += '<input type="checkbox" checked disabled>';
      html += '<span class="cm-category-name">Necessary Cookies</span>';
      html += "</label>";
      html += "</div>";
      html += '<div class="cm-category-description">';
      html +=
        "These cookies are essential for the website to function properly and cannot be disabled.";
      html += "</div>";
      html += "</div>";

      // Other categories
      categories.forEach(
        function (category) {
          if (category == "necessary") {
            return;
          }
          const checked = this.consentData[category] ? "checked" : "";
          const categoryInfo = this.getCategoryInfo(category);

          html += '<div class="cm-category">';
          html += '<div class="cm-category-header">';
          html += '<label class="cm-category-label">';
          html +=
            '<input type="checkbox" data-category="' +
            category +
            '" ' +
            checked +
            ">";
          html +=
            '<span class="cm-category-name">' + categoryInfo.name + "</span>";
          html += "</label>";
          html += "</div>";
          html += '<div class="cm-category-description">';
          html += categoryInfo.description;
          html += "</div>";
          html += "</div>";
        }.bind(this)
      );

      html += "</div>"; // .cm-modal-body

      // Footer
      html += '<div class="cm-modal-footer">';
      html +=
        '<button class="cm-btn cm-btn-primary" data-action="save-preferences">';
      html += settings.save_preferences_text || "Save Preferences";
      html += "</button>";
      html +=
        '<button class="cm-btn cm-btn-secondary" data-action="accept-all">';
      html += settings.accept_all_text || "Accept All";
      html += "</button>";
      html += "</div>";

      html += "</div>"; // .cm-modal-content
      html += "</div>"; // .cm-modal

      return html;
    },

    /**
     * Get category information
     */
    getCategoryInfo: function (category) {
      const info = {
        functional: {
          name: "Functional Cookies",
          description:
            "These cookies enable enhanced functionality and personalization, such as remembering your preferences.",
        },
        analytics: {
          name: "Analytics Cookies",
          description:
            "These cookies help us understand how visitors interact with our website by collecting anonymous information.",
        },
        marketing: {
          name: "Marketing Cookies",
          description:
            "These cookies are used to deliver relevant advertisements and marketing communications.",
        },
        other: {
          name: "Other Cookies",
          description:
            "Other cookies that do not fit into the above categories.",
        },
      };

      return (
        info[category] || {
          name: category,
          description: "Additional cookies for enhanced functionality.",
        }
      );
    },

    /**
     * Bind events (native DOM only)
     */
    bindEvents: function () {
      // Use event delegation on document to handle all click events
      const self = this;

      document.addEventListener("click", function (e) {
        const target = e.target;

        if (target.matches('[data-action="accept-all"]')) {
          e.preventDefault();
          self.acceptAll();
        } else if (target.matches('[data-action="necessary-only"]')) {
          e.preventDefault();
          self.acceptNecessaryOnly();
        } else if (target.matches('[data-action="customize"]')) {
          e.preventDefault();
          self.showPreferences();
        } else if (target.matches('[data-action="save-preferences"]')) {
          e.preventDefault();
          self.savePreferences();
        } else if (target.matches('[data-action="cm-modal-close"]')) {
          e.preventDefault();
          self.closeModal();
        } else if (target.matches(".cm-modal")) {
          // Close modal when clicking backdrop
          self.closeModal();
        } else if (target.closest(".cm-modal-content")) {
          // Prevent modal close when clicking inside modal content
          e.stopPropagation();
        }
      });
    },

    /**
     * Accept all cookies
     */
    acceptAll: function () {
      const enabledCategories = this.settings.enabled_categories || [
        "necessary",
      ];
      const finalConsent = { necessary: true };

      enabledCategories.forEach(function (category) {
        if (category !== "necessary") {
          finalConsent[category] = true;
        }
      });

      this.setConsent(finalConsent);
      this.hideBanner();
      this.closeModal();
    },

    /**
     * Accept necessary cookies only
     */
    acceptNecessaryOnly: function () {
      const enabledCategories = this.settings.enabled_categories || [
        "necessary",
      ];
      const consent = { necessary: true };

      enabledCategories.forEach(function (category) {
        if (category !== "necessary") {
          consent[category] = false;
        }
      });

      this.setConsent(consent);
      this.hideBanner();
      this.closeModal();
    },

    /**
     * Show preferences modal
     */
    showPreferences: function () {
      if (!document.getElementById("cm-preferences-modal")) {
        document.body.insertAdjacentHTML(
          "beforeend",
          this.buildPreferencesModal()
        );
      }

      const modal = document.getElementById("cm-preferences-modal");
      if (modal) {
        modal.style.display = "flex";
      }
    },

    /**
     * Save preferences from modal
     */
    savePreferences: function () {
      const consent = {
        necessary: true,
      };

      // Get checkbox states
      const checkboxes = document.querySelectorAll(
        "#cm-preferences-modal input[data-category]"
      );
      checkboxes.forEach(function (checkbox) {
        const category = checkbox.getAttribute("data-category");
        consent[category] = checkbox.checked;
      });

      this.setConsent(consent);
      this.hideBanner();
      this.closeModal();
    },

    /**
     * Close modal
     */
    closeModal: function () {
      const modals = document.querySelectorAll(".cm-modal");
      modals.forEach(function (modal) {
        modal.style.display = "none";
      });
    },

    /**
     * Set consent and save to cookie
     */
    setConsent: function (consent, skipSave = false) {
      this.consentData = consent;
      this.consentGiven = true;

      if (!skipSave) {
        const expiryDays = parseInt(this.settings.consent_duration) || 365;
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + expiryDays);
        this.setCookie("cm_consent", JSON.stringify(consent), expiry);
      }

      // CRITICAL: Notify immediate blocker of consent update
      if (typeof window.cm_UPDATE_CONSENT === "function") {
        window.cm_UPDATE_CONSENT(consent);
      }

      // Notify server of consent change
      this.notifyConsentChange();

      this.applyConsent();
    },

    /**
     * Hide banner
     */
    hideBanner: function () {
      const banner = document.getElementById("cm-banner");
      const styles = document.getElementById("cm-banner-styles");
      const overlay = document.getElementById("cm-banner-overlay");

      if (banner) {
        banner.className = banner.className.replace(
          "cm-banner-show",
          "cm-banner-hide"
        );
        if (overlay) {
          overlay.style.display = "none";
        }
        setTimeout(() => {
          if (banner.parentNode) banner.parentNode.removeChild(banner);
          if (styles && styles.parentNode)
            styles.parentNode.removeChild(styles);
        }, 300);
      }
    },

    /**
     * Notify consent change via AJAX
     */
    notifyConsentChange: function () {
      if (!window.cm_frontend || !cm_frontend.ajax_url || !cm_frontend.nonce) {
        console.warn(
          "cm: Cannot notify server - missing ajax_url or nonce in settings"
        );
        return;
      }

      const data = new FormData();
      data.append("action", "cm_save_consent"); // Must match the registered AJAX action
      data.append("nonce", cm_frontend.nonce); // Nonce matches 'cm_frontend_nonce'
      data.append("consent", JSON.stringify(this.consentData)); // Your plugin's internal data
      data.append("page_url", window.location.href); // Optional, helps with logs/debug
      data.append("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
      data.append(
        "screen_resolution",
        `${window.screen.width} x ${window.screen.height}`
      );

      fetch(cm_frontend.ajax_url, {
        method: "POST",
        body: data,
        credentials: "same-origin",
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.success) {
            console.log("Consent saved.");
          } else {
            console.warn("Server returned error saving consent:", data);
          }
        })
        .catch((error) => {
          console.warn("Error saving consent:", error);
        });
    },

    /**
     * Scan page for cookies and report to server
     */
    scanPageCookies: function () {
      // Check if we have the required AJAX settings
      if (!this.settings.ajax_url || !this.settings.nonce) {
        return; // Silently fail if not configured
      }

      // Get all cookies
      const cookies = document.cookie.split(";");
      const cookieList = [];
      const cookieDetails = [];

      cookies.forEach((cookie) => {
        if (!cookie.trim()) return;

        const parts = cookie.trim().split("=");
        const name = parts[0];
        const value = parts.slice(1).join("="); // Handle cookies with = in value

        if (name) {
          cookieList.push(name);

          // Analyze each cookie
          const analysis = {
            name: name,
            category: this.categorizeCookie(name, cookie),
            isThirdParty: this.isThirdPartyCookie(cookie),
            isBlocked:
              !this.consentGiven ||
              (this.categorizeCookie(name, cookie) !== "necessary" &&
                !this.consentData[this.categorizeCookie(name, cookie)]),
            domain: this.extractCookieDomain(cookie),
            size: cookie.length,
          };

          cookieDetails.push(analysis);
        }
      });

      // Also include blocked cookies from our system
      const blockedCookies = this.blockedCookies.map((cookie) => ({
        name: cookie.name,
        category: cookie.category,
        isThirdParty: this.isThirdPartyCookie(cookie.cookieString),
        isBlocked: true,
        domain: this.extractCookieDomain(cookie.cookieString),
        timestamp: cookie.timestamp,
      }));

      // Include blocked cookies from immediate blocker if available
      let immediateBlocked = [];
      if (window.CM_BLOCKED_ITEMS && window.CM_BLOCKED_ITEMS.cookies) {
        immediateBlocked = window.CM_BLOCKED_ITEMS.cookies.map((cookie) => ({
          name: cookie.name,
          category: this.categorizeCookie(
            cookie.name,
            cookie.cookieString || ""
          ),
          isThirdParty: true, // Immediate blocker typically catches third-party
          isBlocked: true,
          domain: cookie.domain || "unknown",
          source: "immediate_blocker",
        }));
      }

      if (
        cookieList.length > 0 ||
        blockedCookies.length > 0 ||
        immediateBlocked.length > 0
      ) {
        const data = new FormData();
        data.append("action", "cm_report_cookies");
        data.append("nonce", this.settings.nonce);
        data.append("cookies", JSON.stringify(cookieList));
        data.append("cookie_details", JSON.stringify(cookieDetails));
        data.append("blocked_cookies", JSON.stringify(blockedCookies));
        data.append("immediate_blocked", JSON.stringify(immediateBlocked));
        data.append("url", window.location.href);
        data.append("user_agent", navigator.userAgent);
        data.append("consent_status", JSON.stringify(this.consentData));

        // Send to server
        fetch(this.settings.ajax_url, {
          method: "POST",
          body: data,
          credentials: "same-origin",
        })
          .then((response) => response.json())
          .then((data) => {
            if (data && data.success) {
              console.log("cm: Cookie scan reported to server");
            }
          })
          .catch((error) => {
            console.warn("cm: Error reporting cookies to server:", error);
          });
      }
    },

    /**
     * Extract domain from cookie string
     */
    extractCookieDomain: function (cookieString) {
      const domainMatch = cookieString.match(/domain=([^;]+)/i);
      if (domainMatch) {
        return domainMatch[1].trim().replace(/^\./, "");
      }
      return window.location.hostname; // Default to current domain
    },

    /**
     * Report cookie blocking event to server (for analytics)
     */
    reportCookieBlocked: function (cookieName, category, reason) {
      if (!this.settings.ajax_url || !this.settings.nonce) {
        return;
      }

      const data = new FormData();
      data.append("action", "cm_report_blocked_cookie");
      data.append("nonce", this.settings.nonce);
      data.append("cookie_name", cookieName);
      data.append("category", category);
      data.append("reason", reason);
      data.append("url", window.location.href);
      data.append("timestamp", Date.now());

      fetch(this.settings.ajax_url, {
        method: "POST",
        body: data,
        credentials: "same-origin",
      }).catch((error) => {
        // Silently fail for blocking reports
      });
    },

    /**
     * Helper functions
     */
    escapeHtml: function (text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },

    getCookie: function (name) {
      const value = "; " + document.cookie;
      const parts = value.split("; " + name + "=");
      if (parts.length === 2) {
        const cookieValue = parts.pop().split(";").shift();
        try {
          return decodeURIComponent(cookieValue);
        } catch (e) {
          return cookieValue;
        }
      }
      return null;
    },

    setCookie: function (name, value, expiry) {
      let cookie = name + "=" + encodeURIComponent(value);
      if (expiry) {
        cookie += "; expires=" + expiry.toUTCString();
      }
      cookie += "; path=/; SameSite=Lax";
      if (window.location.protocol === "https:") {
        cookie += "; Secure";
      }
      document.cookie = cookie;
    },

    deleteCookie: function (name) {
      document.cookie =
        name + "=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/";
    },

    /**
     * Public API for managing consent
     */
    updateConsent: function (category, allowed) {
      if (this.consentGiven) {
        this.consentData[category] = allowed;
        this.setConsent(this.consentData);
      }
    },

    /**
     * Public API to check if category is allowed
     */
    isAllowed: function (category) {
      return this.consentData[category] || false;
    },

    /**
     * Public API to show preferences modal
     */
    showConsentModal: function () {
      this.showPreferences();
    },

    /**
     * Public API to withdraw consent
     */
    withdrawConsent: function () {
      this.deleteCookie("cm_consent");
      this.consentGiven = false;
      this.consentData = {};
      this.createBanner();
    },

    /**
     * Debug method to analyze why a cookie was blocked/allowed
     */
    debugCookie: function (cookieName, cookieString = "") {
      const analysis = {
        name: cookieName,
        cookieString: cookieString,
        isThirdParty: this.isThirdPartyCookie(cookieString),
        category: this.categorizeCookie(cookieName, cookieString),
        wouldBeBlocked: false,
        reason: "",
        consentStatus: this.consentData,
      };

      // Check if it's in allowed patterns
      for (let pattern of this.settings.allowed_local_cookies) {
        if (this.matchesPattern(cookieName, pattern)) {
          analysis.reason = `Allowed by pattern: ${pattern}`;
          return analysis;
        }
      }

      // Check third-party status
      if (analysis.isThirdParty) {
        if (this.isWhitelistedThirdParty(cookieString)) {
          analysis.reason = "Third-party but whitelisted";
        } else if (this.settings.block_all_third_party) {
          analysis.reason =
            "Blocked: Third-party cookie (block_all_third_party enabled)";
          analysis.wouldBeBlocked = true;
        }
      }

      // Check consent for category
      if (
        analysis.category !== "necessary" &&
        !this.consentData[analysis.category]
      ) {
        analysis.wouldBeBlocked = true;
        analysis.reason = `Blocked: No consent for ${analysis.category} category`;
      }

      if (!analysis.reason) {
        analysis.reason =
          analysis.category === "necessary"
            ? "Allowed: Necessary category"
            : `Allowed: Consent given for ${analysis.category} category`;
      }

      return analysis;
    },
  };

  // Initialize main cookie manager when DOM is ready
  function initializeMainCookieManager() {
    if (typeof window.cm_frontend_settings !== "undefined") {
      window.CookieManagerFrontend.init();
    } else {
      // Initialize with minimal settings for blocking to work
      window.CookieManagerFrontend.init();
    }
  }

  // Initialize global API BEFORE using Object.assign
  window.CookieManager = window.CookieManager || {};

  // Global API - to work without jQuery, include missing methods
  Object.assign(window.CookieManager, {
    isAllowed: function (category) {
      return (
        window.CookieManagerFrontend &&
        window.CookieManagerFrontend.consentData[category] === true
      );
    },

    getConsent: function () {
      return window.CookieManagerFrontend
        ? { ...window.CookieManagerFrontend.consentData }
        : {};
    },

    hasConsent: function () {
      return window.CookieManagerFrontend
        ? window.CookieManagerFrontend.consentGiven
        : false;
    },

    // Add missing showPreferences method
    showPreferences: function () {
      if (window.CookieManagerFrontend) {
        return window.CookieManagerFrontend.showConsentModal();
      }
    },

    // Add missing updateConsent method
    updateConsent: function (category, allowed) {
      if (window.CookieManagerFrontend) {
        return window.CookieManagerFrontend.updateConsent(category, allowed);
      }
    },

    // Add missing withdrawConsent method
    withdrawConsent: function () {
      if (window.CookieManagerFrontend) {
        return window.CookieManagerFrontend.withdrawConsent();
      }
    },

    showBanner: function () {
      if (window.CookieManagerFrontend) {
        window.CookieManagerFrontend.consentGiven = false;
        window.CookieManagerFrontend.createBanner();
      }
    },

    // Get blocked cookies
    getBlockedCookies: function () {
      return window.CookieManagerFrontend
        ? [...window.CookieManagerFrontend.blockedCookies]
        : [];
    },

    // Get only third-party blocked cookies
    getBlockedThirdPartyCookies: function () {
      if (!window.CookieManagerFrontend) return [];
      return window.CookieManagerFrontend.blockedCookies.filter((cookie) =>
        window.CookieManagerFrontend.isThirdPartyCookie(cookie.cookieString)
      );
    },

    // Check if cookie would be blocked
    wouldBlockCookie: function (cookieName, cookieString = "") {
      if (!window.CookieManagerFrontend) return true; // Default to blocking if not initialized
      const category = window.CookieManagerFrontend.categorizeCookie(
        cookieName,
        cookieString
      );
      return (
        category !== "necessary" &&
        !window.CookieManagerFrontend.consentData[category]
      );
    },

    // Check if cookie is from third-party
    isThirdPartyCookie: function (cookieString) {
      return window.CookieManagerFrontend
        ? window.CookieManagerFrontend.isThirdPartyCookie(cookieString)
        : false;
    },

    // Get statistics about blocked cookies
    getBlockingStats: function () {
      if (!window.CookieManagerFrontend)
        return { total: 0, thirdParty: 0, firstParty: 0, byCategory: {} };

      const blocked = window.CookieManagerFrontend.blockedCookies;
      const stats = {
        total: blocked.length,
        thirdParty: 0,
        firstParty: 0,
        byCategory: {
          necessary: 0,
          functional: 0,
          analytics: 0,
          marketing: 0,
        },
      };

      blocked.forEach((cookie) => {
        if (
          window.CookieManagerFrontend.isThirdPartyCookie(cookie.cookieString)
        ) {
          stats.thirdParty++;
        } else {
          stats.firstParty++;
        }

        if (stats.byCategory[cookie.category] !== undefined) {
          stats.byCategory[cookie.category]++;
        }
      });

      return stats;
    },

    // Debug why a cookie is blocked or allowed
    debugCookie: function (cookieName, cookieString = "") {
      return window.CookieManagerFrontend
        ? window.CookieManagerFrontend.debugCookie(cookieName, cookieString)
        : null;
    },

    // Force scan and block existing cookies
    scanExistingCookies: function () {
      return window.CookieManagerFrontend
        ? window.CookieManagerFrontend.scanAndBlockExistingCookies()
        : [];
    },

    // Test if a cookie string would be blocked
    testCookieBlocking: function (cookieString) {
      if (!window.CookieManagerFrontend)
        return { wouldBeBlocked: true, reason: "Manager not initialized" };

      const cookieName =
        window.CookieManagerFrontend.extractCookieName(cookieString);
      const category = window.CookieManagerFrontend.categorizeCookie(
        cookieName,
        cookieString
      );
      const isThirdParty =
        window.CookieManagerFrontend.isThirdPartyCookie(cookieString);

      return {
        name: cookieName,
        category: category,
        isThirdParty: isThirdParty,
        wouldBeBlocked:
          category !== "necessary" &&
          !window.CookieManagerFrontend.consentData[category],
        reason: window.CookieManagerFrontend.debugCookie(
          cookieName,
          cookieString
        ).reason,
      };
    },

    // Get immediate blocking stats
    getImmediateBlockingStats: function () {
      return window.CM_BLOCKED_ITEMS
        ? {
            isActive: true,
            blockedCookies: window.CM_BLOCKED_ITEMS.cookies
              ? window.CM_BLOCKED_ITEMS.cookies.length
              : 0,
            blockedScripts: window.CM_BLOCKED_ITEMS.scripts
              ? window.CM_BLOCKED_ITEMS.scripts.length
              : 0,
            blockedIframes: window.CM_BLOCKED_ITEMS.iframes
              ? window.CM_BLOCKED_ITEMS.iframes.length
              : 0,
            blockedRequests: window.CM_BLOCKED_ITEMS.requests
              ? window.CM_BLOCKED_ITEMS.requests.length
              : 0,
            totalBlocked:
              (window.CM_BLOCKED_ITEMS.cookies || []).length +
              (window.CM_BLOCKED_ITEMS.scripts || []).length +
              (window.CM_BLOCKED_ITEMS.iframes || []).length +
              (window.CM_BLOCKED_ITEMS.requests || []).length,
          }
        : {
            isActive: false,
            blockedCookies: 0,
            blockedScripts: 0,
            blockedIframes: 0,
            blockedRequests: 0,
            totalBlocked: 0,
          };
    },

    // Get all blocked cookies (immediate + main system)
    getAllBlockedCookies: function () {
      const immediate = window.CM_BLOCKED_ITEMS
        ? window.CM_BLOCKED_ITEMS.cookies || []
        : [];
      const main = window.CookieManagerFrontend
        ? window.CookieManagerFrontend.blockedCookies
        : [];
      return [...immediate, ...main];
    },

    // Force unblock previously blocked items (for testing)
    unblockPreviouslyBlocked: function () {
      if (typeof window.cm_UPDATE_CONSENT === "function" && this.consentGiven) {
        window.cm_UPDATE_CONSENT(this.consentData);
        return true;
      }
      return false;
    },

    // Access to immediate blocker debug functions
    debug: function () {
      if (window.CM_DEBUG) {
        return window.CM_DEBUG;
      }
      return {
        getBlockedCookies: function () {
          return [];
        },
        getBlockedScripts: function () {
          return [];
        },
        getBlockedIframes: function () {
          return [];
        },
        getBlockedRequests: function () {
          return [];
        },
        testCookie: function () {
          return false;
        },
        stats: function () {
          console.log("cm: No immediate blocker active");
        },
      };
    },
  });

  // Initialize when ready (no jQuery dependency)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initializeMainCookieManager();
    });
  } else {
    initializeMainCookieManager();
  }

  // Fallback: Initialize after a short delay regardless
  setTimeout(function () {
    if (
      !window.CookieManagerFrontend.consentGiven &&
      !window.CookieManagerFrontend.settings.consent_type
    ) {
      initializeMainCookieManager();
    }
  }, 500);
})();
