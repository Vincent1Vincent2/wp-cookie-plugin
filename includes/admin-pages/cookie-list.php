<?php

/**
 * Cookie List Admin Page
 * File: includes/admin-pages/cookie-list.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Get current cookies from database (placeholder for now)
global $wpdb;
$table_name = $wpdb->prefix . 'cm_cookies';
$cookies = $wpdb->get_results("SELECT * FROM $table_name ORDER BY created_at DESC");
?>

<div class="wrap">
    <h1 class="wp-heading-inline">
        <?php echo esc_html(get_admin_page_title()); ?>
    </h1>

    <a href="#" class="page-title-action" id="add-new-cookie">
        <?php _e('Add New Cookie', 'cookie-manager'); ?>
    </a>

    <a href="#" class="page-title-action" id="scan-cookies">
        <?php _e('Scan Cookies', 'cookie-manager'); ?>
    </a>

    <hr class="wp-header-end">

    <!-- Add/Edit Cookie Modal -->
    <div id="cookie-modal" class="cm-modal" style="display: none;">
        <div class="cm-modal-content">
            <div class="cm-modal-header">
                <h2 id="modal-title"><?php _e('Add New Cookie', 'cookie-manager'); ?></h2>
                <span class="cm-modal-close">&times;</span>
            </div>

            <form id="cookie-form" class="cm-modal-body">
                <input type="hidden" id="cookie-id" name="cookie_id" value="">

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="cookie-name"><?php _e('Cookie Name', 'cookie-manager'); ?> *</label>
                        </th>
                        <td>
                            <input type="text" id="cookie-name" name="cookie_name" class="regular-text" required>
                            <p class="description"><?php _e('The exact name of the cookie as it appears in the browser.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="cookie-description"><?php _e('Description', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <textarea id="cookie-description" name="cookie_description" rows="4" cols="50" class="large-text"></textarea>
                            <p class="description"><?php _e('Describe what this cookie is used for and why it\'s necessary.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="cookie-category"><?php _e('Category', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="cookie-category" name="cookie_category" class="regular-text">
                                <option value="necessary"><?php _e('Necessary', 'cookie-manager'); ?></option>
                                <option value="functional"><?php _e('Functional', 'cookie-manager'); ?></option>
                                <option value="analytics"><?php _e('Analytics', 'cookie-manager'); ?></option>
                                <option value="marketing"><?php _e('Marketing', 'cookie-manager'); ?></option>
                                <option value="other"><?php _e('Other', 'cookie-manager'); ?></option>
                            </select>
                            <p class="description"><?php _e('Select the category that best describes this cookie\'s purpose.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="cookie-display"><?php _e('Display Options', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label>
                                <input type="checkbox" id="cookie-display" name="cookie_display" value="1" checked>
                                <?php _e('Display this cookie in the public cookie list', 'cookie-manager'); ?>
                            </label>
                            <p class="description"><?php _e('Uncheck to hide this cookie from the public-facing cookie policy page.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>
                </table>

                <div class="cm-modal-footer">
                    <button type="submit" class="button button-primary">
                        <?php _e('Save Cookie', 'cookie-manager'); ?>
                    </button>
                    <button type="button" class="button" onclick="cmCloseModal()">
                        <?php _e('Cancel', 'cookie-manager'); ?>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Cookie List Table -->
    <div class="cm-table-container">
        <?php if (empty($cookies)): ?>
            <div class="cm-empty-state">
                <div class="cm-empty-icon">🍪</div>
                <h3><?php _e('No cookies found', 'cookie-manager'); ?></h3>
                <p><?php _e('Start by scanning your site for cookies or add them manually.', 'cookie-manager'); ?></p>
                <button class="button button-primary" id="scan-cookies-empty">
                    <?php _e('Scan for Cookies', 'cookie-manager'); ?>
                </button>
            </div>
        <?php else: ?>
            <table class="wp-list-table widefat fixed striped">
                <thead>
                    <tr>
                        <th scope="col" class="manage-column column-name">
                            <?php _e('Cookie Name', 'cookie-manager'); ?>
                        </th>
                        <th scope="col" class="manage-column column-description">
                            <?php _e('Description', 'cookie-manager'); ?>
                        </th>
                        <th scope="col" class="manage-column column-category">
                            <?php _e('Category', 'cookie-manager'); ?>
                        </th>
                        <th scope="col" class="manage-column column-display">
                            <?php _e('Display', 'cookie-manager'); ?>
                        </th>
                        <th scope="col" class="manage-column column-source">
                            <?php _e('Source', 'cookie-manager'); ?>
                        </th>
                        <th scope="col" class="manage-column column-actions">
                            <?php _e('Actions', 'cookie-manager'); ?>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($cookies as $cookie): ?>
                        <tr data-cookie-id="<?php echo esc_attr($cookie->id); ?>">
                            <td class="column-name">
                                <strong><?php echo esc_html($cookie->name); ?></strong>
                            </td>
                            <td class="column-description">
                                <?php echo esc_html(wp_trim_words($cookie->description, 15)); ?>
                            </td>
                            <td class="column-category">
                                <span class="cm-category-badge cm-category-<?php echo esc_attr($cookie->category); ?>">
                                    <?php echo esc_html(ucfirst($cookie->category)); ?>
                                </span>
                            </td>
                            <td class="column-display">
                                <?php if ($cookie->display): ?>
                                    <span class="cm-status-badge cm-status-enabled">
                                        <?php _e('Visible', 'cookie-manager'); ?>
                                    </span>
                                <?php else: ?>
                                    <span class="cm-status-badge cm-status-disabled">
                                        <?php _e('Hidden', 'cookie-manager'); ?>
                                    </span>
                                <?php endif; ?>
                            </td>
                            <td class="column-source">
                                <?php if ($cookie->is_scanned): ?>
                                    <span class="cm-source-badge cm-source-scanned">
                                        <?php _e('Scanned', 'cookie-manager'); ?>
                                    </span>
                                <?php else: ?>
                                    <span class="cm-source-badge cm-source-manual">
                                        <?php _e('Manual', 'cookie-manager'); ?>
                                    </span>
                                <?php endif; ?>
                            </td>
                            <td class="column-actions">
                                <button class="button button-small edit-cookie" data-cookie-id="<?php echo esc_attr($cookie->id); ?>">
                                    <?php _e('Edit', 'cookie-manager'); ?>
                                </button>
                                <button class="button button-small button-link-delete delete-cookie" data-cookie-id="<?php echo esc_attr($cookie->id); ?>">
                                    <?php _e('Delete', 'cookie-manager'); ?>
                                </button>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        <?php endif; ?>
    </div>

    <!-- Scan Results Modal -->
    <div id="scan-results-modal" class="cm-modal" style="display: none;">
        <div class="cm-modal-content">
            <div class="cm-modal-header">
                <h2><?php _e('Cookie Scan Results', 'cookie-manager'); ?></h2>
                <span class="cm-modal-close">&times;</span>
            </div>

            <div class="cm-modal-body">
                <div id="scan-progress" style="display: none;">
                    <div class="cm-progress-bar">
                        <div class="cm-progress-fill"></div>
                    </div>
                    <p><?php _e('Scanning your website for cookies...', 'cookie-manager'); ?></p>
                </div>

                <div id="scan-results" style="display: none;">
                    <p><strong id="scan-count">0</strong> <?php _e('cookies found and added to your list.', 'cookie-manager'); ?></p>
                    <div id="scan-list"></div>
                </div>
            </div>

            <div class="cm-modal-footer">
                <button type="button" class="button button-primary" onclick="location.reload()">
                    <?php _e('Refresh Page', 'cookie-manager'); ?>
                </button>
                <button type="button" class="button" onclick="cmCloseModal()">
                    <?php _e('Close', 'cookie-manager'); ?>
                </button>
            </div>
        </div>
    </div>
</div>