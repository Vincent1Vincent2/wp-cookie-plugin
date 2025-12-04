<?php

/**
 * Cookie Policy Admin Page
 * File: admin-pages/policy.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Get the policy instance
$cookie_policy = Cookie_Policy::getInstance();

// Get current settings
$settings = get_option('cm_settings', array());
$cookie_policy_content = $settings['cookie_policy'] ?? '';
$show_cookie_list = $settings['show_cookie_list'] ?? true;
$cookie_list_position = $settings['cookie_list_position'] ?? 'bottom';
$group_by_category = $settings['group_by_category'] ?? true;
$policy_page_template = $settings['policy_page_template'] ?? 'default';

// Get available pages for dropdown
$pages = get_pages(array(
    'post_status' => array('publish', 'draft'),
    'sort_column' => 'post_title',
    'hierarchical' => 0
));

// Check if policy page exists
$policy_page_id = $settings['cookie_policy_page'] ?? 0;
$policy_page_exists = $policy_page_id && get_post($policy_page_id);

?>

<div class="wrap">
    <h1><?php echo esc_html(get_admin_page_title()); ?></h1>

    <div class="cm-policy-container">

        <!-- Header Info -->
        <div class="cm-policy-header">
            <p class="description">
                <?php _e('Create and manage your cookie policy content. This will be displayed on your public cookie policy page and can be referenced in your cookie banner.', 'cookie-manager'); ?>
            </p>

            <?php if ($policy_page_exists): ?>
                <div class="notice-info">
                    <p>
                        <?php _e('Policy page exists:', 'cookie-manager'); ?>
                        <a href="<?php echo esc_url(admin_url('post.php?action=edit&post=' . $policy_page_id)); ?>" target="_blank">
                            <?php _e('Edit Page', 'cookie-manager'); ?>
                        </a> |
                        <a id="<?php _e($policy_page_id, 'cookie-manager') ?>" href="<?php echo esc_url(get_permalink($policy_page_id)); ?>" target="_blank">
                            <?php _e('View Page', 'cookie-manager'); ?>
                        </a>

                    </p>
                    <p id="policy_page_id" style="display: none;"><?php echo $policy_page_id ?></p>
                </div>
            <?php endif; ?>
        </div>

        <form id="cm-policy-form" method="post">
            <?php wp_nonce_field('cm_save_policy', 'cm_policy_nonce'); ?>

            <!-- Tab Navigation -->
            <div class="cm-policy-tabs">
                <button type="button" class="cm-tab-button active" data-tab="editor">
                    <?php _e('Visual Editor', 'cookie-manager'); ?>
                </button>
                <button type="button" class="cm-tab-button" data-tab="template">
                    <?php _e('Use Template', 'cookie-manager'); ?>
                </button>
                <button type="button" class="cm-tab-button" data-tab="preview">
                    <?php _e('Preview', 'cookie-manager'); ?>
                </button>
                <button type="button" class="cm-tab-button" data-tab="settings">
                    <?php _e('Settings', 'cookie-manager'); ?>
                </button>
            </div>

            <!-- Tab Content -->
            <div class="cm-tab-content-wrapper">

                <!-- Visual Editor Tab -->
                <div id="editor-tab" class="cm-tab-content active">
                    <div class="cm-settings-section">
                        <h2><?php _e('Cookie Policy Content', 'cookie-manager'); ?></h2>
                        <p class="description">
                            <?php _e('Write your cookie policy content here. You can use the shortcodes listed below to add dynamic content.', 'cookie-manager'); ?>
                        </p>

                        <?php
                        wp_editor(
                            $cookie_policy_content,
                            'cookie_policy_content',
                            array(
                                'textarea_name' => 'cookie_policy',
                                'media_buttons' => false,
                                'textarea_rows' => 20,
                                'tinymce' => array(
                                    'toolbar1' => 'bold,italic,underline,strikethrough,|,bullist,numlist,|,link,unlink,|,undo,redo',
                                    'toolbar2' => 'formatselect,|,pastetext,removeformat,|,charmap,|,outdent,indent,|,wp_help'
                                ),
                                'quicktags' => array(
                                    'buttons' => 'strong,em,ul,ol,li,link,close'
                                )
                            )
                        );
                        ?>


                        <!-- Quick Actions -->
                        <div class="cm-editor-actions" style="margin-top: 15px;">
                            <button type="button" class="button button-secondary" id="insert-cookie-list">
                                <?php _e('Insert Cookie List', 'cookie-manager'); ?>
                            </button>
                            <button type="button" class="button button-secondary" id="insert-consent-button">
                                <?php _e('Insert Consent Button', 'cookie-manager'); ?>
                            </button>
                            <button type="button" class="button button-secondary" id="insert-last-updated">
                                <?php _e('Insert Last Updated', 'cookie-manager'); ?>
                            </button>
                        </div>
                    </div>
                </div>

                <div id="template-tab" class="cm-tab-content" style="display: none;">
                    <div class="cm-settings-section">
                        <h2><?php _e('Choose a Template', 'cookie-manager'); ?></h2>
                        <p class="description">
                            <?php _e('Select a pre-written cookie policy template to get started quickly. You can customize it after selection.', 'cookie-manager'); ?>
                        </p>

                        <!-- Template Warning  -->
                        <div class="cm-template-warning" style="display: none;">
                            <div class="warning-notice">
                                <p><?php _e('Loading this template will replace your current content. Are you sure you want to continue?', 'cookie-manager'); ?></p>
                                <p>
                                    <button type="button" class="button button-primary" id="confirm-template">
                                        <?php _e('Yes, Load Template', 'cookie-manager'); ?>
                                    </button>
                                    <button type="button" class="button button-secondary" id="cancel-template">
                                        <?php _e('Cancel', 'cookie-manager'); ?>
                                    </button>
                                </p>
                            </div>
                        </div>

                        <div class="cm-template-grid">
                            <div class="cm-template-card" data-template="basic">
                                <div class="cm-template-icon">
                                    <span class="dashicons dashicons-admin-page"></span>
                                </div>
                                <h4><?php _e('Basic Template', 'cookie-manager'); ?></h4>
                                <p><?php _e('Simple cookie policy covering essential information about cookie usage.', 'cookie-manager'); ?></p>
                                <button type="button" class="button button-secondary" data-template="basic">
                                    <?php _e('Use This Template', 'cookie-manager'); ?>
                                </button>
                            </div>

                            <div class="cm-template-card" data-template="gdpr">
                                <div class="cm-template-icon">
                                    <span class="dashicons dashicons-shield"></span>
                                </div>
                                <h4><?php _e('GDPR Compliant', 'cookie-manager'); ?></h4>
                                <p><?php _e('Comprehensive template designed to meet GDPR requirements for EU visitors.', 'cookie-manager'); ?></p>
                                <button type="button" class="button button-secondary" data-template="gdpr">
                                    <?php _e('Use This Template', 'cookie-manager'); ?>
                                </button>
                            </div>

                            <div class="cm-template-card" data-template="ecommerce">
                                <div class="cm-template-icon">
                                    <span class="dashicons dashicons-cart"></span>
                                </div>
                                <h4><?php _e('E-commerce Template', 'cookie-manager'); ?></h4>
                                <p><?php _e('Specialized template for online stores with detailed marketing and analytics sections.', 'cookie-manager'); ?></p>
                                <button type="button" class="button button-secondary" data-template="ecommerce">
                                    <?php _e('Use This Template', 'cookie-manager'); ?>
                                </button>
                            </div>

                            <div class="cm-template-card" data-template="blog">
                                <div class="cm-template-icon">
                                    <span class="dashicons dashicons-edit-large"></span>
                                </div>
                                <h4><?php _e('Blog/Content Site', 'cookie-manager'); ?></h4>
                                <p><?php _e('Template optimized for content sites, blogs, and news websites.', 'cookie-manager'); ?></p>
                                <button type="button" class="button button-secondary" data-template="blog">
                                    <?php _e('Use This Template', 'cookie-manager'); ?>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- CSS for Template Cards -->
                <style>
                    .cm-template-warning {
                        margin: 20px 0;
                        animation: slideDown 0.3s ease-out;
                    }

                    .cm-template-warning .notice {
                        margin: 0;
                        padding: 15px;
                    }

                    .cm-template-warning .notice p {
                        margin: 0 0 15px 0;
                    }

                    .cm-template-warning .notice p:last-child {
                        margin-bottom: 0;
                    }

                    @keyframes slideDown {
                        from {
                            opacity: 0;
                            max-height: 0;
                            overflow: hidden;
                        }

                        to {
                            opacity: 1;
                            max-height: 200px;
                        }
                    }

                    .cm-template-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                        gap: 20px;
                        margin: 20px 0;
                    }

                    .cm-template-card {
                        border: 1px solid #ddd;
                        border-radius: 8px;
                        padding: 20px;
                        text-align: center;
                        transition: all 0.3s ease;
                        cursor: pointer;
                        position: relative;
                        background: white;
                    }

                    .cm-template-card:hover {
                        border-color: #0073aa;
                        box-shadow: 0 4px 12px rgba(0, 115, 170, 0.1);
                        transform: translateY(-2px);
                    }

                    .cm-template-card.selected {
                        border-color: #0073aa;
                        background: #f0f8ff;
                        transform: translateY(-2px);
                        box-shadow: 0 4px 12px rgba(0, 115, 170, 0.15);
                    }

                    .cm-template-card.selected:before {
                        content: "✓";
                        position: absolute;
                        top: 15px;
                        right: 15px;
                        background: #0073aa;
                        color: white;
                        border-radius: 50%;
                        width: 24px;
                        height: 24px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-weight: bold;
                        font-size: 14px;
                        z-index: 1;
                    }

                    .cm-template-icon {
                        font-size: 48px;
                        color: #0073aa;
                        margin-bottom: 15px;
                    }

                    .cm-template-card h4 {
                        margin: 0 0 10px 0;
                        color: #333;
                        font-size: 18px;
                    }

                    .cm-template-card p {
                        color: #666;
                        font-size: 14px;
                        margin-bottom: 15px;
                        line-height: 1.5;
                    }

                    .cm-template-features {
                        margin: 15px 0;
                        text-align: left;
                    }

                    .cm-template-features ul {
                        list-style: none;
                        padding: 0;
                        margin: 0;
                    }

                    .cm-template-features li {
                        padding: 5px 0 5px 20px;
                        position: relative;
                        font-size: 13px;
                        color: #666;
                    }

                    .cm-template-features li:before {
                        content: "•";
                        color: #0073aa;
                        font-weight: bold;
                        position: absolute;
                        left: 0;
                    }

                    .cm-template-card .button {
                        margin-top: 10px;
                        width: 100%;
                    }

                    .cm-template-card.selected .button {
                        background: #0073aa;
                        color: white;
                        border-color: #0073aa;
                    }

                    .cm-template-preview {
                        margin-top: 30px;
                        padding: 20px;
                        border: 1px solid #ddd;
                        border-radius: 5px;
                        background: #f9f9f9;
                    }

                    .cm-template-preview-content {
                        background: white;
                        padding: 20px;
                        border-radius: 3px;
                        max-height: 400px;
                        overflow-y: auto;
                    }

                    /* Responsive design */
                    @media (max-width: 768px) {
                        .cm-template-grid {
                            grid-template-columns: 1fr;
                        }

                        .cm-template-card {
                            margin-bottom: 15px;
                        }
                    }

                    /* Loading state */
                    .cm-template-card.loading {
                        opacity: 0.7;
                        pointer-events: none;
                    }

                    .cm-template-card.loading:after {
                        content: "";
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        width: 20px;
                        height: 20px;
                        margin: -10px 0 0 -10px;
                        border: 2px solid #f3f3f3;
                        border-top: 2px solid #0073aa;
                        border-radius: 50%;
                        animation: spin 1s linear infinite;
                    }

                    @keyframes spin {
                        0% {
                            transform: rotate(0deg);
                        }

                        100% {
                            transform: rotate(360deg);
                        }
                    }
                </style>

                <!-- Preview Tab -->
                <div id="preview-tab" class="cm-tab-content" style="display: none;">
                    <div class="cm-settings-section">
                        <h2><?php _e('Cookie Policy Preview', 'cookie-manager'); ?></h2>
                        <p class="description">
                            <?php _e('This shows how your cookie policy will appear to visitors.', 'cookie-manager'); ?>
                        </p>

                        <div class="cm-preview-actions">
                            <button type="button" class="button" id="refresh-preview">
                                <?php _e('Refresh Preview', 'cookie-manager'); ?>
                            </button>
                        </div>

                        <div class="cm-preview-content">
                            <iframe style="width: 100%;
    height: auto;
    min-height: 600px;" src="<?php echo get_permalink($policy_page_id) ?>" title="description"></iframe>
                        </div>
                    </div>
                </div>

                <!-- Settings Tab -->
                <div id="settings-tab" class="cm-tab-content" style="display: none;">

                    <!-- Cookie List Integration -->
                    <div class="cm-settings-section">
                        <h2><?php _e('Cookie List Integration', 'cookie-manager'); ?></h2>
                        <p class="description">
                            <?php _e('Configure how your cookie list appears in the policy page.', 'cookie-manager'); ?>
                        </p>

                        <table class="form-table">
                            <tr>
                                <th scope="row">
                                    <label for="show-cookie-list"><?php _e('Display Cookie List', 'cookie-manager'); ?></label>
                                </th>
                                <td>
                                    <label>
                                        <input type="checkbox" id="show-cookie-list" name="show_cookie_list" value="1"
                                            <?php checked($show_cookie_list); ?>>
                                        <?php _e('Automatically display cookie list in the policy page', 'cookie-manager'); ?>
                                    </label>
                                    <p class="description">
                                        <?php _e('When enabled, a formatted list of your cookies will be appended to the policy content.', 'cookie-manager'); ?>
                                    </p>
                                </td>
                            </tr>

                            <tr class="cookie-list-dependent">
                                <th scope="row">
                                    <label for="cookie-list-position"><?php _e('Cookie List Position', 'cookie-manager'); ?></label>
                                </th>
                                <td>
                                    <select id="cookie-list-position" name="cookie_list_position" class="regular-text">
                                        <option value="bottom" <?php selected($cookie_list_position, 'bottom'); ?>>
                                            <?php _e('Bottom of Policy', 'cookie-manager'); ?>
                                        </option>
                                        <option value="top" <?php selected($cookie_list_position, 'top'); ?>>
                                            <?php _e('Top of Policy', 'cookie-manager'); ?>
                                        </option>
                                        <option value="shortcode" <?php selected($cookie_list_position, 'shortcode'); ?>>
                                            <?php _e('Manual (Use Shortcode)', 'cookie-manager'); ?>
                                        </option>
                                    </select>
                                    <p class="description">
                                        <?php _e('Choose where the cookie list should appear. Use shortcode [cm_cookie_list] for manual placement.', 'cookie-manager'); ?>
                                    </p>
                                </td>
                            </tr>

                        </table>


                    </div>

                    <!-- Policy Page Settings -->
                    <div class="cm-settings-section">
                        <h2><?php _e('Cookie Policy Page Settings', 'cookie-manager'); ?></h2>
                        <p class="description">
                            <?php _e('Connect your cookie policy content to an existing page or create a new one.', 'cookie-manager'); ?>
                        </p>

                        <table class="form-table">
                            <tr>
                                <th scope="row">
                                    <label for="policy-page-management"><?php _e('Cookie Policy Page', 'cookie-manager'); ?></label>
                                </th>
                                <td>
                                    <?php if ($policy_page_exists): ?>
                                        <!-- Currently Connected Page -->
                                        <div class="cm-connected-page-info">
                                            <p class="cm-page-status connected">
                                                <?php printf(__('Connected to: <strong>%s</strong>', 'cookie-manager'), get_the_title($policy_page_id)); ?>
                                            </p>

                                            <div class="cm-page-actions">
                                                <a href="<?php echo esc_url(admin_url('post.php?action=edit&post=' . $policy_page_id)); ?>"
                                                    class="button button-secondary" target="_blank">
                                                    <?php _e('Edit Page', 'cookie-manager'); ?>
                                                </a>
                                                <a href="<?php echo esc_url(get_permalink($policy_page_id)); ?>"
                                                    class="button button-secondary" target="_blank">
                                                    <?php _e('View Page', 'cookie-manager'); ?>
                                                </a>
                                                <button type="button" class="button button-secondary" id="disconnect-policy-page">
                                                    <?php _e('Disconnect Page', 'cookie-manager'); ?>
                                                </button>
                                            </div>

                                            <div class="cm-page-sync-options" style="margin-top: 15px;">
                                                <label>
                                                    <input type="checkbox" id="auto-sync-content" name="auto_sync_content" value="1">
                                                    <?php _e('Automatically sync policy content to this page when saving', 'cookie-manager'); ?>
                                                </label>
                                            </div>
                                        </div>

                                        <p id="policy_page_id" style="display: none;"><?php echo $policy_page_id ?></p>

                                    <?php else: ?>
                                        <!-- No Page Connected -->
                                        <div class="cm-no-page-connected">
                                            <p class="cm-page-status disconnected">
                                                <?php _e('No policy page connected', 'cookie-manager'); ?>
                                            </p>

                                            <!-- Connection Options -->
                                            <div class="cm-connection-options">
                                                <div class="cm-option-tabs">
                                                    <button type="button" class="cm-option-tab active" id="connect-policy-page" data-option="existing">
                                                        <?php _e('Connect Existing Page', 'cookie-manager'); ?>
                                                    </button>
                                                    <button type="button" class="cm-option-tab" data-option="create">
                                                        <?php _e('Create New Page', 'cookie-manager'); ?>
                                                    </button>
                                                </div>

                                                <!-- Connect Existing Page Option -->
                                                <div class="cm-option-content active" id="existing-page-option">
                                                    <div class="cm-existing-page-selector">
                                                        <label for="existing-page-select">
                                                            <?php _e('Select an existing page:', 'cookie-manager'); ?>
                                                        </label>
                                                        <select id="existing-page-select" class="regular-text">
                                                            <option value=""><?php _e('Loading pages...', 'cookie-manager'); ?></option>
                                                        </select>
                                                        <button type="button" class="cm-option-tab active" id="refresh-page" data-option="existing">
                                                            <?php _e('Load Pages', 'cookie-manager'); ?>
                                                        </button>

                                                        <div class="cm-page-preview" id="page-preview" style="display: none;">
                                                            <div class="cm-preview-header">
                                                                <h4><?php _e('Page Preview', 'cookie-manager'); ?></h4>
                                                                <div class="cm-preview-meta">
                                                                    <span class="cm-page-status-badge"></span>
                                                                    <span class="cm-page-word-count"></span>
                                                                    <span class="cm-page-modified"></span>
                                                                </div>
                                                            </div>
                                                            <div class="cm-preview-actions">
                                                                <a class="cm-preview-edit" href="#" target="_blank">
                                                                    <?php _e('Edit', 'cookie-manager'); ?>
                                                                </a>
                                                                <a class="cm-preview-view" href="#" target="_blank">
                                                                    <?php _e('View', 'cookie-manager'); ?>
                                                                </a>
                                                            </div>
                                                        </div>

                                                        <div class="cm-connection-options-wrapper" id="connection-options" style="display: none;">
                                                            <h4><?php _e('Connection Options', 'cookie-manager'); ?></h4>
                                                            <label>
                                                                <input type="checkbox" id="update-page-content" checked>
                                                                <?php _e('Replace page content with current policy content', 'cookie-manager'); ?>
                                                            </label>
                                                            <p class="description">
                                                                <?php _e('If unchecked, the existing page content will be preserved.', 'cookie-manager'); ?>
                                                            </p>

                                                            <button type="button" class="button button-primary" id="connect-existing-page">
                                                                <?php _e('Connect This Page', 'cookie-manager'); ?>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>

                                                <!-- Create New Page Option -->
                                                <div class="cm-option-content" id="create-page-option" style="display: none;">
                                                    <div class="cm-create-page-form">
                                                        <label for="new-page-title">
                                                            <?php _e('Page Title:', 'cookie-manager'); ?>
                                                        </label>
                                                        <input type="text" id="new-page-title" class="regular-text"
                                                            value="<?php _e('Cookie Policy', 'cookie-manager'); ?>" placeholder="<?php _e('Enter page title', 'cookie-manager'); ?>">

                                                        <label>
                                                            <input type="checkbox" id="new-page-include-content" checked>
                                                            <?php _e('Include current policy content', 'cookie-manager'); ?>
                                                        </label>

                                                        <button type="button" class="button button-primary" id="create-policy-page">
                                                            <?php _e('Create Cookie Policy Page', 'cookie-manager'); ?>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    <?php endif; ?>
                                </td>
                            </tr>
                        </table>
                    </div>

                </div>

            </div>

            <!-- Shortcodes Information (Always Visible) -->
            <div class="cm-settings-section">
                <h2><?php _e('Available Shortcodes', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Use these shortcodes in your cookie policy or anywhere on your site.', 'cookie-manager'); ?>
                </p>

                <div class="cm-shortcode-grid">
                    <div class="cm-shortcode-item">
                        <code>[cm_cookie_list]</code>
                        <span><?php _e('Display the complete list of cookies', 'cookie-manager'); ?></span>
                    </div>

                    <div class="cm-shortcode-item">
                        <code>[cm_cookie_list category="analytics"]</code>
                        <span><?php _e('Display cookies from a specific category', 'cookie-manager'); ?></span>
                    </div>

                    <div class="cm-shortcode-item">
                        <code>[cm_consent_button]</code>
                        <span><?php _e('Display a button to manage cookie consent', 'cookie-manager'); ?></span>
                    </div>

                    <div class="cm-shortcode-item">
                        <code>[cm_last_updated]</code>
                        <span><?php _e('Display when the cookie policy was last updated', 'cookie-manager'); ?></span>
                    </div>
                </div>
            </div>

        </form>

        <!-- Action Buttons -->
        <div class="cm-settings-footer">
            <div class="cm-primary-actions">
                <button type="submit" form="cm-policy-form" class="button button-secondary ">
                    <?php _e('Save Cookie Policy', 'cookie-manager'); ?>
                </button>
            </div>
            <div class="cm-secondary-actions">

                <button type="button" class="button button-secondary" id="export-policy">
                    <?php _e('Export Policy', 'cookie-manager'); ?>
                </button>

                <button type="button" class="button button-secondary" id="import-policy">
                    <?php _e('Import Policy', 'cookie-manager'); ?>
                </button>

                <button type="button" class="button button-secondary" id="reset-policy">
                    <?php _e('Reset to Defaults', 'cookie-manager'); ?>
                </button>
            </div>

        </div>
    </div>

    <!-- Hidden file input for import -->
    <input type="file" id="import-file" accept=".json,.txt" style="display: none;">
</div>