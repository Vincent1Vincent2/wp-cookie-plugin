<?php

/**
 * Cookie Settings AJAX Handlers (Updated for WYSIWYG)
 * File: ajax/settings.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class Cookie_Settings_Ajax
{
    private $settings;

    /**
     * Constructor - Accept settings instance as parameter
     */
    public function __construct($settings_instance = null)
    {
        // Accept settings instance to avoid circular dependency
        $this->settings = $settings_instance;
        $this->registerHandlers();
    }

    /**
     * Register AJAX handlers
     */
    private function registerHandlers()
    {
        // Settings AJAX handlers
        add_action('wp_ajax_cm_save_settings', array($this, 'ajaxSaveSettings'));
        add_action('wp_ajax_cm_reset_settings', array($this, 'ajaxResetSettings'));
        add_action('wp_ajax_cm_export_settings', array($this, 'ajaxExportSettings'));
        add_action('wp_ajax_cm_import_settings', array($this, 'ajaxImportSettings'));
    }

    /**
     * AJAX: Save settings
     */
    public function ajaxSaveSettings()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_settings_nonce')) {
            wp_die('Unauthorized');
        }

        $settings = array();

        // Sanitize and validate form data
        $settings['consent_type'] = sanitize_text_field($_POST['consent_type'] ?? 'accept_all');
        $settings['banner_position'] = sanitize_text_field($_POST['banner_position'] ?? 'bottom');
        $settings['banner_style'] = sanitize_text_field($_POST['banner_style'] ?? 'bar');
        $settings['primary_color'] = sanitize_hex_color($_POST['primary_color'] ?? '#000000');
        $settings['secondary_color'] = sanitize_hex_color($_POST['secondary_color'] ?? '#ffffff');
        $settings['text_color'] = sanitize_hex_color($_POST['text_color'] ?? '#000000');

        // Handle WYSIWYG content with proper sanitization
        $settings['banner_text'] = $this->sanitizeBannerText($_POST['banner_text'] ?? '');

        $settings['accept_all_text'] = sanitize_text_field($_POST['accept_all_text'] ?? '');
        $settings['necessary_only_text'] = sanitize_text_field($_POST['necessary_only_text'] ?? '');
        $settings['customize_text'] = sanitize_text_field($_POST['customize_text'] ?? '');
        $settings['close_text'] = sanitize_text_field($_POST['close_text'] ?? '');
        $settings['save_preferences_text'] = sanitize_text_field($_POST['save_preferences_text'] ?? '');
        $settings['privacy_policy_page'] = intval($_POST['privacy_policy_page'] ?? 0);
        $settings['cookie_policy_page'] = intval($_POST['cookie_policy_page'] ?? 0);
        $settings['privacy_policy_text'] = sanitize_text_field($_POST['privacy_policy_text'] ?? '');
        $settings['cookie_policy_text'] = sanitize_text_field($_POST['cookie_policy_text'] ?? '');
        $settings['auto_scan_enabled'] = isset($_POST['auto_scan_enabled']) ? true : false;
        $settings['scan_frequency'] = sanitize_text_field($_POST['scan_frequency'] ?? 'weekly');
        $settings['consent_duration'] = sanitize_text_field($_POST['consent_duration'] ?? '365');
        $settings['script_blocking'] = isset($_POST['script_blocking']) ? true : false;
        $settings['geolocation_eu'] = isset($_POST['geolocation_eu']) ? true : false;
        $settings['respect_dnt'] = isset($_POST['respect_dnt']) ? true : false;

        // Handle arrays
        if (isset($_POST['enabled_categories']) && is_array($_POST['enabled_categories'])) {
            $settings['enabled_categories'] = array_map('sanitize_text_field', $_POST['enabled_categories']);
        } else {
            $settings['enabled_categories'] = array('functional');
        }

        if (isset($_POST['scan_pages']) && is_array($_POST['scan_pages'])) {
            $settings['scan_pages'] = array_map('sanitize_text_field', $_POST['scan_pages']);
        } else {
            $settings['scan_pages'] = array();
        }

        // Validation
        $errors = array();

        if (empty(strip_tags($settings['banner_text']))) {
            $errors[] = __('Banner message is required.', 'cookie-manager');
        }

        // Check character limit for banner text (strip HTML for counting)
        $text_length = strlen(strip_tags($settings['banner_text']));
        if ($text_length > 500) {
            $errors[] = sprintf(__('Banner message is too long (%d characters). Maximum is 500 characters.', 'cookie-manager'), $text_length);
        }

        if (empty($settings['accept_all_text'])) {
            $errors[] = __('Accept All button text is required.', 'cookie-manager');
        }

        if (!empty($errors)) {
            wp_send_json_error(array(
                'message' => implode(' ', $errors)
            ));
        }

        // Save settings
        $updated = update_option('cm_settings', $settings);

        if ($updated) {
            wp_send_json_success(array(
                'message' => __('Settings saved successfully.', 'cookie-manager'),
                'settings' => $settings
            ));
        } else {
            wp_send_json_error(array(
                'message' => __('Failed to save settings.', 'cookie-manager')
            ));
        }
    }

    /**
     * Sanitize banner text content from WYSIWYG editor
     */
    private function sanitizeBannerText($content)
    {
        if (empty($content)) {
            return '';
        }

        // Remove slashes if they were added
        $content = wp_unslash($content);

        // Allow specific HTML tags (including <strong>)
        $allowed_tags = array(
            'div' => array(
                'class' => array(),
            ),
            'p' => array(),
            'br' => array(),
            'strong' => array(),
            'b' => array(),
            'em' => array(),
            'i' => array(),
            'u' => array(),
            'a' => array(
                'href' => array(),
                'title' => array(),
                'target' => array(),
                'rel' => array(),
            ),
            'span' => array(
                'style' => array(),
            ),
            'ul' => array(),
            'ol' => array(),
            'li' => array(),
        );

        // Sanitize HTML but preserve allowed tags
        $sanitized = wp_kses($content, $allowed_tags);

        // Remove extra auto-formatting
        $sanitized = trim($sanitized);

        // Optional: Only use wpautop if you want <p> tags added automatically
        // $sanitized = wpautop($sanitized, false);

        return $sanitized;
    }

    /**
     * AJAX: Reset settings to defaults
     */
    public function ajaxResetSettings()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_settings_nonce')) {
            wp_die('Unauthorized');
        }

        // Get default settings (excluding policy-specific settings)
        $defaults = array(
            'consent_type' => 'accept_all',
            'banner_position' => 'bottom',
            'banner_style' => 'bar',
            'primary_color' => '#000000',
            'secondary_color' => '#ffffff',
            'text_color' => '#000000',
            'banner_text' => __('We use cookies to enhance your browsing experience and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.', 'cookie-manager'),
            'accept_all_text' => __('Accept All Cookies', 'cookie-manager'),
            'necessary_only_text' => __('Accept Necessary Only', 'cookie-manager'),
            'customize_text' => __('Customize Settings', 'cookie-manager'),
            'close_text' => __('Close', 'cookie-manager'),
            'save_preferences_text' => __('Save Preferences', 'cookie-manager'),
            'privacy_policy_page' => '',
            'cookie_policy_page' => '',
            'privacy_policy_text' => __('Privacy Policy', 'cookie-manager'),
            'cookie_policy_text' => __('Cookie Policy', 'cookie-manager'),
            'auto_scan_enabled' => true,
            'scan_frequency' => 'weekly',
            'scan_pages' => array('homepage', 'posts', 'pages'),
            'enabled_categories' => array('functional', 'analytics', 'marketing'),
            'consent_duration' => '365',
            'script_blocking' => false,
            'geolocation_eu' => false,
            'respect_dnt' => false
        );

        // Keep existing policy settings
        $current_settings = get_option('cm_settings', array());
        $policy_settings = array(
            'cookie_policy' => $current_settings['cookie_policy'] ?? '',
            'show_cookie_list' => $current_settings['show_cookie_list'] ?? true,
            'cookie_list_position' => $current_settings['cookie_list_position'] ?? 'bottom',
            'group_by_category' => $current_settings['group_by_category'] ?? true,
            'policy_page_template' => $current_settings['policy_page_template'] ?? 'default'
        );

        $final_settings = array_merge($defaults, $policy_settings);
        $updated = update_option('cm_settings', $final_settings);

        if ($updated) {
            wp_send_json_success(array(
                'message' => __('Settings reset to defaults successfully.', 'cookie-manager'),
                'settings' => $final_settings
            ));
        } else {
            wp_send_json_error(array(
                'message' => __('Failed to reset settings.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Export settings
     */
    public function ajaxExportSettings()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_settings_nonce')) {
            wp_die('Unauthorized');
        }

        $settings = get_option('cm_settings', array());

        // Add metadata to export
        $export_data = array(
            'version' => CM_VERSION,
            'export_date' => current_time('mysql'),
            'site_url' => get_site_url(),
            'settings' => $settings
        );

        wp_send_json_success($export_data);
    }

    /**
     * AJAX: Import settings
     */
    public function ajaxImportSettings()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_settings_nonce')) {
            wp_die('Unauthorized');
        }

        $settings_json = sanitize_textarea_field($_POST['settings']);

        if (empty($settings_json)) {
            wp_send_json_error(array(
                'message' => __('No settings data provided.', 'cookie-manager')
            ));
        }

        $import_data = json_decode($settings_json, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            wp_send_json_error(array(
                'message' => __('Invalid JSON data.', 'cookie-manager')
            ));
        }

        // Extract settings from import data
        $settings = isset($import_data['settings']) ? $import_data['settings'] : $import_data;

        // Validate and sanitize settings
        $valid_settings = $this->validateImportedSettings($settings);

        if (empty($valid_settings)) {
            wp_send_json_error(array(
                'message' => __('No valid settings found in import data.', 'cookie-manager')
            ));
        }

        $updated = update_option('cm_settings', $valid_settings);

        if ($updated) {
            wp_send_json_success(array(
                'message' => __('Settings imported successfully.', 'cookie-manager'),
                'imported_count' => count($valid_settings)
            ));
        } else {
            wp_send_json_error(array(
                'message' => __('Failed to import settings.', 'cookie-manager')
            ));
        }
    }

    /**
     * Validate and sanitize imported settings
     */
    private function validateImportedSettings($settings)
    {
        if (!is_array($settings)) {
            return array();
        }

        $defaults = get_option('cm_settings', array());
        $valid_settings = array();

        // Define allowed settings keys and their types
        $allowed_settings = array(
            'consent_type' => 'string',
            'banner_position' => 'string',
            'banner_style' => 'string',
            'primary_color' => 'string',
            'secondary_color' => 'string',
            'text_color' => 'string',
            'banner_text' => 'html',
            'accept_all_text' => 'string',
            'necessary_only_text' => 'string',
            'customize_text' => 'string',
            'close_text' => 'string',
            'save_preferences_text' => 'string',
            'privacy_policy_page' => 'int',
            'cookie_policy_page' => 'int',
            'privacy_policy_text' => 'string',
            'cookie_policy_text' => 'string',
            'auto_scan_enabled' => 'bool',
            'scan_frequency' => 'string',
            'scan_pages' => 'array',
            'enabled_categories' => 'array',
            'consent_duration' => 'string',
            'script_blocking' => 'bool',
            'geolocation_eu' => 'bool',
            'respect_dnt' => 'bool'
        );

        foreach ($allowed_settings as $key => $type) {
            if (!isset($settings[$key])) {
                continue;
            }

            $value = $settings[$key];

            switch ($type) {
                case 'string':
                    $valid_settings[$key] = sanitize_text_field($value);
                    break;
                case 'html':
                    $valid_settings[$key] = $this->sanitizeBannerText($value);
                    break;
                case 'int':
                    $valid_settings[$key] = intval($value);
                    break;
                case 'bool':
                    $valid_settings[$key] = (bool) $value;
                    break;
                case 'array':
                    if (is_array($value)) {
                        $valid_settings[$key] = array_map('sanitize_text_field', $value);
                    }
                    break;
            }
        }

        // Merge with defaults to ensure all required settings exist
        return array_merge($defaults, $valid_settings);
    }
}
