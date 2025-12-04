/**
 * Cookie Manager - Frontend Blocker Modal Module
 * File: assets/js/frontend-blocker/blocker-modal.js
 * Version: 2.1
 */

(function () {
  "use strict";

  /**
   * Blocker Modal Module
   */
  window.CookieManagerBlockerModal = {
    // Reference to main blocker object
    blocker: null,

    // Modal state
    activeModals: new Set(),
    modalStack: [],

    /**
     * Initialize modal module
     */
    init: function (blockerInstance) {
      this.blocker = blockerInstance;
      this.bindEvents();
      console.log("cm Blocker Modal: Initialized");
    },

    /**
     * Bind modal events
     */
    bindEvents: function () {
      const self = this;

      // Close modals on escape key
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          self.closeTopModal();
        }
      });

      // Close modals on background click
      document.addEventListener("click", function (e) {
        if (e.target.classList.contains("cm-blocker-modal-overlay")) {
          self.closeModal(e.target.id);
        }
      });

      // Close button handlers
      document.addEventListener("click", function (e) {
        if (e.target.classList.contains("cm-blocker-modal-close")) {
          const modal = e.target.closest(".cm-blocker-modal-overlay");
          if (modal) {
            self.closeModal(modal.id);
          }
        }
      });
    },

    /**
     * Show blocking details modal
     */
    showBlockingDetailsModal: function (blockingData) {
      const modalId = "cm-blocking-details-modal";
      const modalHtml = `
        <div id="${modalId}" class="cm-blocker-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-blocker-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 800px; max-height: 90%; height: 600px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-blocker-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Blocking Details</h3>
              <button class="cm-blocker-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-blocker-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              ${this.formatBlockingDetailsHtml(blockingData)}
            </div>
            <div class="cm-blocker-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="cm-blocker-modal-close button">Close</button>
            </div>
          </div>
        </div>
      `;

      this.showModal(modalId, modalHtml);
    },

    /**
     * Show consent status modal
     */
    showConsentStatusModal: function (consentState) {
      const modalId = "cm-consent-status-modal";
      const modalHtml = `
        <div id="${modalId}" class="cm-blocker-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-blocker-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-blocker-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px;">Consent Status</h3>
              <button class="cm-blocker-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-blocker-modal-body" style="margin-bottom: 20px;">
              ${this.formatConsentStatusHtml(consentState)}
            </div>
            <div class="cm-blocker-modal-footer" style="text-align: right;">
              <button class="cm-blocker-modal-close button">Close</button>
            </div>
          </div>
        </div>
      `;

      this.showModal(modalId, modalHtml);
    },

    /**
     * Show statistics modal
     */
    showStatisticsModal: function (stats) {
      const modalId = "cm-statistics-modal";
      const modalHtml = `
        <div id="${modalId}" class="cm-blocker-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-blocker-modal-content" style="
            background: white; padding: 0; border-radius: 5px; 
            max-width: 90%; width: 700px; max-height: 90%;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); display: flex; flex-direction: column;">
            <div class="cm-blocker-modal-header" style="padding: 15px 20px; border-bottom: 1px solid #ddd; flex-shrink: 0;">
              <h3 style="margin: 0; font-size: 18px; display: inline-block;">Blocking Statistics</h3>
              <button class="cm-blocker-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-blocker-modal-body" style="padding: 20px; flex: 1; overflow-y: auto;">
              ${this.formatStatisticsHtml(stats)}
            </div>
            <div class="cm-blocker-modal-footer" style="padding: 15px 20px; border-top: 1px solid #ddd; text-align: right; flex-shrink: 0;">
              <button class="cm-blocker-modal-close button">Close</button>
            </div>
          </div>
        </div>
      `;

      this.showModal(modalId, modalHtml);
    },

    /**
     * Show error modal
     */
    showErrorModal: function (title, message) {
      const modalId = "cm-error-modal";
      const modalHtml = `
        <div id="${modalId}" class="cm-blocker-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-blocker-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-blocker-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px; color: #d63638;">${title}</h3>
              <button class="cm-blocker-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-blocker-modal-body" style="margin-bottom: 20px;">
              <p>${message}</p>
            </div>
            <div class="cm-blocker-modal-footer" style="text-align: right;">
              <button class="cm-blocker-modal-close button">OK</button>
            </div>
          </div>
        </div>
      `;

      this.showModal(modalId, modalHtml);
    },

    /**
     * Show confirmation modal
     */
    showConfirmationModal: function (title, message, onConfirm, onCancel) {
      const modalId = "cm-confirmation-modal";
      const modalHtml = `
        <div id="${modalId}" class="cm-blocker-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center;">
          <div class="cm-blocker-modal-content" style="
            background: white; padding: 20px; border-radius: 5px; 
            max-width: 500px; width: 90%; box-shadow: 0 5px 15px rgba(0,0,0,0.3);">
            <div class="cm-blocker-modal-header" style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #ddd;">
              <h3 style="margin: 0; font-size: 18px;">${title}</h3>
              <button class="cm-blocker-modal-close" style="float: right; background: none; border: none; font-size: 20px; cursor: pointer;">&times;</button>
            </div>
            <div class="cm-blocker-modal-body" style="margin-bottom: 20px;">
              <p>${message}</p>
            </div>
            <div class="cm-blocker-modal-footer" style="text-align: right;">
              <button id="cm-modal-cancel" class="button" style="margin-right: 10px;">Cancel</button>
              <button id="cm-modal-confirm" class="button button-primary">Confirm</button>
            </div>
          </div>
        </div>
      `;

      this.showModal(modalId, modalHtml);

      // Bind confirmation events
      const modal = document.getElementById(modalId);
      if (modal) {
        modal
          .querySelector("#cm-modal-confirm")
          .addEventListener("click", () => {
            this.closeModal(modalId);
            if (onConfirm) onConfirm();
          });

        modal
          .querySelector("#cm-modal-cancel")
          .addEventListener("click", () => {
            this.closeModal(modalId);
            if (onCancel) onCancel();
          });

        modal
          .querySelector(".cm-blocker-modal-close")
          .addEventListener("click", () => {
            this.closeModal(modalId);
            if (onCancel) onCancel();
          });
      }
    },

    /**
     * Show loading modal
     */
    showLoadingModal: function (message = "Loading...") {
      const modalId = "cm-loading-modal";
      const modalHtml = `
        <div id="${modalId}" class="cm-blocker-modal-overlay" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0,0,0,0.7); z-index: 999999; 
          display: flex; align-items: center; justify-content: center; 
          color: white; font-size: 16px;">
          <div style="text-align: center;">
            <div style="margin-bottom: 15px;">
              <div class="cm-spinner" style="border: 3px solid rgba(255,255,255,0.3); border-top: 3px solid white; border-radius: 50%; width: 40px; height: 40px; animation: cm-spin 1s linear infinite; margin: 0 auto;"></div>
            </div>
            <div id="loading-message">${message}</div>
          </div>
        </div>
        <style>
          @keyframes cm-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      `;

      this.showModal(modalId, modalHtml);
    },

    /**
     * Update loading modal message
     */
    updateLoadingMessage: function (message) {
      const messageEl = document.querySelector(
        "#cm-loading-modal #loading-message"
      );
      if (messageEl) {
        messageEl.textContent = message;
      }
    },

    /**
     * Generic show modal method
     */
    showModal: function (modalId, modalHtml) {
      // Remove existing modal with same ID
      this.closeModal(modalId);

      // Add modal to DOM
      document.body.insertAdjacentHTML("beforeend", modalHtml);

      // Track modal
      this.activeModals.add(modalId);
      this.modalStack.push(modalId);

      // Prevent body scroll
      document.body.style.overflow = "hidden";
    },

    /**
     * Close specific modal
     */
    closeModal: function (modalId) {
      const modal = document.getElementById(modalId);
      if (modal) {
        modal.remove();
      }

      // Remove from tracking
      this.activeModals.delete(modalId);
      const stackIndex = this.modalStack.indexOf(modalId);
      if (stackIndex > -1) {
        this.modalStack.splice(stackIndex, 1);
      }

      // Restore body scroll if no modals left
      if (this.activeModals.size === 0) {
        document.body.style.overflow = "";
      }
    },

    /**
     * Close top modal in stack
     */
    closeTopModal: function () {
      if (this.modalStack.length > 0) {
        const topModalId = this.modalStack[this.modalStack.length - 1];
        this.closeModal(topModalId);
      }
    },

    /**
     * Close all modals
     */
    closeAll: function () {
      const modalIds = Array.from(this.activeModals);
      modalIds.forEach((modalId) => this.closeModal(modalId));
    },

    /**
     * Check if any modal is open
     */
    isModalOpen: function () {
      return this.activeModals.size > 0;
    },

    /**
     * Format blocking details HTML
     */
    formatBlockingDetailsHtml: function (blockingData) {
      if (!blockingData) {
        return "<p>No blocking data available.</p>";
      }

      const stats = blockingData.stats || {};

      return `
        <div class="blocking-details">
          <div class="stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.cookies || 0
              }</div>
              <div style="color: #666;">Cookies Blocked</div>
            </div>
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.scripts || 0
              }</div>
              <div style="color: #666;">Scripts Blocked</div>
            </div>
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.iframes || 0
              }</div>
              <div style="color: #666;">Iframes Blocked</div>
            </div>
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.requests || 0
              }</div>
              <div style="color: #666;">Requests Blocked</div>
            </div>
          </div>
          ${this.formatTopDomainsHtml(blockingData.topDomains || [])}
          ${this.formatRecentActivityHtml(blockingData.recentActivity || [])}
        </div>
      `;
    },

    /**
     * Format consent status HTML
     */
    formatConsentStatusHtml: function (consentState) {
      if (!consentState) {
        return "<p>No consent state available.</p>";
      }

      const statusColor = consentState.given ? "#46b450" : "#dc3232";
      const statusText = consentState.given ? "Consent Given" : "No Consent";

      let html = `
        <div class="consent-status">
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="font-size: 24px; font-weight: bold; color: ${statusColor};">${statusText}</div>
            ${
              consentState.timestamp
                ? `<div style="color: #666; margin-top: 5px;">Since: ${new Date(
                    consentState.timestamp
                  ).toLocaleString()}</div>`
                : ""
            }
          </div>
      `;

      if (consentState.given && consentState.data) {
        html += `
          <div class="consent-categories">
            <h4>Category Preferences:</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
        `;

        Object.entries(consentState.data).forEach(([category, status]) => {
          const statusColor = status ? "#46b450" : "#dc3232";
          const statusText = status ? "Accepted" : "Rejected";

          html += `
            <div style="padding: 10px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-weight: bold; text-transform: capitalize;">${category}</div>
              <div style="color: ${statusColor};">${statusText}</div>
            </div>
          `;
        });

        html += "</div></div>";
      }

      html += "</div>";
      return html;
    },

    /**
     * Format statistics HTML
     */
    formatStatisticsHtml: function (stats) {
      if (!stats) {
        return "<p>No statistics available.</p>";
      }

      return `
        <div class="statistics-display">
          <div class="stats-overview" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px;">
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #0073aa;">${
                stats.total || 0
              }</div>
              <div style="color: #666;">Total Blocked</div>
            </div>
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.cookies || 0
              }</div>
              <div style="color: #666;">Cookies</div>
            </div>
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.scripts || 0
              }</div>
              <div style="color: #666;">Scripts</div>
            </div>
            <div class="stat-card" style="padding: 15px; border: 1px solid #ddd; border-radius: 5px; text-align: center;">
              <div style="font-size: 24px; font-weight: bold; color: #dc3232;">${
                stats.iframes || 0
              }</div>
              <div style="color: #666;">Iframes</div>
            </div>
          </div>
          ${
            stats.categorized
              ? this.formatCategorizedStatsHtml(stats.categorized)
              : ""
          }
        </div>
      `;
    },

    /**
     * Format categorized statistics HTML
     */
    formatCategorizedStatsHtml: function (categorized) {
      let html =
        "<h4>By Category:</h4><div style='display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;'>";

      Object.entries(categorized).forEach(([category, stats]) => {
        const total =
          (stats.cookies || 0) +
          (stats.scripts || 0) +
          (stats.iframes || 0) +
          (stats.requests || 0);

        html += `
          <div style="border: 1px solid #ddd; border-radius: 5px; padding: 15px;">
            <h5 style="margin-top: 0; text-transform: capitalize;">${category}</h5>
            <div>Cookies: ${stats.cookies || 0}</div>
            <div>Scripts: ${stats.scripts || 0}</div>
            <div>Iframes: ${stats.iframes || 0}</div>
            <div>Requests: ${stats.requests || 0}</div>
            <div style="border-top: 1px solid #eee; margin-top: 10px; padding-top: 5px; font-weight: bold;">
              Total: ${total}
            </div>
          </div>
        `;
      });

      html += "</div>";
      return html;
    },

    /**
     * Format top domains HTML
     */
    formatTopDomainsHtml: function (topDomains) {
      if (!topDomains.length) return "";

      let html = "<h4>Top Blocked Domains:</h4><ul>";
      topDomains.forEach((item) => {
        html += `<li>${item.domain} (${item.count} items)</li>`;
      });
      html += "</ul>";
      return html;
    },

    /**
     * Format recent activity HTML
     */
    formatRecentActivityHtml: function (recentActivity) {
      if (!recentActivity.length) return "";

      let html =
        "<h4>Recent Activity:</h4><div style='max-height: 200px; overflow-y: auto;'>";
      recentActivity.slice(0, 10).forEach((item) => {
        const time = new Date(item.timestamp).toLocaleTimeString();
        html += `<div style="padding: 5px 0; border-bottom: 1px solid #eee;">${time} - ${
          item.domain || item.name
        } blocked</div>`;
      });
      html += "</div>";
      return html;
    },
  };
})();
