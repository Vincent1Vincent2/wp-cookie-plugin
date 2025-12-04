/**
 * Cookie Manager - Policy Actions Module
 * File: assets/js/admin-policy/policy-actions.js
 * Version: 2.1
 */

(function ($) {
  "use strict";

  /**
   * Policy Actions Module
   */
  window.CookieManagerPolicyActions = {
    // Reference to main policy object
    policy: null,
    availablePages: [],
    selectedPage: null,

    /**
     * Initialize actions module
     */
    init: function (policyInstance) {
      this.policy = policyInstance;
      console.log("cm Policy Actions: Initialized");
      this.initPageConnection();
    },

    initPageConnection: function () {
      const self = this;

      // Option tab switching
      $(document).on("click", ".cm-option-tab", function () {
        const option = $(this).data("option");
        self.switchConnectionOption(option);
      });

      // Page selection
      $(document).on("change", "#existing-page-select", function () {
        const pageId = parseInt($(this).val());
        self.selectPage(pageId);
      });

      // Connect existing page
      $(document).on("click", "#connect-existing-page", function () {
        self.connectExistingPage();
      });

      // Load available pages on init
      this.loadAvailablePages();
    },

    /**
     * Switch between connection options
     */
    switchConnectionOption: function (option) {
      $(".cm-option-tab").removeClass("active");
      $(`.cm-option-tab[data-option="${option}"]`).addClass("active");

      $(".cm-option-content").removeClass("active").hide();
      $(`#${option}-page-option`).addClass("active").show();

      if (option === "existing" && this.availablePages.length === 0) {
        this.loadAvailablePages();
      }
    },

    /**
     * Save Policy
     */
    savePolicy: function () {
      if (!this.policy || !this.policy.ajax) return;

      const self = this;

      // Ensure TinyMCE content is saved
      if (this.policy.editorInitialized && window.tinyMCE) {
        const editor = tinyMCE.get("cookie_policy_content");
        if (editor) {
          editor.save();
        }
      }

      const formData = new FormData($("#cm-policy-form")[0]);
      this.policy.showLoading("Saving policy...");

      this.policy.ajax
        .savePolicy(formData)
        .then(function (response) {
          self.policy.showNotice("success", "Policy saved successfully!");
          self.policy.markAsSaved();
        })
        .catch(function (error) {
          self.policy.showNotice(
            "error",
            error.message || "Failed to save policy."
          );
        })
        .finally(function () {
          self.policy.hideLoading();
        });
    },

    /**
     * Reset Policy
     */
    resetPolicy: function () {
      if (!this.policy) return;

      if (
        confirm(
          "Are you sure you want to reset the policy? This will clear all content and settings."
        )
      ) {
        this.policy.setEditorContent("");
        $("#show-cookie-list").prop("checked", true).trigger("change");
        $("#cookie-list-position").val("bottom").trigger("change");
        $("#group-by-category").prop("checked", true).trigger("change");
        $("#page-template").val("default");
        this.policy.markAsChanged();
        this.policy.showNotice("info", "Policy reset to defaults.");
      }
    },

    /**
     * Export Policy
     */
    exportPolicy: function () {
      if (!this.policy) return;

      const content = this.policy.getEditorContent();
      const settings = this.getPolicySettings();

      const exportData = {
        content: content,
        settings: settings,
        exported_at: new Date().toISOString(),
        plugin_version: "1.0.0",
      };

      this.downloadJSON(exportData, "cookie-policy-export");
      this.policy.showNotice("success", "Policy exported successfully.");
    },

    /**
     * Import Policy
     */
    importPolicy: function (file) {
      if (!this.policy) return;

      const self = this;

      if (!file.type.includes("json") && !file.name.endsWith(".json")) {
        this.policy.showNotice("error", "Please select a valid JSON file.");
        return;
      }

      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const data = JSON.parse(e.target.result);
          self.processImportData(data);
        } catch (error) {
          self.policy.showNotice("error", "Invalid file format.");
        }
      };

      reader.onerror = function () {
        self.policy.showNotice("error", "Failed to read file.");
      };

      reader.readAsText(file);
    },

    /**
     * Process Import Data
     */
    processImportData: function (data) {
      if (!this.policy) return;

      if (data.content) {
        this.policy.setEditorContent(data.content);
      }

      if (data.settings) {
        this.setPolicySettings(data.settings);
      }

      this.policy.showNotice("success", "Policy imported successfully.");
      this.policy.switchTab("editor");
    },

    /**
     * Get Policy Settings
     */
    getPolicySettings: function () {
      return {
        show_cookie_list: $("#show-cookie-list").is(":checked"),
        cookie_list_position: $("#cookie-list-position").val(),
        group_by_category: $("#group-by-category").is(":checked"),
        policy_page_template: $("#page-template").val(),
      };
    },

    /**
     * Set Policy Settings
     */
    setPolicySettings: function (settings) {
      if (settings.show_cookie_list !== undefined) {
        $("#show-cookie-list")
          .prop("checked", settings.show_cookie_list)
          .trigger("change");
      }
      if (settings.cookie_list_position) {
        $("#cookie-list-position")
          .val(settings.cookie_list_position)
          .trigger("change");
      }
      if (settings.group_by_category !== undefined) {
        $("#group-by-category").prop("checked", settings.group_by_category);
      }
      if (settings.policy_page_template) {
        $("#page-template").val(settings.policy_page_template);
      }
    },

    /**
     * Download JSON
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
     * Create Policy Page
     */
    createPolicyPage: function () {
      if (!this.policy || !this.policy.ajax) return;

      const self = this;

      if (this.policy.hasUnsavedChanges) {
        if (
          !confirm(
            "Create page with current content? Any unsaved changes will be included."
          )
        ) {
          return;
        }
      }

      this.policy.showLoading("Creating policy page...");

      this.policy.ajax
        .createPolicyPage(
          this.policy.getEditorContent(),
          $("#page-template").val()
        )
        .then(function (response) {
          self.policy.showNotice(
            "success",
            "Policy page created successfully."
          );
          self.addPageManagementLinks(response);
        })
        .catch(function (error) {
          self.policy.showNotice(
            "error",
            error.message || "Failed to create policy page."
          );
        })
        .finally(function () {
          self.policy.hideLoading();
        });
    },

    /**
     * Connect existing page
     */
    connectExistingPage: function () {
      if (!this.selectedPage || !this.policy) return;

      const self = this;
      const updateContent = $("#update-page-content").is(":checked");

      // Confirm if page has content and will be overwritten
      if (this.selectedPage.has_content && updateContent) {
        if (
          !confirm(
            "This page already has content. Are you sure you want to replace it with the policy content?"
          )
        ) {
          return;
        }
      }

      // Show loading if method exists
      if (this.policy.showLoading) {
        this.policy.showLoading("Connecting page...");
      }

      // Use ajax module if available, otherwise make direct request
      const ajaxMethod =
        this.policy.ajax && this.policy.ajax.makeRequest
          ? this.policy.ajax.makeRequest("cm_connect_policy_page", {
              page_id: this.selectedPage.id,
              update_content: updateContent ? 1 : 0,
            })
          : this.makeDirectAjaxRequest("cm_connect_policy_page", {
              page_id: this.selectedPage.id,
              update_content: updateContent ? 1 : 0,
            });

      ajaxMethod
        .then(function (response) {
          if (self.policy.showNotice) {
            self.policy.showNotice("success", response.message);
          }
          self.handleSuccessfulConnection(response);
        })
        .catch(function (error) {
          if (self.policy.showNotice) {
            self.policy.showNotice(
              "error",
              "Failed to connect page: " + error.message
            );
          }
        })
        .finally(function () {
          if (self.policy.hideLoading) {
            self.policy.hideLoading();
          }
        });
    },

    /**
     * Handle successful page connection
     */
    handleSuccessfulConnection: function (response) {
      // Update page info display
      const connectedHtml = `
        <div class="cm-connected-page-info">
          <p class="cm-page-status connected">
        
            Connected to: <strong>${response.page_title}</strong>
          </p>
          
          <div class="cm-page-actions">
            <a href="${response.edit_url}" class="button button-secondary" target="_blank">
              Edit Page
            </a>
            <a href="${response.view_url}" class="button button-secondary" target="_blank">
              View Page
            </a>
            <button type="button" class="button button-secondary" id="disconnect-policy-page">
              Disconnect Page
            </button>
          </div>
          
          <div class="cm-page-sync-options" style="margin-top: 15px;">
            <label>
              <input type="checkbox" id="auto-sync-content" name="auto_sync_content" value="1">
              Automatically sync policy content to this page when saving
            </label>
          </div>
        </div>
        <p id="policy_page_id" style="display: none;">${response.page_id}</p>
      `;

      $(".cm-no-page-connected").replaceWith(connectedHtml);

      // Reset form
      this.resetConnectionForm();
    },

    /**
     * Disconnect policy page
     */
    disconnectPolicyPage: function () {
      if (!this.policy) return;

      if (
        !confirm(
          "Are you sure you want to disconnect this page? The page will not be deleted, but it will no longer be used as your cookie policy page."
        )
      ) {
        return;
      }

      const self = this;
      const pageId = $("#policy_page_id").text();

      if (this.policy.showLoading) {
        this.policy.showLoading("Disconnecting page...");
      }

      // Use ajax module if available, otherwise make direct request
      const ajaxMethod =
        this.policy.ajax && this.policy.ajax.makeRequest
          ? this.policy.ajax.makeRequest("cm_disconnect_policy_page", {
              page_id: pageId,
            })
          : this.makeDirectAjaxRequest("cm_disconnect_policy_page", {
              page_id: pageId,
            });

      ajaxMethod
        .then(function (response) {
          if (self.policy.showNotice) {
            self.policy.showNotice("success", response.message);
          }
          self.handleSuccessfulDisconnection();
        })
        .catch(function (error) {
          if (self.policy.showNotice) {
            self.policy.showNotice(
              "error",
              "Failed to disconnect page: " + error.message
            );
          }
        })
        .finally(function () {
          if (self.policy.hideLoading) {
            self.policy.hideLoading();
          }
        });
    },

    /**
     * Handle successful page disconnection
     */
    handleSuccessfulDisconnection: function () {
      const disconnectedHtml = `
        <div class="cm-no-page-connected">
          <p class="cm-page-status disconnected">
            No policy page connected
          </p>
          
          <div class="cm-connection-options">
            <div class="cm-option-tabs">
              <button type="button" class="cm-option-tab active" data-option="existing">
                Connect Existing Page
              </button>
              <button type="button" class="cm-option-tab" data-option="create">
                Create New Page
              </button>
            </div>
            
            <div class="cm-option-content active" id="existing-page-option">
              <!-- Existing page connection content here -->
            </div>
            
            <div class="cm-option-content" id="create-page-option" style="display: none;">
              <!-- Create page content here -->
            </div>
          </div>
        </div>
      `;

      $(".cm-connected-page-info").replaceWith(disconnectedHtml);
      $("#policy_page_id").remove();

      // Reinitialize if needed
      this.loadAvailablePages();
    },

    /**
     * Load available pages
     */
    loadAvailablePages: function (refresh = false) {
      if (!this.policy || !this.policy.ajax) return;

      const self = this;
      const $select = $("#existing-page-select");

      if (refresh || this.availablePages.length === 0) {
        $select.html('<option value="">Loading pages...</option>');

        this.policy.ajax
          .getAvailablePages()
          .then(function (response) {
            self.availablePages = response.pages || [];
            self.populatePageSelect();
          })
          .catch(function (error) {
            $select.html('<option value="">Failed to load pages</option>');
            if (self.policy.showNotice) {
              self.policy.showNotice(
                "error",
                "Failed to load available pages: " + error.message
              );
            }
          });
      }
    },

    /**
     * Populate page select dropdown
     */
    populatePageSelect: function () {
      const $select = $("#existing-page-select");
      let html = '<option value="">Choose a page...</option>';

      if (this.availablePages.length === 0) {
        html = '<option value="">No pages available</option>';
      } else {
        this.availablePages.forEach(function (page) {
          const statusIndicator =
            page.status !== "publish" ? ` (${page.status})` : "";
          const contentIndicator = page.has_content
            ? ` - ${page.word_count} words`
            : " - Empty";

          html += `<option value="${page.id}">
        ${page.title}${statusIndicator}${contentIndicator}
      </option>`;
        });

        html += '<option value="refresh">🔄 Refresh page list</option>';
      }

      $select.html(html);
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

      const page = this.availablePages.find((p) => p.id === pageId);

      if (!page) {
        this.hidePagePreview();
        return;
      }

      this.selectedPage = page;
      this.showPagePreview(page);
    },

    /**
     * Show page preview
     */
    showPagePreview: function (page) {
      const $preview = $("#page-preview");
      const $options = $("#connection-options");

      $preview
        .find(".cm-page-status-badge")
        .removeClass("draft private")
        .addClass(page.status)
        .text(page.status.toUpperCase());

      $preview
        .find(".cm-page-word-count")
        .text(page.word_count > 0 ? `${page.word_count} words` : "No content");

      $preview
        .find(".cm-page-modified")
        .text("Modified: " + this.policy.utils.formatDate(page.modified));

      $preview.find(".cm-preview-edit").attr("href", page.edit_url);
      $preview.find(".cm-preview-view").attr("href", page.view_url);

      $(".cm-warning-text").remove();

      if (page.has_content) {
        $("#update-page-content").prop("checked", false);
        $("#update-page-content")
          .closest("label")
          .after(
            '<p class="cm-warning-text" style="color: #d63638; font-size: 12px; margin: 5px 0;">' +
              "Warning: This page already has content that will be replaced." +
              "</p>"
          );
      } else {
        $("#update-page-content").prop("checked", true);
      }

      $preview.show();
      $options.show();
    },

    /**
     * Add Page Management Links
     */
    addPageManagementLinks: function (data) {
      const linksHtml = `
        <p>
          <a href="${data.edit_url}" target="_blank" class="button button-secondary">
          </a>
          <a href="${data.view_url}" target="_blank" class="button button-secondary">
          </a>
        </p>
      `;

      $("#create-policy-page").closest("td").append(linksHtml);
      $("#create-policy-page").hide();
    },
  };
})(jQuery);
