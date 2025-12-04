/**
 * Cookie Manager - Admin JavaScript
 * File: assets/js/admin.js
 */

(function ($) {
  "use strict";

  // Initialize when document is ready
  $(document).ready(function () {
    CookieManagerAdmin.init();
  });

  /**
   * Main Admin Object
   */
  window.CookieManagerAdmin = {
    /**
     * Initialize all admin functionality
     */
    init: function () {
      this.initCookieList();
      this.initModals();
    },

    /**
     * Initialize Cookie List Page
     */
    initCookieList: function () {
      // Add new cookie button
      $("#add-new-cookie, #scan-cookies-empty").on("click", function () {
        CookieManagerAdmin.openCookieModal();
      });

      // Scan cookies button
      $("#scan-cookies").on("click", function () {
        CookieManagerAdmin.scanCookies();
      });

      // Edit cookie buttons
      $(document).on("click", ".edit-cookie", function () {
        const cookieId = $(this).data("cookie-id");
        CookieManagerAdmin.editCookie(cookieId);
      });

      // Delete cookie buttons
      $(document).on("click", ".delete-cookie", function () {
        const cookieId = $(this).data("cookie-id");
        CookieManagerAdmin.deleteCookie(cookieId);
      });

      // Cookie form submission
      $("#cookie-form").on("submit", function (e) {
        e.preventDefault();
        CookieManagerAdmin.saveCookie();
      });
    },

    /**
     * Initialize Modals
     */
    initModals: function () {
      // Close modal handlers
      $(document).on("click", ".cm-modal-close", function () {
        CookieManagerAdmin.closeModal();
      });

      // Close modal when clicking outside
      $(document).on("click", ".cm-modal", function (e) {
        if (e.target === this) {
          CookieManagerAdmin.closeModal();
        }
      });

      // Prevent modal close when clicking inside modal content
      $(document).on("click", ".cm-modal-content", function (e) {
        e.stopPropagation();
      });
    },

    /**
     * Open Cookie Modal
     */
    openCookieModal: function (cookieData = null) {
      const modal = $("#cookie-modal");
      const form = $("#cookie-form")[0];

      // Reset form
      form.reset();

      if (cookieData) {
        // Edit mode
        $("#modal-title").text("Edit Cookie");
        $("#cookie-id").val(cookieData.id);
        $("#cookie-name").val(cookieData.name);
        $("#cookie-description").val(cookieData.description);
        $("#cookie-category").val(cookieData.category);
        $("#cookie-display").prop("checked", cookieData.display == 1);
      } else {
        // Add mode
        $("#modal-title").text("Add New Cookie");
        $("#cookie-id").val("");
        $("#cookie-display").prop("checked", true);
      }

      modal.show();
    },

    /**
     * Edit Cookie
     */
    editCookie: function (cookieId) {
      // Get cookie data via AJAX
      $.ajax({
        url: cm_ajax.ajax_url,
        type: "POST",
        data: {
          action: "cm_get_cookie",
          nonce: cm_ajax.nonce,
          cookie_id: cookieId,
        },
        success: function (response) {
          if (response.success) {
            CookieManagerAdmin.openCookieModal(response.data);
          }
        },
      });
    },

    /**
     * Delete Cookie
     */
    deleteCookie: function (cookieId) {
      if (confirm(cm_ajax.strings.confirm_delete)) {
        $.ajax({
          url: cm_ajax.ajax_url,
          type: "POST",
          data: {
            action: "cm_delete_cookie",
            nonce: cm_ajax.nonce,
            cookie_id: cookieId,
          },
          success: function (response) {
            if (response.success) {
              $('[data-cookie-id="' + cookieId + '"]').fadeOut(function () {
                $(this).remove();
              });
              CookieManagerAdmin.showNotice(
                "success",
                "Cookie deleted successfully."
              );
            } else {
              CookieManagerAdmin.showNotice(
                "error",
                "Failed to delete cookie."
              );
            }
          },
        });
      }
    },

    /**
     * Save Cookie
     */
    saveCookie: function () {
      const $form = $("#cookie-form");
      const formData = new FormData($form[0]);
      formData.append("action", "cm_save_cookie");
      formData.append("nonce", cm_ajax.nonce);

      this.showLoading($form);

      $.ajax({
        url: cm_ajax.ajax_url,
        type: "POST",
        data: formData,
        processData: false,
        contentType: false,
        success: function (response) {
          if (response.success) {
            CookieManagerAdmin.closeModal();
            CookieManagerAdmin.showNotice(
              "success",
              "Cookie saved successfully."
            );
            // Refresh the page to show updated data
            setTimeout(function () {
              location.reload();
            }, 1000);
          } else {
            CookieManagerAdmin.showNotice(
              "error",
              response.data.message || "Failed to save cookie."
            );
          }
        },
        error: function () {
          CookieManagerAdmin.showNotice("error", "Failed to save cookie.");
        },
        complete: function () {
          CookieManagerAdmin.hideLoading($form);
        },
      });
    },

    /**
     * Scan Cookies
     */
    scanCookies: function () {
      const modal = $("#scan-results-modal");
      const progress = $("#scan-progress");
      const results = $("#scan-results");

      modal.show();
      progress.show();
      results.hide();

      // Animate progress bar
      let width = 0;
      const progressInterval = setInterval(function () {
        width += Math.random() * 15;
        if (width > 95) width = 95;
        $(".cm-progress-fill").css("width", width + "%");
      }, 200);

      $.ajax({
        url: cm_ajax.ajax_url,
        type: "POST",
        data: {
          action: "cm_scan_cookies",
          nonce: cm_ajax.nonce,
        },
        success: function (response) {
          clearInterval(progressInterval);
          $(".cm-progress-fill").css("width", "100%");

          setTimeout(function () {
            progress.hide();
            results.show();

            if (response.success) {
              $("#scan-count").text(response.data.count);
              CookieManagerAdmin.showNotice(
                "success",
                cm_ajax.strings.scan_complete
              );
            } else {
              CookieManagerAdmin.showNotice("error", "Scan failed.");
            }
          }, 500);
        },
        error: function () {
          clearInterval(progressInterval);
          CookieManagerAdmin.showNotice("error", "Scan failed.");
          CookieManagerAdmin.closeModal();
        },
      });
    },

    /**
     * Close Modal
     */
    closeModal: function () {
      $(".cm-modal").hide();
    },

    /**
     * Show Loading State
     */
    showLoading: function ($element) {
      $element.addClass("cm-loading");
      $element.find('button[type="submit"]').prop("disabled", true);
    },

    /**
     * Hide Loading State
     */
    hideLoading: function ($element) {
      $element.removeClass("cm-loading");
      $element.find('button[type="submit"]').prop("disabled", false);
    },

    /**
     * Show Notice
     */
    showNotice: function (type, message) {
      const notice = $(
        '<div class="cm-notice ' + type + '">' + message + "</div>"
      );
      $(".cm-settings-footer").after(notice);

      setTimeout(function () {
        notice.fadeOut(function () {
          notice.remove();
        });
      }, 5000);
    },
  };

  // Global functions for modal management
  window.CMCloseModal = function () {
    CookieManagerAdmin.closeModal();
  };
})(jQuery);
