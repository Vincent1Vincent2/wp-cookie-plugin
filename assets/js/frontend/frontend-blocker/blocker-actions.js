/**
 * Cookie Manager - Frontend Blocker Actions Module
 * File: assets/js/frontend-blocker/blocker-actions.js
 * Version: 2.1
 */

(function () {
  "use strict";

  /**
   * Blocker Actions Module
   */
  window.CookieManagerBlockerActions = {
    // Reference to main blocker object
    blocker: null,
    utils: null,

    /**
     * Initialize actions module
     */
    init: function (blockerInstance) {
      this.blocker = blockerInstance;
      this.utils = window.CookieManagerBlockerUtils;
      console.log("cm Blocker Actions: Initialized");
    },

    /**
     * Update consent and unblock consented items
     */
    updateConsent: function (consentData) {
      window.CM_CONSENT_STATE = {
        given: true,
        data: consentData,
        timestamp: Date.now(),
      };

      // Unblock and load previously blocked items
      this.unblockConsentedItems();
    },

    /**
     * Store original element with ordering information
     */
    storeOriginalElement: function (element) {
      if (!element || !element.isConnected || !element.parentElement) {
        console.warn(
          "⛔ Element not in DOM or parent missing, skipping position capture."
        );
        return null;
      }

      const parent = element.parentElement;
      const template = document.createElement("template");
      template.dataset.cmOriginalType = element.tagName;

      // Store all attributes as JSON
      const attributes = {};
      Array.from(element.attributes).forEach((attr) => {
        attributes[attr.name] = attr.value;
      });
      template.dataset.cmOriginalAttributes = JSON.stringify(attributes);

      // Get element-only siblings
      const nextElementSibling = this.utils.getNextElementSibling(element);
      const prevElementSibling = this.utils.getPreviousElementSibling(element);

      // Assign order index for proper restoration
      const orderIndex = this.utils.assignOrderIndex(element);

      // Store comprehensive position information
      const positionData = {
        // Element-only index
        elementIndex: this.utils.getElementIndex(element),
        orderIndex: orderIndex, // Order within parent for sorting
        parentSelector: this.utils.getComprehensiveSelector(parent),
        parentTag: parent.tagName,
        parentId: parent.id || null,
        parentClass: parent.className || null,

        // Store multiple reference points
        nextElementSelector:
          this.utils.getComprehensiveSelector(nextElementSibling),
        nextElementTag: nextElementSibling?.tagName || null,
        nextElementId: nextElementSibling?.id || null,
        nextElementClass: nextElementSibling?.className || null,

        prevElementSelector:
          this.utils.getComprehensiveSelector(prevElementSibling),
        prevElementTag: prevElementSibling?.tagName || null,
        prevElementId: prevElementSibling?.id || null,

        // Store hierarchy for better matching
        grandParentSelector: this.utils.getComprehensiveSelector(
          parent.parentElement
        ),
        grandParentTag: parent.parentElement?.tagName || null,

        // Store relative position within similar elements
        indexAmongSameTag: Array.from(
          parent.getElementsByTagName(element.tagName) || []
        ).indexOf(element),

        // Store total element count in parent for validation
        totalElementsInParent: parent.children.length,
      };

      template.dataset.cmOriginalPosition = JSON.stringify(positionData);

      // Store inline styles if they exist
      if (element.style.cssText) {
        template.dataset.cmOriginalStyles = element.style.cssText;
      }

      // Create a stable marker comment for position reference
      const marker = document.createComment(
        `cm-PLACEHOLDER-${Date.now()}-${Math.random()}`
      );
      template.dataset.cmMarker = marker.textContent;

      // Insert marker before replacing
      parent.insertBefore(marker, element);
      parent.replaceChild(template, element);

      return template;
    },

    /**
     * Find original position for element restoration
     */
    findOriginalPosition: function (positionData, elementType) {
      console.group(`🔍 cm: Finding position for ${elementType}`);

      let targetParent = null;
      let insertBefore = null;
      let insertionMethod = "unknown";

      try {
        // Strategy 1: Find marker comment (most reliable)
        if (positionData.marker) {
          const walker = document.createTreeWalker(
            document.documentElement,
            NodeFilter.SHOW_COMMENT,
            null,
            false
          );

          let comment;
          while ((comment = walker.nextNode())) {
            if (comment.textContent === positionData.marker) {
              targetParent = comment.parentElement;
              insertBefore = this.utils.getNextElementSibling(comment);
              insertionMethod = "marker";
              break;
            }
          }
        }

        // Strategy 2: Direct parent selector
        if (!targetParent && positionData.parentSelector) {
          targetParent = document.querySelector(positionData.parentSelector);
          if (targetParent) {
            insertionMethod = "parent-selector";
          }
        }

        // Strategy 3: Parent by ID
        if (!targetParent && positionData.parentId) {
          targetParent = document.getElementById(positionData.parentId);
          if (targetParent) {
            insertionMethod = "parent-id";
          }
        }

        // Strategy 4: Parent by class + tag
        if (
          !targetParent &&
          positionData.parentClass &&
          positionData.parentTag
        ) {
          const firstClass = positionData.parentClass.split(" ")[0];
          const candidates = document.querySelectorAll(
            `${positionData.parentTag.toLowerCase()}.${firstClass}`
          );
          if (candidates.length === 1) {
            targetParent = candidates[0];
            insertionMethod = "parent-class-tag";
          } else if (candidates.length > 1) {
            // Try to match by total element count as well
            for (const candidate of candidates) {
              if (
                candidate.children.length === positionData.totalElementsInParent
              ) {
                targetParent = candidate;
                insertionMethod = "parent-class-tag-count";
                break;
              }
            }
          }
        }

        // Strategy 5: Grandparent navigation
        if (!targetParent && positionData.grandParentSelector) {
          const grandParent = document.querySelector(
            positionData.grandParentSelector
          );
          if (grandParent && positionData.parentTag) {
            const potentialParents = grandParent.getElementsByTagName(
              positionData.parentTag
            );
            if (potentialParents.length === 1) {
              targetParent = potentialParents[0];
              insertionMethod = "grandparent-navigation";
            }
          }
        }

        // Find insertion point if we have a parent
        if (targetParent && !insertBefore) {
          // Try next element sibling by selector
          if (positionData.nextElementSelector) {
            insertBefore = targetParent.querySelector(
              positionData.nextElementSelector
            );
          }

          // Try next element sibling by ID
          if (!insertBefore && positionData.nextElementId) {
            insertBefore = document.getElementById(positionData.nextElementId);
            if (insertBefore && insertBefore.parentElement === targetParent) {
            } else {
              insertBefore = null;
            }
          }

          // Try by index among same tag elements
          if (!insertBefore && positionData.indexAmongSameTag !== undefined) {
            const sameTagElements =
              targetParent.getElementsByTagName(elementType);
            if (sameTagElements.length > positionData.indexAmongSameTag) {
              insertBefore = sameTagElements[positionData.indexAmongSameTag];
            }
          }

          // Try by element index
          if (!insertBefore && positionData.elementIndex !== undefined) {
            const elementChildren = Array.from(targetParent.children);
            if (elementChildren.length > positionData.elementIndex) {
              insertBefore = elementChildren[positionData.elementIndex];
            }
          }
        }
      } catch (e) {
        console.error("Error in position finding:", e);
      }

      console.groupEnd();

      return { targetParent, insertBefore, insertionMethod };
    },

    /**
     * Unblock consented items with proper ordering
     */
    unblockConsentedItems: function () {
      let restoredCount = 0;
      let positionSuccesses = 0;
      let positionFailures = 0;

      console.group("🔓 cm: Unblocking consented content");
      console.log("Current consent state:", window.CM_CONSENT_STATE.data);

      // 1. Restore cookies
      const cookiesToRestore = window.CM_BLOCKED_ITEMS.cookies.filter(
        (cookie) => this.utils.hasConsentForItem(cookie, "cookie")
      );

      console.log(
        `Restoring ${cookiesToRestore.length} cookies out of ${window.CM_BLOCKED_ITEMS.cookies.length} blocked`
      );

      cookiesToRestore.forEach((cookie) => {
        try {
          // Get original descriptor for setting cookies
          const originalDescriptor =
            Object.getOwnPropertyDescriptor(Document.prototype, "cookie") ||
            Object.getOwnPropertyDescriptor(HTMLDocument.prototype, "cookie");

          if (originalDescriptor && originalDescriptor.set) {
            originalDescriptor.set.call(document, cookie.cookieString);
            console.log(
              `✅ Restored cookie: ${cookie.name} (${cookie.category})`
            );
          }
        } catch (e) {
          console.error(`❌ Failed to restore cookie: ${cookie.name}`, e);
        }
      });

      // 2. Restore template-replaced elements
      const templates = Array.from(
        document.querySelectorAll("template[data-cm-original-type]")
      );

      // Group templates by parent and sort by order
      const templatesByParent = new Map();

      templates.forEach((template) => {
        try {
          const positionData = JSON.parse(
            template.dataset.cmOriginalPosition || "{}"
          );
          const elementType = template.dataset.cmOriginalType.toLowerCase();
          const attributes = JSON.parse(
            template.dataset.cmOriginalAttributes || "{}"
          );

          // Create mock item for consent checking
          const mockItem = {
            domain: this.utils.extractDomainFromAttributes(
              attributes,
              elementType
            ),
            src: attributes.src || attributes.href || "",
          };

          // Check if we should restore this template
          if (!this.utils.hasConsentForItem(mockItem, elementType)) {
            return; // Skip this template
          }

          const parentKey = positionData.parentSelector || "unknown";
          if (!templatesByParent.has(parentKey)) {
            templatesByParent.set(parentKey, []);
          }

          templatesByParent.get(parentKey).push({
            template,
            positionData,
            orderIndex: positionData.orderIndex || 0,
            elementType,
            attributes,
            mockItem,
          });
        } catch (e) {
          console.error("Error processing template:", e);
        }
      });

      // Process each parent's templates in order - WITH PROTECTION
      if (templatesByParent.size > 0) {
        // Set protection flag for template restoration
        const wasRestorationInProgress = window.CM_RESTORATION_IN_PROGRESS;
        window.CM_RESTORATION_IN_PROGRESS = true;

        console.log(`🛡️ cm: Setting restoration protection for templates`);

        templatesByParent.forEach((templateGroup, parentKey) => {
          templateGroup.sort(
            (a, b) => (a.orderIndex || 0) - (b.orderIndex || 0)
          );

          templateGroup.forEach(
            ({ template, positionData, elementType, attributes, mockItem }) => {
              try {
                const element = document.createElement(elementType);

                // Restore attributes
                Object.entries(attributes).forEach(([name, value]) => {
                  element.setAttribute(name, value);
                });

                // Add marker to position data
                if (template.dataset.cmMarker) {
                  positionData.marker = template.dataset.cmMarker;
                }

                // Find position and restore
                const { targetParent, insertBefore, insertionMethod } =
                  this.findOriginalPosition(positionData, elementType);

                if (targetParent) {
                  if (insertBefore) {
                    targetParent.insertBefore(element, insertBefore);
                  } else {
                    targetParent.appendChild(element);
                  }

                  // After successful insertion, protect the element
                  if (targetParent && element.isConnected) {
                    window.CM_RESTORED_ELEMENTS.add(element);
                    console.log(
                      `🛡️ cm: Protected restored template ${elementType} from MutationObserver`
                    );

                    // Clean up protection after element is stable
                    setTimeout(() => {
                      window.CM_RESTORED_ELEMENTS.delete(element);
                      console.log(
                        `🧹 cm: Removed protection for stable template ${elementType}`
                      );
                    }, 3000);
                  }

                  positionSuccesses++;
                  console.log(
                    `✅ Restored ${elementType} from ${mockItem.domain} using ${insertionMethod}`
                  );
                } else {
                  // Fallback insertion
                  const fallbackParent =
                    document.querySelector("main, article, .content") ||
                    document.body;
                  fallbackParent.appendChild(element);

                  // Protect fallback elements too
                  if (element.isConnected) {
                    window.CM_RESTORED_ELEMENTS.add(element);

                    setTimeout(() => {
                      window.CM_RESTORED_ELEMENTS.delete(element);
                    }, 3000);
                  }

                  positionFailures++;
                  console.log(
                    `⚠️ Restored ${elementType} from ${mockItem.domain} using fallback`
                  );
                }

                restoredCount++;

                // Clean up marker and template
                this.cleanupMarkerAndTemplate(positionData, template);
              } catch (e) {
                console.error(`❌ Error restoring ${elementType}:`, e);
                positionFailures++;
              }
            }
          );
        });

        // Clear restoration flag after template processing
        setTimeout(() => {
          if (!wasRestorationInProgress) {
            window.CM_RESTORATION_IN_PROGRESS = false;
            console.log(`🛡️ cm: Restoration protection cleared for templates`);
          }
        }, 1000);
      }

      // 3. Restore removed elements (scripts/iframes that were completely removed)
      this.restoreRemovedElements(window.CM_BLOCKED_ITEMS.scripts, "script");
      this.restoreRemovedElements(window.CM_BLOCKED_ITEMS.iframes, "iframe");

      console.log(
        `🎯 Restoration complete: ${restoredCount} items restored (${positionSuccesses} positioned correctly, ${positionFailures} fallback positions)`
      );
      console.groupEnd();

      setTimeout(() => {
        this.cleanupRestoredItems();
      }, 200);

      return {
        restored: restoredCount,
        successes: positionSuccesses,
        failures: positionFailures,
      };
    },

    /**
     * Restore removed elements (scripts/iframes that were completely removed)
     */
    restoreRemovedElements: function (items, elementType) {
      const itemsToRestore = items.filter(
        (item) =>
          item.removed && this.utils.hasConsentForItem(item, elementType)
      );

      console.log(
        `Restoring ${itemsToRestore.length} removed ${elementType}s out of ${
          items.filter((i) => i.removed).length
        } blocked`
      );

      // Set restoration flag to prevent MutationObserver interference
      const wasRestorationInProgress = window.CM_RESTORATION_IN_PROGRESS;
      window.CM_RESTORATION_IN_PROGRESS = true;

      console.log(`🛡️ cm: Setting restoration protection for ${elementType}s`);

      // Group by parent and sort by order
      const itemsByParent = new Map();

      itemsToRestore.forEach((item) => {
        const parentKey = item.position?.parentSelector || "unknown";
        if (!itemsByParent.has(parentKey)) {
          itemsByParent.set(parentKey, []);
        }
        itemsByParent.get(parentKey).push(item);
      });

      // Process each parent's items in order
      itemsByParent.forEach((itemGroup, parentKey) => {
        itemGroup.sort((a, b) => {
          const orderA = a.position?.orderIndex || 0;
          const orderB = b.position?.orderIndex || 0;
          return orderA - orderB;
        });

        itemGroup.forEach((item) => {
          try {
            const newElement = document.createElement(elementType);

            // Copy attributes from original element
            if (item.element && item.element.attributes) {
              Array.from(item.element.attributes).forEach((attr) => {
                newElement.setAttribute(attr.name, attr.value);
              });
            } else {
              // Fallback: set src if available
              if (item.src) {
                newElement.setAttribute("src", item.src);
              }
            }

            const positionData = item.position || {};
            console.log(
              `Restoring ${elementType} with position data:`,
              positionData
            );

            // Try to find original position
            let targetParent = null;
            let insertBefore = null;
            let insertionMethod = "fallback";

            try {
              const originalPosition = this.findOriginalPosition(
                positionData,
                elementType
              );
              targetParent = originalPosition.targetParent;
              insertBefore = originalPosition.insertBefore;
              insertionMethod = originalPosition.insertionMethod;
            } catch (e) {
              console.warn(
                `⚠️ Error finding original position for ${elementType}:`,
                e
              );
              targetParent = null;
            }

            // Check if target parent is actually visible and usable
            if (targetParent) {
              try {
                const parentStyle = window.getComputedStyle(targetParent);
                const parentRect = targetParent.getBoundingClientRect();

                const isParentUsable =
                  parentStyle.display !== "none" &&
                  parentStyle.visibility !== "hidden" &&
                  (parentRect.width > 0 || parentRect.height > 0) &&
                  targetParent.isConnected; // Make sure parent is still in DOM

                if (!isParentUsable) {
                  console.warn(
                    `⚠️ Target parent for ${elementType} is not usable, using fallback`
                  );
                  targetParent = null;
                }
              } catch (e) {
                console.warn(`⚠️ Error checking parent visibility:`, e);
                targetParent = null;
              }
            }

            // Use fallback if original position failed
            if (!targetParent) {
              // fallback: try multiple WordPress-specific containers
              const fallbackSelectors = [
                ".entry-content", // WordPress post content
                ".post-content", // WordPress post content
                ".content-area", // WordPress content area
                "main", // HTML5 main element
                "article", // HTML5 article element
                ".site-main", // WordPress main content
                ".site-content", // WordPress site content
                "#main", // Common main ID
                "#content", // Common content ID
                "body", // Final fallback
              ];

              for (const selector of fallbackSelectors) {
                try {
                  const candidate = document.querySelector(selector);
                  if (candidate) {
                    const candidateStyle = window.getComputedStyle(candidate);

                    // Check if this container is visible and usable
                    const isVisible =
                      candidateStyle.display !== "none" &&
                      candidateStyle.visibility !== "hidden" &&
                      candidate.isConnected;

                    if (isVisible) {
                      targetParent = candidate;
                      insertionMethod = `fallback-${selector}`;
                      break;
                    }
                  }
                } catch (e) {
                  // Continue to next selector if this one fails
                  continue;
                }
              }
            }

            // Insert the element
            if (targetParent) {
              // Add visibility styles for iframes
              if (elementType === "iframe") {
                newElement.style.cssText += `
                margin: 15px 0 !important;
                display: block !important;
                max-width: 100% !important;
                height: auto !important;
                min-height: 315px !important;
                border: 1px solid #ddd !important;
              `;
              }

              try {
                if (
                  insertBefore &&
                  insertBefore.parentElement === targetParent
                ) {
                  targetParent.insertBefore(newElement, insertBefore);
                } else {
                  targetParent.appendChild(newElement);
                }

                // After successful insertion, mark element as restored
                if (targetParent && newElement.isConnected) {
                  window.CM_RESTORED_ELEMENTS.add(newElement);
                  console.log(
                    `🛡️ cm: Protected restored ${elementType} from MutationObserver`
                  );

                  // Clean up protection after element is stable
                  setTimeout(() => {
                    window.CM_RESTORED_ELEMENTS.delete(newElement);
                    console.log(
                      `🧹 cm: Removed protection for stable ${elementType}`
                    );
                  }, 3000);
                }

                console.log(
                  `✅ Restored removed ${elementType} from ${item.domain} using ${insertionMethod}`
                );

                // Visibility check with improved error handling
                setTimeout(() => {
                  // Check if element is still in DOM before checking visibility
                  if (!newElement.isConnected) {
                    console.warn(
                      `⚠️ ${elementType} was removed from DOM before visibility check`
                    );
                    return; // Don't continue if element was removed
                  }

                  try {
                    const rect = newElement.getBoundingClientRect();
                    const style = window.getComputedStyle(newElement);

                    const isVisible =
                      style.display !== "none" &&
                      style.visibility !== "hidden" &&
                      style.opacity !== "0" &&
                      rect.width > 0 &&
                      rect.height > 0;

                    if (!isVisible) {
                      console.warn(
                        `⚠️ ${elementType} inserted but may not be visible - applying visibility fixes`
                      );

                      // Force visibility ONLY - DO NOT REMOVE
                      if (elementType === "iframe") {
                        newElement.style.cssText += `
                        display: block !important;
                        visibility: visible !important;
                        opacity: 1 !important;
                        position: relative !important;
                        width: 560px !important;
                        height: 315px !important;
                        margin: 15px auto !important;
                        border: 1px solid #ddd !important;
                      `;

                        console.log(
                          `🔧 Applied visibility fixes to ${elementType}`
                        );
                      }
                    } else {
                      console.log(
                        `✅ ${elementType} confirmed visible after insertion`
                      );
                    }
                  } catch (e) {
                    console.error(
                      `❌ Error checking ${elementType} visibility:`,
                      e
                    );
                    // Don't remove the element even if there's an error
                  }
                }, 100);
              } catch (e) {
                console.error(`❌ Error inserting ${elementType}:`, e);
              }
            } else {
              console.error(
                `❌ Could not find any suitable parent for ${elementType} from ${item.domain}`
              );
            }
          } catch (e) {
            console.error(`❌ Error restoring removed ${elementType}:`, e);
          }
        });
      });

      // Clear restoration flag after all elements are processed
      setTimeout(() => {
        if (!wasRestorationInProgress) {
          window.CM_RESTORATION_IN_PROGRESS = false;
          console.log(
            `🛡️ cm: Restoration protection cleared for ${elementType}s`
          );
        }
      }, 1000); // Keep flag for 1 second to ensure all DOM mutations are processed
    },

    /**
     * Clean up restored items from blocked arrays
     */
    cleanupRestoredItems: function () {
      console.log("🧹 cm: Cleaning up restored items from blocked arrays");

      if (!window.CM_BLOCKED_ITEMS || !window.CM_CONSENT_STATE) {
        return;
      }

      let totalCleaned = 0;
      const categories = ["cookies", "scripts", "iframes", "requests"];

      categories.forEach((category) => {
        const items = window.CM_BLOCKED_ITEMS[category] || [];
        if (items.length === 0) return;

        const originalCount = items.length;

        // Filter out items that now have consent
        const stillBlocked = items.filter((item) => {
          // Use hasConsentForItem function
          const itemType =
            category === "cookies" ? "cookie" : category.slice(0, -1); // 'iframes' -> 'iframe'
          return !this.utils.hasConsentForItem(item, itemType);
        });

        const cleanedCount = originalCount - stillBlocked.length;

        if (cleanedCount > 0) {
          window.CM_BLOCKED_ITEMS[category] = stillBlocked;
          console.log(
            `🧹 cm: Cleaned ${cleanedCount} ${category} from blocked list`
          );
          totalCleaned += cleanedCount;
        }
      });

      if (totalCleaned > 0) {
        console.log(
          `🎯 cm: Total cleanup: ${totalCleaned} items removed from blocked arrays`
        );
      }

      return totalCleaned;
    },

    /**
     * Clean up marker and template after restoration
     */
    cleanupMarkerAndTemplate: function (positionData, template) {
      // Clean up marker if it exists
      if (positionData.marker) {
        const walker = document.createTreeWalker(
          document.documentElement,
          NodeFilter.SHOW_COMMENT,
          null,
          false
        );

        let comment;
        while ((comment = walker.nextNode())) {
          if (comment.textContent === positionData.marker) {
            comment.remove();
            break;
          }
        }
      }

      // Remove the template
      template.remove();
    },
  };

  // Global access for the consent update function
  window.cm_UPDATE_CONSENT = function (consentData) {
    if (window.CookieManagerBlockerActions) {
      window.CookieManagerBlockerActions.updateConsent(consentData);
    }
  };
})();
