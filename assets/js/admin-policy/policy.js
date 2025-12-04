/**
 * Cookie Manager - Main Policy Coordinator
 * File: assets/js/admin-policy/policy.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  // Initialize when document is ready
  $(document).ready(function () {
    if ($("#cm-policy-form").length) {
      CookieManagerPolicy.init();
    }
  });

  /**
   * Main Policy Management Object
   */
  window.CookieManagerPolicy = {
    // Core state variables
    settings: {},
    selectedTemplate: null,
    editorInitialized: false,
    hasUnsavedChanges: false,
    currentTab: "editor",

    // Module references
    actions: null,
    ajax: null,
    modals: null,
    progress: null,
    results: null,
    utils: null,

    /**
     * Initialize all policy functionality
     */
    init: function () {
      console.log("cm Policy: Initializing...");
      this.settings = window.cmAdminPolicy || {};

      // Initialize modules
      this.initModules();

      // Initialize components
      this.initTabs();
      this.initEditor();
      this.bindEvents();

      // Setup change tracking
      this.setupChangeTracking();

      // Initial state
      this.updateCookieListDependentFields();
      if (this.results) {
        this.results.refreshCookieListPreview();
      }

      console.log("cm Policy: Initialized successfully");
    },

    /**
     * Initialize all policy modules
     */
    initModules: function () {
      if (typeof CookieManagerPolicyActions !== "undefined") {
        this.actions = CookieManagerPolicyActions;
        this.actions.init(this);
      }

      if (typeof CookieManagerPolicyAjax !== "undefined") {
        this.ajax = CookieManagerPolicyAjax;
        this.ajax.init(this);
      }

      if (typeof CookieManagerPolicyModals !== "undefined") {
        this.modals = CookieManagerPolicyModals;
        this.modals.init(this);
      }

      if (typeof CookieManagerPolicyProgress !== "undefined") {
        this.progress = CookieManagerPolicyProgress;
        this.progress.init(this);
      }

      if (typeof CookieManagerPolicyResults !== "undefined") {
        this.results = CookieManagerPolicyResults;
        this.results.init(this);
      }

      if (typeof CookieManagerPolicyUtils !== "undefined") {
        this.utils = CookieManagerPolicyUtils;
        this.utils.init(this);
      }

      if (typeof CookieManagerPageConnection !== "undefined") {
        this.pageConnect = CookieManagerPageConnection;
        this.pageConnect.init(this);
      }
    },

    /**
     * Tab Management
     */
    initTabs: function () {
      const self = this;

      $(".cm-tab-button").on("click", function (e) {
        e.preventDefault();
        const tabId = $(this).data("tab");
        self.switchTab(tabId);
      });

      // Set initial tab
      this.switchTab("editor");
    },

    switchTab: function (tabId) {
      // Update state
      this.currentTab = tabId;

      // Update UI
      $(".cm-tab-button").removeClass("active");
      $('[data-tab="' + tabId + '"]').addClass("active");

      $(".cm-tab-content").hide().removeClass("active");
      $("#" + tabId + "-tab")
        .show()
        .addClass("active");

      // Tab-specific actions
      this.handleTabSwitch(tabId);

      console.log("cm Policy: Switched to tab:", tabId);
    },

    handleTabSwitch: function (tabId) {
      switch (tabId) {
        case "preview":
          if (this.results) {
            this.results.refreshPreview();
          }
          break;
        case "settings":
          if (this.results) {
            this.results.refreshCookieListPreview();
          }
          break;
        case "template":
          break;
        case "editor":
          if (this.editorInitialized && window.tinyMCE) {
            const editor = tinyMCE.get("cookie_policy_content");
            if (editor) {
              setTimeout(() => editor.focus(), 100);
            }
          }
          break;
      }
    },

    /**
     * Editor Management
     */
    initEditor: function () {
      const self = this;

      // Handle TinyMCE initialization
      if (typeof tinyMCE !== "undefined") {
        $(document).on("tinymce-editor-init", function (event, editor) {
          if (editor.id === "cookie_policy_content") {
            self.editorInitialized = true;
            self.setupEditorEvents(editor);
            console.log("cm Policy: TinyMCE editor initialized");
          }
        });

        // Fallback for already loaded TinyMCE
        setTimeout(function () {
          const editor = tinyMCE.get("cookie_policy_content");
          if (editor && !self.editorInitialized) {
            self.editorInitialized = true;
            self.setupEditorEvents(editor);
          }
        }, 1000);
      }

      // Fallback to textarea events
      $("#cookie_policy_content").on("input change", function () {
        self.markAsChanged();
      });

      // Quick action buttons
      this.initEditorActions();
    },

    setupEditorEvents: function (editor) {
      const self = this;

      editor.on("change keyup paste", function () {
        self.markAsChanged();
      });

      editor.on("init", function () {
        console.log("cm Policy: Editor fully loaded");
      });
    },

    initEditorActions: function () {
      const self = this;

      $("#insert-cookie-list").on("click", function () {
        self.insertShortcode("[cm_cookie_list]");
      });

      $("#insert-consent-button").on("click", function () {
        self.insertShortcode("[cm_consent_button]");
      });

      $("#insert-last-updated").on("click", function () {
        self.insertShortcode("[cm_last_updated]");
      });
    },

    /**
     * Bind main events
     */
    bindEvents: function () {
      const self = this;

      // Form handling
      $("#cm-policy-form").on("submit", function (e) {
        e.preventDefault();
        if (self.actions) {
          self.actions.savePolicy();
        }
      });

      // Reset functionality
      $("#reset-policy").on("click", function (e) {
        e.preventDefault();
        if (self.actions) {
          self.actions.resetPolicy();
        }
      });

      // Template selection
      $(document).on("click", "[data-template]", function (e) {
        e.preventDefault();
        const template = $(this).data("template");
        self.selectTemplate(template);
      });

      // Template confirmation
      $("#confirm-template").on("click", function (e) {
        e.preventDefault();
        self.confirmTemplate();
      });

      $("#cancel-template").on("click", function (e) {
        e.preventDefault();
        self.cancelTemplate();
      });

      // Preview
      $("#refresh-preview").on("click", function (e) {
        e.preventDefault();
        if (self.results) {
          self.results.refreshPreview();
        }
      });

      // Settings
      $("#show-cookie-list").on("change", function () {
        self.updateCookieListDependentFields();
        if (self.currentTab === "preview" && self.results) {
          self.results.refreshPreview();
        }
        if (self.results) {
          self.results.refreshCookieListPreview();
        }
      });

      $("#cookie-list-position").on("change", function () {
        const position = $(this).val();
        self.highlightRelevantShortcode(position);
        if (self.currentTab === "preview" && self.results) {
          self.results.refreshPreview();
        }
        if (self.results) {
          self.results.refreshCookieListPreview();
        }
      });

      $("#group-by-category").on("change", function () {
        if (self.currentTab === "preview" && self.results) {
          self.results.refreshPreview();
        }
        if (self.results) {
          self.results.refreshCookieListPreview();
        }
      });

      $("#refresh-cookie-list-preview").on("click", function (e) {
        e.preventDefault();
        if (self.results) {
          self.results.refreshCookieListPreview();
        }
      });

      // Import/Export
      $("#export-policy").on("click", function (e) {
        e.preventDefault();
        if (self.actions) {
          self.actions.exportPolicy();
        }
      });

      $("#import-policy").on("click", function (e) {
        e.preventDefault();
        $("#import-file").click();
      });

      $("#import-file").on("change", function (e) {
        const file = e.target.files[0];
        if (file && self.actions) {
          self.actions.importPolicy(file);
        }
      });

      // Page Management
      $("#create-policy-page").on("click", function (e) {
        e.preventDefault();
        if (self.actions) {
          self.actions.createPolicyPage();
        }
      });
      // Option tab switching for page connection
      $(document).on("click", ".cm-option-tab", function () {
        const option = $(this).data("option");
        if (self.actions && self.actions.switchConnectionOption) {
          self.actions.switchConnectionOption(option);
        }
      });

      // Page selection
      $(document).on("change", "#existing-page-select", function () {
        const pageId = parseInt($(this).val());
        if (self.actions && self.actions.selectPage) {
          self.actions.selectPage(pageId);
        }
      });

      // Connect existing page
      $(document).on("click", "#connect-existing-page", function () {
        if (self.actions && self.actions.connectExistingPage) {
          self.actions.connectExistingPage();
        }
      });

      // Disconnect page (update existing event)
      $(document).on("click", "#disconnect-policy-page", function (e) {
        e.preventDefault();
        if (self.actions) {
          self.actions.disconnectPolicyPage();
        }
      });
      // Page Management
      $("#refresh-pages").on("click", function (e) {
        e.preventDefault();
        if (self.actions) {
          self.actions.loadAvailablePages(true);
        }
      });

      // Shortcodes
      $(".cm-shortcode-item code").on("click", function () {
        const shortcode = $(this).text();
        if (self.utils) {
          self.utils.copyToClipboard(shortcode);
          self.utils.showNotice("success", "Shortcode copied: " + shortcode);
        }
      });

      // Add visual feedback
      $(".cm-shortcode-item code")
        .attr("title", "Click to copy")
        .css("cursor", "pointer");
    },

    /**
     * Template handling
     */
    selectTemplate: function (template) {
      this.selectedTemplate = template;

      // Visual feedback
      $(".cm-template-card").removeClass("selected");
      $('[data-template="' + template + '"]')
        .closest(".cm-template-card")
        .addClass("selected");

      // Check for existing content
      const currentContent = this.getEditorContent().trim();
      if (currentContent.length > 0) {
        $(".cm-template-warning").slideDown();
      } else {
        this.loadTemplate(template);
      }
    },

    confirmTemplate: function () {
      if (this.selectedTemplate) {
        this.loadTemplate(this.selectedTemplate);
        this.cancelTemplate();
      }
    },

    cancelTemplate: function () {
      $(".cm-template-warning").slideUp();
      $(".cm-template-card").removeClass("selected");
      this.selectedTemplate = null;
    },

    loadTemplate: function (template) {
      if (!this.ajax) return;

      const self = this;

      this.showLoading("Loading template...");

      this.ajax
        .loadTemplate(template)
        .then(function (response) {
          self.setEditorContent(response.content);
          self.switchTab("editor");
          self.showNotice("success", "Template loaded successfully.");
        })
        .catch(function (error) {
          self.showNotice("error", error.message || "Failed to load template.");
        })
        .finally(function () {
          self.hideLoading();
        });
    },

    /**
     * Editor content management
     */
    insertShortcode: function (shortcode) {
      if (this.editorInitialized && window.tinyMCE) {
        const editor = tinyMCE.get("cookie_policy_content");
        if (editor) {
          editor.insertContent(shortcode);
          this.markAsChanged();
          return;
        }
      }

      // Fallback to textarea
      const textarea = $("#cookie_policy_content")[0];
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;

        textarea.value =
          text.substring(0, start) + shortcode + text.substring(end);
        textarea.setSelectionRange(
          start + shortcode.length,
          start + shortcode.length
        );
        textarea.focus();
        this.markAsChanged();
      }
    },

    getEditorContent: function () {
      if (this.editorInitialized && window.tinyMCE) {
        const editor = tinyMCE.get("cookie_policy_content");
        if (editor) {
          return editor.getContent();
        }
      }
      return $("#cookie_policy_content").val() || "";
    },

    setEditorContent: function (content) {
      if (this.editorInitialized && window.tinyMCE) {
        const editor = tinyMCE.get("cookie_policy_content");
        if (editor) {
          editor.setContent(content);
        } else {
          $("#cookie_policy_content").val(content);
        }
      } else {
        $("#cookie_policy_content").val(content);
      }
      this.markAsChanged();
    },

    /**
     * Get scanner settings
     */
    getSettings: function () {
      return this.settings;
    },

    /**
     * Settings management
     */
    updateCookieListDependentFields: function () {
      const isEnabled = $("#show-cookie-list").is(":checked");
      const $dependentRows = $(".cookie-list-dependent");

      if (isEnabled) {
        $dependentRows.show().removeClass("hidden");
      } else {
        $dependentRows.hide().addClass("hidden");
      }
    },

    highlightRelevantShortcode: function (position) {
      $(".cm-shortcode-item").removeClass("highlighted");

      if (position === "shortcode") {
        $(".cm-shortcode-item").first().addClass("highlighted").css({
          "background-color": "#fff3cd",
          "border-left-color": "#f0ad4e",
        });
      }
    },

    /**
     * Change Tracking
     */
    setupChangeTracking: function () {
      const self = this;

      // Track form changes
      $("#cm-policy-form").on("change", "input, select, textarea", function () {
        self.markAsChanged();
      });

      // Browser warning
      $(window).on("beforeunload", function () {
        if (self.hasUnsavedChanges) {
          return "You have unsaved changes. Are you sure you want to leave?";
        }
      });
    },

    markAsChanged: function () {
      this.hasUnsavedChanges = true;
      if (this.utils) {
        this.utils.updateSaveIndicator("unsaved");
      }
    },

    markAsSaved: function () {
      this.hasUnsavedChanges = false;
      if (this.utils) {
        this.utils.updateSaveIndicator("saved");
        // Auto-hide after delay
        setTimeout(() => {
          this.utils.updateSaveIndicator("hidden");
        }, 3000);
      }
    },

    /**
     * Utility methods
     */
    showNotice: function (type, message) {
      if (this.utils) {
        this.utils.showNotice(type, message);
      }
    },

    showLoading: function (message) {
      if (this.utils) {
        this.utils.showLoading(message);
      }
    },

    hideLoading: function () {
      if (this.utils) {
        this.utils.hideLoading();
      }
    },

    /**
     * Public API
     */
    api: {
      switchTab: function (tabId) {
        return CookieManagerPolicy.switchTab(tabId);
      },
      getContent: function () {
        return CookieManagerPolicy.getEditorContent();
      },
      setContent: function (content) {
        return CookieManagerPolicy.setEditorContent(content);
      },
      save: function () {
        if (CookieManagerPolicy.actions) {
          return CookieManagerPolicy.actions.savePolicy();
        }
      },
      refreshPreview: function () {
        if (CookieManagerPolicy.results) {
          return CookieManagerPolicy.results.refreshPreview();
        }
      },
      markAsChanged: function () {
        return CookieManagerPolicy.markAsChanged();
      },
    },
  };

  // Global access
  window.cmolicy = CookieManagerPolicy.api;
})(jQuery);
