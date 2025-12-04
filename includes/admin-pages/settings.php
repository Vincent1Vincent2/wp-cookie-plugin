<?php

/**
 * Enhanced Settings Admin Page with Full Functionality
 * File: includes/admin-pages/settings.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Handle form submission
if (isset($_POST['cm_settings_nonce']) && wp_verify_nonce($_POST['cm_settings_nonce'], 'cm_save_settings')) {
    $settings = array();

    // Consent Management Settings
    $settings['consent_type'] = sanitize_text_field($_POST['consent_type'] ?? 'accept_all');
    $settings['enabled_categories'] = array_map('sanitize_text_field', $_POST['enabled_categories'] ?? array('functional', 'analytics', 'marketing'));

    // Banner Settings
    $settings['banner_position'] = sanitize_text_field($_POST['banner_position'] ?? 'bottom');
    $settings['banner_style'] = sanitize_text_field($_POST['banner_style'] ?? 'bar');
    $settings['primary_color'] = sanitize_hex_color($_POST['primary_color'] ?? '#000000');
    $settings['secondary_color'] = sanitize_hex_color($_POST['secondary_color'] ?? '#ffffff');
    $settings['text_color'] = sanitize_hex_color($_POST['text_color'] ?? '#000000');
    $settings['banner_text'] = wp_kses_post($_POST['banner_text'] ?? '');

    // Button Text Settings
    $settings['accept_all_text'] = sanitize_text_field($_POST['accept_all_text'] ?? __('Accept All Cookies', 'cookie-manager'));
    $settings['necessary_only_text'] = sanitize_text_field($_POST['necessary_only_text'] ?? __('Accept Necessary Only', 'cookie-manager'));
    $settings['customize_text'] = sanitize_text_field($_POST['customize_text'] ?? __('Customize Settings', 'cookie-manager'));
    $settings['close_text'] = sanitize_text_field($_POST['close_text'] ?? __('Close', 'cookie-manager'));
    $settings['save_preferences_text'] = sanitize_text_field($_POST['save_preferences_text'] ?? __('Save Preferences', 'cookie-manager'));

    // Privacy Policy Integration
    $settings['privacy_policy_page'] = intval($_POST['privacy_policy_page'] ?? 0);
    $settings['cookie_policy_page'] = intval($_POST['cookie_policy_page'] ?? 0);
    $settings['privacy_policy_text'] = sanitize_text_field($_POST['privacy_policy_text'] ?? __('Privacy Policy', 'cookie-manager'));
    $settings['cookie_policy_text'] = sanitize_text_field($_POST['cookie_policy_text'] ?? __('Cookie Policy', 'cookie-manager'));

    // Auto-Scanning Settings
    $settings['auto_scan_enabled'] = isset($_POST['auto_scan_enabled']);
    $settings['scan_frequency'] = sanitize_text_field($_POST['scan_frequency'] ?? 'weekly');
    $settings['scan_pages'] = array_map('sanitize_text_field', $_POST['scan_pages'] ?? array('homepage', 'posts', 'pages'));

    // Advanced Settings
    $settings['consent_duration'] = intval($_POST['consent_duration'] ?? 365);
    $settings['script_blocking'] = isset($_POST['script_blocking']);
    $settings['geolocation_eu'] = isset($_POST['geolocation_eu']);
    $settings['respect_dnt'] = isset($_POST['respect_dnt']);

    // GDPR Compliance Settings
    $settings['data_retention_days'] = intval($_POST['data_retention_days'] ?? 1095); // 3 years default
    $settings['auto_anonymize_days'] = intval($_POST['auto_anonymize_days'] ?? 365); // 1 year default
    $settings['collect_enhanced_data'] = isset($_POST['collect_enhanced_data']);
    $settings['enable_data_export'] = isset($_POST['enable_data_export']);
    $settings['enable_data_deletion'] = isset($_POST['enable_data_deletion']);

    // Security Settings
    $settings['log_consent_changes'] = isset($_POST['log_consent_changes']);
    $settings['enable_consent_verification'] = isset($_POST['enable_consent_verification']);
    $settings['require_explicit_consent'] = isset($_POST['require_explicit_consent']);

    // Performance Settings
    $settings['cache_consent_data'] = isset($_POST['cache_consent_data']);
    $settings['lazy_load_banner'] = isset($_POST['lazy_load_banner']);
    $settings['minimize_js_css'] = isset($_POST['minimize_js_css']);

    // Integration Settings
    $settings['google_analytics_id'] = sanitize_text_field($_POST['google_analytics_id'] ?? '');
    $settings['google_tag_manager_id'] = sanitize_text_field($_POST['google_tag_manager_id'] ?? '');
    $settings['facebook_pixel_id'] = sanitize_text_field($_POST['facebook_pixel_id'] ?? '');
    $settings['custom_scripts'] = wp_kses_post($_POST['custom_scripts'] ?? '');

    // Save settings
    update_option('cm_settings', $settings);

    // Show success message
    add_settings_error('cm_settings', 'settings_updated', __('Settings saved successfully!', 'cookie-manager'), 'updated');
}

// Get current settings
$settings = get_option('cm_settings', array());
$pages = get_pages();

// Handle reset to defaults
if (isset($_POST['reset_settings']) && wp_verify_nonce($_POST['cm_settings_nonce'], 'cm_save_settings')) {
    delete_option('cm_settings');
    $settings = array();
    add_settings_error('cm_settings', 'settings_reset', __('Settings reset to defaults!', 'cookie-manager'), 'updated');
}

// Handle export settings
if (isset($_POST['export_settings']) && wp_verify_nonce($_POST['cm_settings_nonce'], 'cm_save_settings')) {
    $export_data = array(
        'version' => '2.1',
        'export_date' => current_time('mysql'),
        'settings' => $settings
    );

    header('Content-Type: application/json');
    header('Content-Disposition: attachment; filename="cookie-manager-settings-' . date('Y-m-d') . '.json"');
    echo wp_json_encode($export_data, JSON_PRETTY_PRINT);
    exit;
}

// Handle import settings
if (isset($_FILES['import_file']) && wp_verify_nonce($_POST['cm_settings_nonce'], 'cm_save_settings')) {
    $file = $_FILES['import_file'];

    if ($file['error'] === UPLOAD_ERR_OK && $file['type'] === 'application/json') {
        $content = file_get_contents($file['tmp_name']);
        $import_data = json_decode($content, true);

        if ($import_data && isset($import_data['settings'])) {
            update_option('cm_settings', $import_data['settings']);
            $settings = $import_data['settings'];
            add_settings_error('cm_settings', 'settings_imported', __('Settings imported successfully!', 'cookie-manager'), 'updated');
        } else {
            add_settings_error('cm_settings', 'import_error', __('Invalid settings file format.', 'cookie-manager'), 'error');
        }
    } else {
        add_settings_error('cm_settings', 'import_error', __('Please upload a valid JSON file.', 'cookie-manager'), 'error');
    }
}

// Display admin notices
settings_errors('cm_settings');
?>

<div class="wrap">
    <h1><?php echo esc_html(get_admin_page_title()); ?></h1>

    <!-- Add success/error notices container -->
    <div id="cm-notices-container"></div>

    <form id="cm-settings-form" method="post" enctype="multipart/form-data" novalidate>
        <?php wp_nonce_field('cm_save_settings', 'cm_settings_nonce'); ?>

        <div class="cm-settings-container">
            <!-- Consent Type Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('Consent Management', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Configure how users will interact with cookie consent on your website.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="consent-type"><?php _e('Consent Type', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="consent-type" name="consent_type" class="regular-text" required>
                                <option value="accept_all" <?php selected($settings['consent_type'] ?? 'accept_all', 'accept_all'); ?>>
                                    <?php _e('Accept All (Simple)', 'cookie-manager'); ?>
                                </option>
                                <option value="necessary_only" <?php selected($settings['consent_type'] ?? '', 'necessary_only'); ?>>
                                    <?php _e('Necessary Only (Minimal)', 'cookie-manager'); ?>
                                </option>
                                <option value="custom" <?php selected($settings['consent_type'] ?? '', 'custom'); ?>>
                                    <?php _e('Custom Categories (Advanced)', 'cookie-manager'); ?>
                                </option>
                            </select>
                            <p class="description">
                                <?php _e('Choose how detailed you want the cookie consent options to be.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>
                </table>

                <!-- Custom Consent Options (shown when custom is selected) -->
                <div id="custom-consent-options" class="cm-consent-options" style="display: <?php echo ($settings['consent_type'] ?? '') === 'custom' ? 'block' : 'none'; ?>;">
                    <h3><?php _e('Custom Consent Categories', 'cookie-manager'); ?></h3>
                    <table class="form-table">
                        <tr>
                            <th scope="row">
                                <label><?php _e('Available Categories', 'cookie-manager'); ?></label>
                            </th>
                            <td>
                                <fieldset>
                                    <legend class="screen-reader-text"><?php _e('Cookie Categories', 'cookie-manager'); ?></legend>

                                    <label class="cm-checkbox-label">
                                        <input type="checkbox" name="enabled_categories[]" value="necessary" checked disabled>
                                        <span class="checkmark"></span>
                                        <?php _e('Necessary (Always enabled)', 'cookie-manager'); ?>
                                    </label>

                                    <label class="cm-checkbox-label">
                                        <input type="checkbox" name="enabled_categories[]" value="functional"
                                            <?php checked(in_array('functional', $settings['enabled_categories'] ?? array('functional', 'analytics', 'marketing'))); ?>>
                                        <span class="checkmark"></span>
                                        <?php _e('Functional', 'cookie-manager'); ?>
                                    </label>

                                    <label class="cm-checkbox-label">
                                        <input type="checkbox" name="enabled_categories[]" value="analytics"
                                            <?php checked(in_array('analytics', $settings['enabled_categories'] ?? array('functional', 'analytics', 'marketing'))); ?>>
                                        <span class="checkmark"></span>
                                        <?php _e('Analytics', 'cookie-manager'); ?>
                                    </label>

                                    <label class="cm-checkbox-label">
                                        <input type="checkbox" name="enabled_categories[]" value="marketing"
                                            <?php checked(in_array('marketing', $settings['enabled_categories'] ?? array('functional', 'analytics', 'marketing'))); ?>>
                                        <span class="checkmark"></span>
                                        <?php _e('Marketing', 'cookie-manager'); ?>
                                    </label>

                                    <label class="cm-checkbox-label">
                                        <input type="checkbox" name="enabled_categories[]" value="other"
                                            <?php checked(in_array('other', $settings['enabled_categories'] ?? array())); ?>>
                                        <span class="checkmark"></span>
                                        <?php _e('Other', 'cookie-manager'); ?>
                                    </label>
                                </fieldset>
                                <p class="description">
                                    <?php _e('Select which cookie categories users can control individually.', 'cookie-manager'); ?>
                                </p>
                            </td>
                        </tr>
                    </table>
                </div>
            </div>

            <!-- Banner Settings -->
            <div class="cm-settings-section">

                <h2><?php _e('Cookie Banner Settings', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Customize the appearance and behavior of your cookie consent banner.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="banner-position"><?php _e('Banner Position', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="banner-position" name="banner_position" class="regular-text">
                                <option value="top" <?php selected($settings['banner_position'] ?? 'bottom', 'top'); ?>>
                                    <?php _e('Top of Page', 'cookie-manager'); ?>
                                </option>
                                <option value="bottom" <?php selected($settings['banner_position'] ?? 'bottom', 'bottom'); ?>>
                                    <?php _e('Bottom of Page', 'cookie-manager'); ?>
                                </option>
                                <option value="center" <?php selected($settings['banner_position'] ?? '', 'center'); ?>>
                                    <?php _e('Center Modal', 'cookie-manager'); ?>
                                </option>
                            </select>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="banner-style"><?php _e('Banner Style', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="banner-style" name="banner_style" class="regular-text">
                                <option value="bar" <?php selected($settings['banner_style'] ?? 'bar', 'bar'); ?>>
                                    <?php _e('Bar', 'cookie-manager'); ?>
                                </option>
                                <option value="box" <?php selected($settings['banner_style'] ?? '', 'box'); ?>>
                                    <?php _e('Box', 'cookie-manager'); ?>
                                </option>
                                <option value="modal" <?php selected($settings['banner_style'] ?? '', 'modal'); ?>>
                                    <?php _e('Modal', 'cookie-manager'); ?>
                                </option>
                            </select>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="primary-color"><?php _e('Primary Color', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <div class="cm-color-picker-wrapper">
                                <input type="color" id="primary-color" name="primary_color"
                                    value="<?php echo esc_attr($settings['primary_color'] ?? '#000000'); ?>"
                                    class="cm-color-field">
                                <input type="text" class="cm-color-text"
                                    value="<?php echo esc_attr($settings['primary_color'] ?? '#000000'); ?>"
                                    readonly>
                            </div>
                            <p class="description">
                                <?php _e('Choose the primary color for buttons and accents.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="banner-text"><?php _e('Banner Message', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <?php
                            $default_content = $settings['banner_text'] ?? __('We use cookies to enhance your browsing experience and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.', 'cookie-manager');

                            $editor_settings = array(
                                'textarea_name' => 'banner_text',
                                'textarea_rows' => 6,
                                'media_buttons' => false,
                                'teeny' => false,
                                'quicktags' => array(
                                    'buttons' => 'strong,em,link,ul,ol,li,close'
                                ),
                                'tinymce' => array(
                                    'toolbar1' => 'bold,italic,underline,strikethrough,separator,bullist,numlist,separator,link,unlink,separator,undo,redo',
                                    'toolbar2' => 'forecolor,backcolor,separator,alignleft,aligncenter,alignright,separator,removeformat',
                                    'resize' => true,
                                    'height' => 200,
                                    'plugins' => 'lists,link,textcolor,colorpicker,wordpress,wpautoresize',
                                    'forced_root_block' => '',
                                    'force_br_newlines' => true,
                                    'force_p_newlines' => false,
                                    'convert_newlines_to_brs' => true,
                                    'remove_linebreaks' => false,
                                    'paste_as_text' => true,
                                    'paste_auto_cleanup_on_paste' => true,
                                    'paste_remove_spans' => true,
                                    'paste_remove_styles' => true,
                                    'paste_strip_class_attributes' => 'all',
                                    'verify_html' => true,
                                    'cleanup' => true,
                                    'cleanup_on_startup' => true,
                                    'trim_span_elements' => true,
                                    'remove_redundant_brs' => true,
                                    'apply_source_formatting' => true
                                )
                            );

                            wp_editor($default_content, 'banner-text', $editor_settings);
                            ?>

                            <div class="cm-char-count">
                                <span class="current">0</span>/<span class="max">500</span> <?php _e('characters', 'cookie-manager'); ?>
                                <span class="cm-char-warning" style="display: none; color: #d63638; margin-left: 10px;">
                                    <?php _e('Character limit exceeded!', 'cookie-manager'); ?>
                                </span>
                            </div>
                            <p class="description">
                                <?php _e('The message displayed in the cookie consent banner. Basic formatting supported.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>
                </table>

                <!-- Banner Preview -->
                <div class="cm-settings-section">
                    <h2><?php _e('Banner Preview', 'cookie-manager'); ?></h2>
                    <div class="cm-banner-preview-container">
                        <div class="cm-preview-controls">
                            <button type="button" class="button" id="refresh-preview">
                                <?php _e('Refresh Preview', 'cookie-manager'); ?>
                            </button>
                            <label>
                                <input type="checkbox" id="preview-mobile" />
                                <?php _e('Mobile View', 'cookie-manager'); ?>
                            </label>
                        </div>

                        <div class="cm-banner-preview" id="banner-preview-container">
                            <h4><?php _e('Live Preview', 'cookie-manager'); ?></h4>
                            <div class="cm-preview-banner position-bottom style-bar" id="banner-preview">
                                <div class="cm-preview-text" id="preview-text">
                                    <?php echo wp_kses_post($settings['banner_text'] ?? __('We use cookies to enhance your browsing experience and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.', 'cookie-manager')); ?>
                                </div>
                                <div class="cm-preview-buttons" id="preview-buttons">
                                    <button type="button" class="cm-preview-button primary" id="preview-accept-all">
                                        <?php echo esc_html($settings['accept_all_text'] ?? __('Accept All Cookies', 'cookie-manager')); ?>
                                    </button>
                                    <button type="button" class="cm-preview-button secondary" id="preview-necessary-only">
                                        <?php echo esc_html($settings['necessary_only_text'] ?? __('Accept Necessary Only', 'cookie-manager')); ?>
                                    </button>
                                    <button type="button" class="cm-preview-button secondary" id="preview-customize">
                                        <?php echo esc_html($settings['customize_text'] ?? __('Customize Settings', 'cookie-manager')); ?>
                                    </button>
                                </div>
                            </div>
                            <!-- Preview Message Container -->
                            <div class="cm-preview-messages" id="preview-messages"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Button Text Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('Button Text Settings', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Customize the text that appears on cookie consent buttons.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="accept-all-text"><?php _e('Accept All Button', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="accept-all-text" name="accept_all_text"
                                class="regular-text cm-button-text"
                                value="<?php echo esc_attr($settings['accept_all_text'] ?? __('Accept All Cookies', 'cookie-manager')); ?>"
                                maxlength="50" required>
                            <p class="description"><?php _e('Text for the primary accept button.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="necessary-only-text"><?php _e('Necessary Only Button', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="necessary-only-text" name="necessary_only_text"
                                class="regular-text cm-button-text"
                                value="<?php echo esc_attr($settings['necessary_only_text'] ?? __('Accept Necessary Only', 'cookie-manager')); ?>"
                                maxlength="50">
                            <p class="description"><?php _e('Text for the necessary cookies only button.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="customize-text"><?php _e('Customize Button', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="customize-text" name="customize_text"
                                class="regular-text cm-button-text"
                                value="<?php echo esc_attr($settings['customize_text'] ?? __('Customize Settings', 'cookie-manager')); ?>"
                                maxlength="50">
                            <p class="description"><?php _e('Text for the customize settings button.', 'cookie-manager'); ?></p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="close-text"><?php _e('Close Button', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="close-text" name="close_text"
                                class="regular-text cm-button-text"
                                value="<?php echo esc_attr($settings['close_text'] ?? __('Close', 'cookie-manager')); ?>"
                                maxlength="30">
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="save-preferences-text"><?php _e('Save Preferences Button', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="save-preferences-text" name="save_preferences_text"
                                class="regular-text cm-button-text"
                                value="<?php echo esc_attr($settings['save_preferences_text'] ?? __('Save Preferences', 'cookie-manager')); ?>"
                                maxlength="50">
                        </td>
                    </tr>
                </table>
            </div>

            <!-- Privacy Policy Integration -->
            <div class="cm-settings-section">
                <h2><?php _e('Privacy Policy Integration', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Link your cookie banner to your privacy policy and cookie policy pages.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr style="display: none;">
                        <th scope="row" style="display: none;">
                            <label for="privacy-policy-page"><?php _e('Privacy Policy Page', 'cookie-manager'); ?></label>
                        </th>
                        <td style="display: none;">
                            <select id="privacy-policy-page" name="privacy_policy_page" class="regular-text">
                                <option value=""><?php _e('Select a page...', 'cookie-manager'); ?></option>
                                <?php foreach ($pages as $page): ?>
                                    <option value="<?php echo esc_attr($page->ID); ?>"
                                        <?php selected($settings['privacy_policy_page'] ?? '', $page->ID); ?>>
                                        <?php echo esc_html($page->post_title); ?>
                                    </option>
                                <?php endforeach; ?>
                            </select>
                            <p class="description">
                                <?php _e('Select your privacy policy page to link from the cookie banner.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="cookie-policy-page"><?php _e('Cookie Policy Page', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="cookie-policy-page" name="cookie_policy_page" class="regular-text">
                                <option value=""><?php _e('Select a page...', 'cookie-manager'); ?></option>
                                <?php foreach ($pages as $page): ?>
                                    <option value="<?php echo esc_attr($page->ID); ?>"
                                        <?php selected($settings['cookie_policy_page'] ?? '', $page->ID); ?>>
                                        <?php echo esc_html($page->post_title); ?>
                                    </option>
                                <?php endforeach; ?>
                            </select>
                            <p class="description">
                                <?php _e('Select your cookie policy page to link from the cookie banner.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row" style="display: none;">
                            <label style="display: none;" for="privacy-policy-text"><?php _e('Privacy Policy Link Text', 'cookie-manager'); ?></label>
                        </th>
                        <td style="display: none;">
                            <input type="text" id="privacy-policy-text" name="privacy_policy_text"
                                class="regular-text"
                                value="<?php echo esc_attr($settings['privacy_policy_text'] ?? __('Privacy Policy', 'cookie-manager')); ?>">
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="cookie-policy-text"><?php _e('Cookie Policy Link Text', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="cookie-policy-text" name="cookie_policy_text"
                                class="regular-text"
                                value="<?php echo esc_attr($settings['cookie_policy_text'] ?? __('Cookie Policy', 'cookie-manager')); ?>">
                        </td>
                    </tr>
                </table>
            </div>

            <!-- GDPR Compliance Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('GDPR Compliance Settings', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Configure data protection and compliance settings to meet GDPR requirements.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="data-retention-days"><?php _e('Data Retention Period', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="data-retention-days" name="data_retention_days" class="regular-text">
                                <option value="365" <?php selected($settings['data_retention_days'] ?? 1095, 365); ?>>
                                    <?php _e('1 Year', 'cookie-manager'); ?>
                                </option>
                                <option value="730" <?php selected($settings['data_retention_days'] ?? 1095, 730); ?>>
                                    <?php _e('2 Years', 'cookie-manager'); ?>
                                </option>
                                <option value="1095" <?php selected($settings['data_retention_days'] ?? 1095, 1095); ?>>
                                    <?php _e('3 Years (Recommended)', 'cookie-manager'); ?>
                                </option>
                                <option value="1825" <?php selected($settings['data_retention_days'] ?? 1095, 1825); ?>>
                                    <?php _e('5 Years', 'cookie-manager'); ?>
                                </option>
                            </select>
                            <p class="description">
                                <?php _e('How long to keep consent records before automatic deletion.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="auto-anonymize-days"><?php _e('Auto-Anonymization Period', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="auto-anonymize-days" name="auto_anonymize_days" class="regular-text">
                                <option value="365" <?php selected($settings['auto_anonymize_days'] ?? 365, 365); ?>>
                                    <?php _e('1 Year (Recommended)', 'cookie-manager'); ?>
                                </option>
                                <option value="730" <?php selected($settings['auto_anonymize_days'] ?? 365, 730); ?>>
                                    <?php _e('2 Years', 'cookie-manager'); ?>
                                </option>
                                <option value="1095" <?php selected($settings['auto_anonymize_days'] ?? 365, 1095); ?>>
                                    <?php _e('3 Years', 'cookie-manager'); ?>
                                </option>
                            </select>
                            <p class="description">
                                <?php _e('Automatically anonymize IP addresses and personal data after this period.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="collect-enhanced-data"><?php _e('Enhanced Data Collection', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="collect-enhanced-data" name="collect_enhanced_data" value="1"
                                    <?php checked($settings['collect_enhanced_data'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Collect additional user data for compliance tracking', 'cookie-manager'); ?></p>

                                <p> <?php _e('Includes device info, browser details, and session data for better compliance reporting.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="enable-data-export"><?php _e('User Data Export', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="enable-data-export" name="enable_data_export" value="1"
                                    <?php checked($settings['enable_data_export'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Allow users to export their consent data', 'cookie-manager'); ?></p>

                                <p> <?php _e('Provides users with a way to download their data as required by GDPR Article 20.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="enable-data-deletion"><?php _e('User Data Deletion', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="enable-data-deletion" name="enable_data_deletion" value="1"
                                    <?php checked($settings['enable_data_deletion'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>

                            <div class="description">
                                <p> <?php _e('Allow users to request deletion of their data', 'cookie-manager'); ?></p>

                                <p> <?php _e('Enables "Right to be Forgotten" as required by GDPR Article 17.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>

            <!-- Auto-Scanning Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('Cookie Scanning Settings', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Configure automatic cookie detection and scanning behavior.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="auto-scan-enabled"><?php _e('Enable Auto Scanning', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="auto-scan-enabled" name="auto_scan_enabled" value="1"
                                    <?php checked($settings['auto_scan_enabled'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Automatically scan for new cookies on page load', 'cookie-manager'); ?></p>

                                <p> <?php _e('When enabled, the plugin will automatically detect and catalog cookies used on your site.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr class="auto-scan-options">
                        <th scope="row">
                            <label for="scan-frequency"><?php _e('Scan Frequency', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="scan-frequency" name="scan_frequency" class="regular-text">
                                <option value="daily" <?php selected($settings['scan_frequency'] ?? 'weekly', 'daily'); ?>>
                                    <?php _e('Daily', 'cookie-manager'); ?>
                                </option>
                                <option value="weekly" <?php selected($settings['scan_frequency'] ?? 'weekly', 'weekly'); ?>>
                                    <?php _e('Weekly', 'cookie-manager'); ?>
                                </option>
                                <option value="monthly" <?php selected($settings['scan_frequency'] ?? 'weekly', 'monthly'); ?>>
                                    <?php _e('Monthly', 'cookie-manager'); ?>
                                </option>
                                <option value="manual" <?php selected($settings['scan_frequency'] ?? 'weekly', 'manual'); ?>>
                                    <?php _e('Manual Only', 'cookie-manager'); ?>
                                </option>
                            </select>
                            <p class="description">
                                <?php _e('How often should the plugin automatically scan for new cookies?', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr class="auto-scan-options">
                        <th scope="row">
                            <label for="scan-pages"><?php _e('Pages to Scan', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <fieldset>
                                <legend class="screen-reader-text"><?php _e('Page Types to Scan', 'cookie-manager'); ?></legend>

                                <label class="cm-checkbox-label">
                                    <input type="checkbox" name="scan_pages[]" value="homepage"
                                        <?php checked(in_array('homepage', $settings['scan_pages'] ?? array('homepage', 'posts', 'pages'))); ?>>
                                    <span class="checkmark"></span>
                                    <?php _e('Homepage', 'cookie-manager'); ?>
                                </label>

                                <label class="cm-checkbox-label">
                                    <input type="checkbox" name="scan_pages[]" value="posts"
                                        <?php checked(in_array('posts', $settings['scan_pages'] ?? array('homepage', 'posts', 'pages'))); ?>>
                                    <span class="checkmark"></span>
                                    <?php _e('Blog Posts', 'cookie-manager'); ?>
                                </label>

                                <label class="cm-checkbox-label">
                                    <input type="checkbox" name="scan_pages[]" value="pages"
                                        <?php checked(in_array('pages', $settings['scan_pages'] ?? array('homepage', 'posts', 'pages'))); ?>>
                                    <span class="checkmark"></span>
                                    <?php _e('Pages', 'cookie-manager'); ?>
                                </label>

                                <label class="cm-checkbox-label">
                                    <input type="checkbox" name="scan_pages[]" value="archive"
                                        <?php checked(in_array('archive', $settings['scan_pages'] ?? array())); ?>>
                                    <span class="checkmark"></span>
                                    <?php _e('Archive Pages', 'cookie-manager'); ?>
                                </label>
                            </fieldset>
                            <p class="description">
                                <?php _e('Select which types of pages should be included in automatic scanning.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>
                </table>
            </div>

            <!-- Integration Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('Third-Party Integrations', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Configure integration with popular analytics and marketing platforms.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="google-analytics-id"><?php _e('Google Analytics ID', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="google-analytics-id" name="google_analytics_id"
                                class="regular-text"
                                value="<?php echo esc_attr($settings['google_analytics_id'] ?? ''); ?>"
                                placeholder="G-XXXXXXXXXX or UA-XXXXXXXXX-X">
                            <p class="description">
                                <?php _e('Your Google Analytics tracking ID. Will be loaded only when analytics consent is given.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="google-tag-manager-id"><?php _e('Google Tag Manager ID', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="google-tag-manager-id" name="google_tag_manager_id"
                                class="regular-text"
                                value="<?php echo esc_attr($settings['google_tag_manager_id'] ?? ''); ?>"
                                placeholder="GTM-XXXXXXX">
                            <p class="description">
                                <?php _e('Your Google Tag Manager container ID.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="facebook-pixel-id"><?php _e('Facebook Pixel ID', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <input type="text" id="facebook-pixel-id" name="facebook_pixel_id"
                                class="regular-text"
                                value="<?php echo esc_attr($settings['facebook_pixel_id'] ?? ''); ?>"
                                placeholder="1234567890123456">
                            <p class="description">
                                <?php _e('Your Facebook Pixel ID. Will be loaded only when marketing consent is given.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="custom-scripts"><?php _e('Custom Scripts', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <textarea id="custom-scripts" name="custom_scripts" rows="10" class="large-text code"
                                placeholder="<!-- Add your custom tracking scripts here -->"><?php echo esc_textarea($settings['custom_scripts'] ?? ''); ?></textarea>
                            <p class="description">
                                <?php _e('Custom JavaScript code to load based on consent preferences. Use conditional loading based on user consent.', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>
                </table>
            </div>

            <!-- Advanced Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('Advanced Settings', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Advanced configuration options for experienced users.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="consent-duration"><?php _e('Consent Duration', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <select id="consent-duration" name="consent_duration" class="regular-text">
                                <option value="365" <?php selected($settings['consent_duration'] ?? '365', '365'); ?>>
                                    <?php _e('1 Year', 'cookie-manager'); ?>
                                </option>
                                <option value="180" <?php selected($settings['consent_duration'] ?? '365', '180'); ?>>
                                    <?php _e('6 Months', 'cookie-manager'); ?>
                                </option>
                                <option value="90" <?php selected($settings['consent_duration'] ?? '365', '90'); ?>>
                                    <?php _e('3 Months', 'cookie-manager'); ?>
                                </option>
                                <option value="30" <?php selected($settings['consent_duration'] ?? '365', '30'); ?>>
                                    <?php _e('1 Month', 'cookie-manager'); ?>
                                </option>
                            </select>
                            <p class="description">
                                <?php _e('How long should cookie consent be remembered?', 'cookie-manager'); ?>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="script-blocking"><?php _e('Script Blocking', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle cm-warning-toggle">
                                <input type="checkbox" id="script-blocking" name="script_blocking" value="1"
                                    <?php checked($settings['script_blocking'] ?? false); ?>>
                                <span class="cm-toggle-slider"></span>
                                <span class="cm-warning-icon" title="<?php esc_attr_e('May affect site functionality', 'cookie-manager'); ?>">⚠️</span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Block scripts until consent is given', 'cookie-manager'); ?></p>

                                <p><?php _e('Automatically block tracking scripts until user provides consent.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="geolocation-eu"><?php _e('EU-Only Mode', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle cm-warning-toggle">
                                <input type="checkbox" id="geolocation-eu" name="geolocation_eu" value="1"
                                    <?php checked($settings['geolocation_eu'] ?? false); ?>>
                                <span class="cm-toggle-slider"></span>
                                <span class="cm-warning-icon" title="<?php esc_attr_e('Requires geolocation service', 'cookie-manager'); ?>">⚠️</span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Only show cookie banner to EU visitors', 'cookie-manager'); ?></p>

                                <p> <?php _e('Use geolocation to show the banner only to visitors from EU countries.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="respect-dnt"><?php _e('Respect Do Not Track', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="respect-dnt" name="respect_dnt" value="1"
                                    <?php checked($settings['respect_dnt'] ?? false); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Respect browser "Do Not Track" settings', 'cookie-manager'); ?></p>

                                <p> <?php _e('Automatically disable non-essential cookies for users with DNT enabled.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="require-explicit-consent"><?php _e('Explicit Consent', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="require-explicit-consent" name="require_explicit_consent" value="1"
                                    <?php checked($settings['require_explicit_consent'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Require explicit user action for consent', 'cookie-manager'); ?></p>

                                <p> <?php _e('Users must actively click to give consent (GDPR compliant).', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>

            <!-- Performance Settings -->
            <div class="cm-settings-section">
                <h2><?php _e('Performance Settings', 'cookie-manager'); ?></h2>
                <p class="description">
                    <?php _e('Optimize plugin performance and loading behavior.', 'cookie-manager'); ?>
                </p>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="cache-consent-data"><?php _e('Cache Consent Data', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="cache-consent-data" name="cache_consent_data" value="1"
                                    <?php checked($settings['cache_consent_data'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Enable caching for better performance', 'cookie-manager'); ?></p>

                                <p> <?php _e('Cache consent preferences to reduce database queries.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="lazy-load-banner"><?php _e('Lazy Load Banner', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="lazy-load-banner" name="lazy_load_banner" value="1"
                                    <?php checked($settings['lazy_load_banner'] ?? false); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Load banner after page content', 'cookie-manager'); ?></p>
                                <p>
                                    <?php _e('Improve initial page load time by loading banner after main content.', 'cookie-manager'); ?>
                                </p>
                            </div>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="minimize-js-css"><?php _e('Minimize Assets', 'cookie-manager'); ?></label>
                        </th>
                        <td>
                            <label class="cm-toggle">
                                <input type="checkbox" id="minimize-js-css" name="minimize_js_css" value="1"
                                    <?php checked($settings['minimize_js_css'] ?? true); ?>>
                                <span class="cm-toggle-slider"></span>
                            </label>
                            <div class="description">
                                <p> <?php _e('Use minified JavaScript and CSS files', 'cookie-manager'); ?></p>

                                <p> <?php _e('Reduce file sizes for faster loading.', 'cookie-manager'); ?></p>
                            </div>
                        </td>
                    </tr>
                </table>
            </div>
        </div>

        <!-- Settings Footer -->
        <div class="cm-settings-footer">
            <div class="cm-primary-actions">
                <button type="submit" class="button" id="save-settings-btn">
                    <?php _e('Save Settings', 'cookie-manager'); ?>
                </button>
            </div>

            <div class="cm-secondary-actions">
                <button type="submit" name="reset_settings" value="1" class="button button-secondary" id="reset-settings"
                    onclick="return confirm('<?php esc_attr_e('Are you sure you want to reset all settings to defaults?', 'cookie-manager'); ?>')">
                    <?php _e('Reset to Defaults', 'cookie-manager'); ?>
                </button>

                <button type="submit" name="export_settings" value="1" class="button button-secondary" id="export-settings">
                    <?php _e('Export Settings', 'cookie-manager'); ?>
                </button>

                <label class="button button-secondary" for="import-settings-file" id="import-settings">
                    <?php _e('Import Settings', 'cookie-manager'); ?>
                </label>

                <button type="button" class="button button-secondary" id="test-banner"
                    onclick="window.open('<?php echo home_url(); ?>', '_blank')">
                    <?php _e('Test on Frontend', 'cookie-manager'); ?>
                </button>
            </div>
        </div>
    </form>

    <!-- Hidden file input for import -->
    <input type="file" id="import-settings-file" name="import_file" accept=".json" style="display: none;"
        onchange="if(confirm('Import settings from selected file? This will overwrite current settings.')) { this.form.submit(); }">


</div>

<!-- Enhanced CSS -->
<style>
    .cm-settings-container {
        max-width: 1200px;
    }

    .cm-settings-section {
        background: white;
        border: 1px solid #ccd0d4;
        border-radius: 4px;
        padding: 20px;
        margin: 20px 0;
        box-shadow: 0 1px 1px rgba(0, 0, 0, .04);
    }

    .cm-settings-section h2 {
        margin-top: 0;
        padding-bottom: 10px;
        border-bottom: 1px solid #ddd;
    }

    .cm-consent-options {
        background: #f9f9f9;
        border: 1px solid #ddd;
        border-radius: 4px;
        padding: 20px;
        margin-top: 20px;
    }

    .cm-checkbox-label {
        display: block;
        margin: 10px 0;
        cursor: pointer;
        position: relative;
        padding-left: 30px;
    }

    .cm-checkbox-label input[type="checkbox"] {
        position: absolute;
        opacity: 0;
        cursor: pointer;
    }

    .checkmark {
        position: absolute;
        top: 0;
        left: 0;
        height: 20px;
        width: 20px;
        background-color: #eee;
        border-radius: 3px;
        border: 1px solid #ccc;
    }

    .cm-checkbox-label:hover input~.checkmark {
        background-color: #ccc;
    }

    .cm-checkbox-label input:checked~.checkmark {
        background-color: #0073aa;
        border-color: #0073aa;
    }

    .checkmark:after {
        content: "";
        position: absolute;
        display: none;
    }

    .cm-checkbox-label input:checked~.checkmark:after {
        display: block;
    }

    .cm-checkbox-label .checkmark:after {
        left: 6px;
        top: 2px;
        width: 6px;
        height: 10px;
        border: solid white;
        border-width: 0 3px 3px 0;
        transform: rotate(45deg);
    }

    .cm-toggle {
        position: relative;
        display: inline-block;
        width: 50px;
        height: 24px;
        margin-right: 10px;
    }

    .cm-toggle input {
        opacity: 0;
        width: 0;
        height: 0;
    }

    .cm-toggle-slider {
        position: absolute;
        cursor: pointer;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background-color: #ccc;
        transition: .4s;
        border-radius: 24px;
    }

    .cm-toggle-slider:before {
        position: absolute;
        content: "";
        height: 18px;
        width: 18px;
        left: 3px;
        bottom: 3px;
        background-color: white;
        transition: .4s;
        border-radius: 50%;
    }

    .cm-toggle input:checked+.cm-toggle-slider {
        background-color: #0073aa;
    }

    .cm-toggle input:checked+.cm-toggle-slider:before {
        transform: translateX(26px);
    }

    .cm-color-picker-wrapper {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .cm-color-field {
        width: 50px;
        height: 35px;
        border: 1px solid #ddd;
        border-radius: 3px;
        cursor: pointer;
    }

    .cm-color-text {
        width: 80px;
        text-align: center;
    }

    .cm-banner-preview-container {
        background: #f9f9f9;
        border: 1px solid #ddd;
        border-radius: 4px;
        padding: 20px;
        margin-top: 20px;
    }

    .cm-preview-controls {
        margin-bottom: 20px;
        display: flex;
        align-items: center;
        gap: 15px;
    }

    .cm-banner-preview {
        background: white;
        border: 1px solid #ddd;
        border-radius: 4px;
        padding: 15px;
        min-height: 200px;
        position: relative;
    }

    .cm-preview-banner {
        background: #f0f0f0;
        border: 1px solid #ccc;
        border-radius: 4px;
        padding: 15px;
        margin: 10px 0;
    }

    .cm-preview-banner.position-bottom {
        margin-top: auto;
    }

    .cm-preview-banner.position-top {
        margin-bottom: auto;
    }

    .cm-preview-text {
        margin-bottom: 15px;
        line-height: 1.5;
    }

    .cm-preview-buttons {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
    }

    .cm-preview-button {
        padding: 8px 16px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
    }

    .cm-preview-button.primary {
        background: #0073aa;
        color: white;
    }

    .cm-preview-button.secondary {
        background: #f0f0f0;
        color: #333;
        border: 1px solid #ccc;
    }

    .cm-char-count {
        margin-top: 10px;
        font-size: 12px;
        color: #666;
    }

    .cm-char-warning {
        font-weight: bold;
    }


    .cm-primary-actions {
        display: flex;
        gap: 10px;
    }

    .cm-secondary-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
    }

    .cm-warning-toggle .cm-warning-icon {
        margin-left: 5px;
        cursor: help;
    }

    .cm-loading-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .cm-loading-spinner {
        background: white;
        padding: 30px;
        border-radius: 8px;
        text-align: center;
    }

    .cm-loading-spinner .spinner {
        margin: 0 auto 15px;
    }

    @media (max-width: 768px) {
        .cm-settings-footer {
            flex-direction: column;
            align-items: stretch;
        }

        .cm-primary-actions,
        .cm-secondary-actions {
            justify-content: center;
        }

        .cm-preview-buttons {
            flex-direction: column;
        }
    }
</style>

<script>
    document.addEventListener('DOMContentLoaded', function() {
        // Color picker sync for primary color
        const primaryColorInput = document.getElementById('primary-color');
        const colorText = document.querySelector('.cm-color-text');

        if (primaryColorInput && colorText) {
            primaryColorInput.addEventListener('input', function() {
                colorText.value = this.value;
                updatePreview();
            });
        }

        // Consent type change handler
        const consentTypeSelect = document.getElementById('consent-type');
        const customOptions = document.getElementById('custom-consent-options');

        if (consentTypeSelect && customOptions) {
            consentTypeSelect.addEventListener('change', function() {
                if (this.value === 'custom') {
                    customOptions.style.display = 'block';
                } else {
                    customOptions.style.display = 'none';
                }
            });
        }

        // Auto-scan options toggle
        const autoScanEnabled = document.getElementById('auto-scan-enabled');
        const autoScanOptions = document.querySelectorAll('.auto-scan-options');

        if (autoScanEnabled) {
            autoScanEnabled.addEventListener('change', function() {
                autoScanOptions.forEach(option => {
                    option.style.display = this.checked ? 'table-row' : 'none';
                });
            });

            // Initial state
            autoScanOptions.forEach(option => {
                option.style.display = autoScanEnabled.checked ? 'table-row' : 'none';
            });
        }

        // Preview functionality
        function updatePreview() {
            const banner = document.getElementById('banner-preview');
            const text = document.getElementById('preview-text');
            const primaryColor = document.getElementById('primary-color').value;
            const position = document.getElementById('banner-position').value;
            const style = document.getElementById('banner-style').value;

            // Update position and style classes
            banner.className = `cm-preview-banner position-${position} style-${style}`;

            // Update button colors
            const primaryButton = document.getElementById('preview-accept-all');
            if (primaryButton) {
                primaryButton.style.backgroundColor = primaryColor;
            }

            // Update button texts
            const acceptAllText = document.getElementById('accept-all-text').value;
            const necessaryOnlyText = document.getElementById('necessary-only-text').value;
            const customizeText = document.getElementById('customize-text').value;

            document.getElementById('preview-accept-all').textContent = acceptAllText;
            document.getElementById('preview-necessary-only').textContent = necessaryOnlyText;
            document.getElementById('preview-customize').textContent = customizeText;
        }

        // Refresh preview button
        const refreshPreview = document.getElementById('refresh-preview');
        if (refreshPreview) {
            refreshPreview.addEventListener('click', updatePreview);
        }

        // Form validation
        const form = document.getElementById('cm-settings-form');
        if (form) {
            form.addEventListener('submit', function(e) {
                const primaryColor = document.getElementById('primary-color').value;
                if (!primaryColor) {
                    e.preventDefault();
                    alert('Please select a primary color.');
                    return false;
                }

                // Show loading overlay
                document.getElementById('cm-loading-overlay').style.display = 'flex';
            });
        }

        // Character count for banner text
        function updateCharCount() {
            const editor = tinymce.get('banner-text');
            if (editor) {
                const content = editor.getContent({
                    format: 'text'
                });
                const current = document.querySelector('.cm-char-count .current');
                const warning = document.querySelector('.cm-char-warning');

                if (current) {
                    current.textContent = content.length;

                    if (content.length > 500) {
                        warning.style.display = 'inline';
                    } else {
                        warning.style.display = 'none';
                    }
                }
            }
        }

        // TinyMCE initialization callback
        if (typeof tinymce !== 'undefined') {
            tinymce.on('AddEditor', function(e) {
                e.editor.on('KeyUp', updateCharCount);
                e.editor.on('Change', updateCharCount);
            });
        }

        // Initial preview update
        updatePreview();
    });
</script>