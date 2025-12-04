<?php

/**
 * Cookie Policy AJAX Handlers
 * File: ajax/policy.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class Cookie_Policy_Ajax
{
    private $policy;

    /**
     * Constructor - Accept policy instance as parameter
     */
    public function __construct($policy_instance = null)
    {
        // Accept policy instance to avoid circular dependency
        $this->policy = $policy_instance;
        $this->registerHandlers();
    }

    /**
     * Register AJAX handlers
     */
    private function registerHandlers()
    {
        // Policy AJAX handlers
        add_action('wp_ajax_cm_save_policy', array($this, 'savePolicy'));
        add_action('wp_ajax_cm_get_template', array($this, 'getTemplate'));
        add_action('wp_ajax_cm_create_policy_page', array($this, 'createPolicyPage'));
        add_action('wp_ajax_cm_connect_policy_page', array($this, 'connectPolicyPage'));
        add_action('wp_ajax_cm_disconnect_policy_page', array($this, 'disconnectPolicyPage'));
        add_action('wp_ajax_cm_get_available_pages', array($this, 'getAvailablePages'));
        add_action('wp_ajax_cm_preview_cookie_list', array($this, 'previewCookieList'));
        add_action('wp_ajax_cm_export_policy', array($this, 'exportPolicy'));
        add_action('wp_ajax_cm_import_policy', array($this, 'importPolicy'));
    }

    /**
     * AJAX: Save policy
     */
    public function savePolicy()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            // Get policy content
            $policy_content = wp_kses_post($_POST['cookie_policy'] ?? '');
            $policy_page_id = isset($_POST['policy_page_id']) ? intval($_POST['policy_page_id']) : 0;

            // Get policy settings
            $show_cookie_list = isset($_POST['show_cookie_list']) ? true : false;
            $cookie_list_position = sanitize_text_field($_POST['cookie_list_position'] ?? 'bottom');
            $group_by_category = isset($_POST['group_by_category']) ? true : false;
            $policy_page_template = sanitize_text_field($_POST['policy_page_template'] ?? 'default');

            // Get current settings
            $settings = get_option('cm_settings', array());

            // Update policy content and settings
            $settings['cookie_policy'] = $policy_content;
            $settings['show_cookie_list'] = $show_cookie_list;
            $settings['cookie_list_position'] = $cookie_list_position;
            $settings['group_by_category'] = $group_by_category;
            $settings['policy_page_template'] = $policy_page_template;



            // Save settings
            $result = update_option('cm_settings', $settings);


            if ($policy_page_id > 0) {
                $update_post = array(
                    'ID'           => $policy_page_id,
                    'post_content' => $policy_content,
                );
                wp_update_post($update_post);
            }

            if ($result !== false) {
                // Update timestamp - Check if policy instance exists
                if ($this->policy) {
                    $this->policy->updatePolicyTimestamp();
                }

                wp_send_json_success(array(
                    'message' => __('Policy saved successfully.', 'cookie-manager'),
                    'timestamp' => $settings['policy_last_updated'] ?? current_time('timestamp')
                ));
            } else {
                wp_send_json_error(array(
                    'message' => __('Failed to save policy.', 'cookie-manager')
                ));
            }
        } catch (Exception $e) {
            error_log('Cookie Manager: Save policy error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to save policy.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Get template
     */
    public function getTemplate()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        $template = sanitize_text_field($_POST['template'] ?? '');

        if (empty($template)) {
            wp_send_json_error(array(
                'message' => __('Template name is required.', 'cookie-manager')
            ));
        }

        // Check if policy instance exists before calling method
        if (!$this->policy) {
            wp_send_json_error(array(
                'message' => __('Policy instance not available.', 'cookie-manager')
            ));
        }

        $templates = $this->policy->getPolicyTemplates();

        if (isset($templates[$template])) {
            wp_send_json_success(array(
                'content' => $templates[$template],
                'template' => $template,
                'loaded_at' => current_time('mysql')
            ));
        } else {
            wp_send_json_error(array(
                'message' => __('Template not found.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Create policy page
     */
    public function createPolicyPage()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            $content = wp_kses_post($_POST['content'] ?? '');
            $template = sanitize_text_field($_POST['template'] ?? 'default');

            // Check if policy page already exists
            $settings = get_option('cm_settings', array());
            $existing_page_id = $settings['cookie_policy_page'] ?? 0;

            if ($existing_page_id && get_post($existing_page_id)) {
                wp_send_json_error(array(
                    'message' => __('Policy page already exists.', 'cookie-manager'),
                    'edit_url' => admin_url('post.php?action=edit&post=' . $existing_page_id)
                ));
            }

            // Create the page
            $page_data = array(
                'post_title' => __('Cookie Policy', 'cookie-manager'),
                'post_content' => $this->processPageContent($content),
                'post_status' => 'draft',
                'post_type' => 'page',
                'post_author' => get_current_user_id(),
                'meta_input' => array(
                    '_cm_policy_page' => true,
                    '_cm_template' => $template
                )
            );

            $page_id = wp_insert_post($page_data);

            if (is_wp_error($page_id)) {
                wp_send_json_error(array(
                    'message' => __('Failed to create policy page.', 'cookie-manager')
                ));
            }

            // Save page ID to settings
            $settings['cookie_policy_page'] = $page_id;
            update_option('cm_settings', $settings);

            wp_send_json_success(array(
                'message' => __('Policy page created successfully.', 'cookie-manager'),
                'page_id' => $page_id,
                'edit_url' => admin_url('post.php?action=edit&post=' . $page_id),
                'view_url' => get_permalink($page_id)
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Create policy page error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to create policy page.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Connect existing policy page
     */
    public function connectPolicyPage()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            $page_id = intval($_POST['page_id'] ?? 0);
            $update_content = isset($_POST['update_content']) ? true : false;

            if (!$page_id) {
                wp_send_json_error(array(
                    'message' => __('Page ID is required.', 'cookie-manager')
                ));
            }

            // Verify page exists
            $page = get_post($page_id);
            if (!$page || $page->post_type !== 'page') {
                wp_send_json_error(array(
                    'message' => __('Selected page does not exist.', 'cookie-manager')
                ));
            }

            // Get current settings
            $settings = get_option('cm_settings', array());

            // Check if page is already connected to another plugin
            $existing_meta = get_post_meta($page_id, '_cm_policy_page', true);
            if ($existing_meta && $existing_meta !== true) {
                wp_send_json_error(array(
                    'message' => __('This page is already connected to another cookie policy.', 'cookie-manager')
                ));
            }

            // Update page content if requested
            if ($update_content) {
                $policy_content = $settings['cookie_policy'] ?? '';
                if (!empty($policy_content)) {
                    $processed_content = $this->processPageContent($policy_content);

                    $update_post = array(
                        'ID' => $page_id,
                        'post_content' => $processed_content,
                    );

                    $result = wp_update_post($update_post);
                    if (is_wp_error($result)) {
                        wp_send_json_error(array(
                            'message' => __('Failed to update page content.', 'cookie-manager')
                        ));
                    }
                }
            }

            // Save page ID to settings
            $settings['cookie_policy_page'] = $page_id;
            $save_result = update_option('cm_settings', $settings);

            if ($save_result === false) {
                wp_send_json_error(array(
                    'message' => __('Failed to save page connection.', 'cookie-manager')
                ));
            }

            // Mark page as cookie policy page
            update_post_meta($page_id, '_cm_policy_page', true);
            update_post_meta($page_id, '_cm_connected_at', current_time('mysql'));

            wp_send_json_success(array(
                'message' => __('Page connected successfully.', 'cookie-manager'),
                'page_id' => $page_id,
                'page_title' => $page->post_title,
                'edit_url' => admin_url('post.php?action=edit&post=' . $page_id),
                'view_url' => get_permalink($page_id),
                'content_updated' => $update_content
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Connect policy page error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to connect policy page.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Disconnect policy page
     */
    public function disconnectPolicyPage()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            $page_id = intval($_POST['page_id'] ?? 0);

            if (!$page_id) {
                wp_send_json_error(array(
                    'message' => __('Page ID is required.', 'cookie-manager')
                ));
            }

            // Get current settings
            $settings = get_option('cm_settings', array());

            // Remove page ID from settings
            unset($settings['cookie_policy_page']);
            $save_result = update_option('cm_settings', $settings);

            // Remove meta data
            delete_post_meta($page_id, '_cm_policy_page');
            delete_post_meta($page_id, '_cm_connected_at');

            wp_send_json_success(array(
                'message' => __('Page disconnected successfully.', 'cookie-manager'),
                'page_id' => $page_id
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Disconnect policy page error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to disconnect policy page.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Get available pages for connection
     */
    public function getAvailablePages()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            // Get all pages
            $pages = get_pages(array(
                'post_status' => array('publish', 'draft', 'private'),
                'sort_column' => 'post_title',
                'hierarchical' => 0,
                'number' => 100 // Limit for performance
            ));

            $available_pages = array();
            $current_policy_page = get_option('cm_settings')['cookie_policy_page'] ?? 0;

            foreach ($pages as $page) {
                // Skip if it's already the connected policy page
                if ($page->ID == $current_policy_page) {
                    continue;
                }

                $available_pages[] = array(
                    'id' => $page->ID,
                    'title' => $page->post_title,
                    'status' => $page->post_status,
                    'modified' => $page->post_modified,
                    'edit_url' => admin_url('post.php?action=edit&post=' . $page->ID),
                    'view_url' => get_permalink($page->ID),
                    'has_content' => !empty(trim(strip_tags($page->post_content))),
                    'word_count' => str_word_count(strip_tags($page->post_content))
                );
            }

            wp_send_json_success(array(
                'pages' => $available_pages,
                'total' => count($available_pages)
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Get available pages error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to load available pages.', 'cookie-manager')
            ));
        }
    }


    /**
     * Process page content with shortcodes and dynamic elements
     */
    private function processPageContent($content)
    {
        $settings = get_option('cm_settings', array());

        // Add cookie list if enabled
        if ($settings['show_cookie_list'] ?? true) {
            $position = $settings['cookie_list_position'] ?? 'bottom';

            if ($position === 'top') {
                $content = '[cm_cookie_list]' . "\n\n" . $content;
            } elseif ($position === 'bottom') {
                $content = $content . "\n\n" . '[cm_cookie_list]';
            }
            // For 'shortcode' position, user manually places [cm_cookie_list]
        }

        // Add last updated shortcode if not present
        if (strpos($content, '[cm_last_updated]') === false) {
            $content = $content . "\n\n" . '<p><em>' . __('Last updated:', 'cookie-manager') . ' [cm_last_updated]</em></p>';
        }

        return $content;
    }

    /**
     * AJAX: Preview cookie list
     */
    public function previewCookieList()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            $category = sanitize_text_field($_POST['category'] ?? '');
            $group_by_category = isset($_POST['group_by_category']) ? true : false;

            // Check if policy instance exists before calling method
            if (!$this->policy) {
                wp_send_json_error(array(
                    'message' => __('Policy instance not available.', 'cookie-manager')
                ));
            }

            $html = $this->generate_cookie_list_html($category, $group_by_category);

            wp_send_json_success(array(
                'html' => $html,
                'timestamp' => current_time('mysql')
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Preview cookie list error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to generate cookie list preview.', 'cookie-manager')
            ));
        }
    }

    /**
     * Generate cookie list HTML
     */
    public function generate_cookie_list_html($category_filter = '', $group_by_category = true, $show_descriptions = true, $table_style = 'default')
    {
        // Get cookies from settings
        $settings = get_option('cm_settings', array());

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        // Build query
        $where_clause = "WHERE display = 1";
        if (!empty($atts['category'])) {
            $where_clause .= $wpdb->prepare(" AND category = %s", $category_filter);
        }

        $cookies = $wpdb->get_results("SELECT * FROM $table_name $where_clause ORDER BY category, name");

        if (empty($cookies)) {
            return '<div class="cm-cookie-list-empty"><p>' . __('No cookies have been configured yet.', 'cookie-manager') . '</p></div>';
        }

        // Filter by category if specified
        if (!empty($category_filter)) {
            $cookies = array_filter($cookies, function ($cookie) use ($category_filter) {
                return isset($cookie['category']) && $cookie['category'] === $category_filter;
            });
        }

        if (empty($cookies)) {
            return '<div class="cm-cookie-list-empty"><p>' . sprintf(__('No cookies found in category: %s', 'cookie-manager'), esc_html($category_filter)) . '</p></div>';
        }

        $html = '<div class="cm-cookie-list-container">';
        $html .= '<h3 class="cm-cookie-list-title">' . __('Cookies Used on This Website', 'cookie-manager') . '</h3>';

        if ($group_by_category) {
            $html .= $this->generate_grouped_cookie_list($cookies, array('show_description' => true, 'table_style' => 'default'));
        } else {
            $html .= $this->generate_flat_cookie_list(
                $cookies,
                array('show_description' => true, 'table_style' => 'default')
            );
        }

        $html .= '</div>';

        return $html;
    }

    /**
     * Generate grouped cookie list (by category)
     */
    private function generate_grouped_cookie_list($cookies, $atts = array('show_description' => true, 'table_style' => 'default'))
    {
        $grouped = array();

        foreach ($cookies as $cookie) {
            $grouped[$cookie->category][] = $cookie;
        }

        $category_names = array(
            'necessary' => __('Necessary Cookies', 'cookie-manager'),
            'functional' => __('Functional Cookies', 'cookie-manager'),
            'analytics' => __('Analytics Cookies', 'cookie-manager'),
            'marketing' => __('Marketing Cookies', 'cookie-manager'),
            'other' => __('Other Cookies', 'cookie-manager')
        );

        $output = '';

        foreach ($grouped as $category => $category_cookies) {
            $category_name = isset($category_names[$category]) ? $category_names[$category] : ucfirst($category);

            $output .= '<div class="cm-cookie-category">';
            $output .= '<h3 class="cm-category-title cm-category-' . esc_attr($category) . '">';
            $output .= esc_html($category_name);
            $output .= ' <span class="cm-category-count">(' . count($category_cookies) . ')</span>';
            $output .= '</h3>';

            $output .= self::render_cookie_list($category_cookies, $atts);
            $output .= '</div>';
        }

        return $output;
    }


    /**
     * Render cookie list based on style
     */
    private function render_cookie_list($cookies, $atts)
    {
        switch ($atts['style']) {
            case 'cards':
                return $this->render_cookie_cards($cookies, $atts);
            case 'list':
                return $this->render_cookie_simple_list($cookies, $atts);
            case 'table':
            default:
                return $this->render_cookie_table($cookies, $atts);
        }
    }


    /**
     * Render cookies as a table
     */
    private function render_cookie_table($cookies, $atts)
    {
        $output = '<table class="cm-cookies-table">';
        $output .= '<thead>';
        $output .= '<tr>';
        $output .= '<th>' . __('Cookie Name', 'cookie-manager') . '</th>';
        if ($atts['show_description'] === 'true') {
            $output .= '<th>' . __('Description', 'cookie-manager') . '</th>';
        }
        $output .= '<th>' . __('Category', 'cookie-manager') . '</th>';
        $output .= '</tr>';
        $output .= '</thead>';
        $output .= '<tbody>';

        foreach ($cookies as $cookie) {
            $output .= '<tr>';
            $output .= '<td class="cm-cookie-name"><code>' . esc_html($cookie->name) . '</code></td>';
            if ($atts['show_description'] === 'true') {
                $output .= '<td class="cm-cookie-description">' . esc_html($cookie->description) . '</td>';
            }
            $output .= '<td class="cm-cookie-category">';
            $output .= '<span class="cm-category-badge cm-category-' . esc_attr($cookie->category) . '">';
            $output .= esc_html(ucfirst($cookie->category));
            $output .= '</span>';
            $output .= '</td>';
            $output .= '</tr>';
        }

        $output .= '</tbody>';
        $output .= '</table>';

        return $output;
    }

    /**
     * Render cookies as cards
     */
    private function render_cookie_cards($cookies, $atts)
    {
        $output = '<div class="cm-cookies-grid">';

        foreach ($cookies as $cookie) {
            $output .= '<div class="cm-cookie-card cm-category-' . esc_attr($cookie->category) . '">';
            $output .= '<div class="cm-cookie-card-header">';
            $output .= '<h4 class="cm-cookie-name"><code>' . esc_html($cookie->name) . '</code></h4>';
            $output .= '<span class="cm-category-badge cm-category-' . esc_attr($cookie->category) . '">';
            $output .= esc_html(ucfirst($cookie->category));
            $output .= '</span>';
            $output .= '</div>';

            if ($atts['show_description'] === 'true') {
                $output .= '<div class="cm-cookie-card-body">';
                $output .= '<p class="cm-cookie-description">' . esc_html($cookie->description) . '</p>';
                $output .= '</div>';
            }

            $output .= '</div>';
        }

        $output .= '</div>';

        return $output;
    }

    /**
     * Render cookies as simple list
     */
    private function render_cookie_simple_list($cookies, $atts)
    {
        $output = '<ul class="cm-cookies-list">';

        foreach ($cookies as $cookie) {
            $output .= '<li class="cm-cookie-item">';
            $output .= '<div class="cm-cookie-header">';
            $output .= '<code class="cm-cookie-name">' . esc_html($cookie->name) . '</code>';
            $output .= '<span class="cm-category-badge cm-category-' . esc_attr($cookie->category) . '">';
            $output .= esc_html(ucfirst($cookie->category));
            $output .= '</span>';
            $output .= '</div>';

            if ($atts['show_description'] === 'true') {
                $output .= '<p class="cm-cookie-description">' . esc_html($cookie->description) . '</p>';
            }

            $output .= '</li>';
        }

        $output .= '</ul>';

        return $output;
    }

    /**
     * Generate flat cookie list (no grouping)
     */
    private function generate_flat_cookie_list($cookies, $show_descriptions = true, $table_style = 'default')
    {
        return $this->generate_cookie_table($cookies, $show_descriptions, $table_style);
    }

    /**
     * Generate cookie table HTML
     */
    private function generate_cookie_table($cookies, $show_descriptions = true, $table_style = 'default')
    {
        $html = '<div class="cm-cookie-table-wrapper">';
        $html .= '<table class="cm-cookie-table cm-table-style-' . esc_attr($table_style) . '">';

        // Table header
        $html .= '<thead>';
        $html .= '<tr>';
        $html .= '<th>' . __('Cookie Name', 'cookie-manager') . '</th>';
        $html .= '<th>' . __('Purpose', 'cookie-manager') . '</th>';
        $html .= '<th>' . __('Duration', 'cookie-manager') . '</th>';
        $html .= '<th>' . __('Type', 'cookie-manager') . '</th>';
        $html .= '</tr>';
        $html .= '</thead>';

        // Table body
        $html .= '<tbody>';

        foreach ($cookies as $cookie) {
            $html .= '<tr>';

            // Cookie name
            $html .= '<td class="cm-cookie-name">';
            $html .= '<strong>' . esc_html($cookie['name'] ?? __('Unknown', 'cookie-manager')) . '</strong>';
            if (!empty($cookie['domain'])) {
                $html .= '<br><small class="cm-cookie-domain">' . esc_html($cookie['domain']) . '</small>';
            }
            $html .= '</td>';

            // Purpose/Description
            $html .= '<td class="cm-cookie-purpose">';
            if ($show_descriptions && !empty($cookie['description'])) {
                $html .= esc_html($cookie['description']);
            } else {
                $html .= esc_html($cookie['purpose'] ?? __('Not specified', 'cookie-manager'));
            }
            $html .= '</td>';

            // Duration
            $html .= '<td class="cm-cookie-duration">';
            $html .= esc_html(self::format_cookie_duration($cookie['duration'] ?? ''));
            $html .= '</td>';

            // Type
            $html .= '<td class="cm-cookie-type">';
            $type = $cookie['type'] ?? 'http';
            $type_labels = array(
                'http' => __('HTTP Cookie', 'cookie-manager'),
                'local_storage' => __('Local Storage', 'cookie-manager'),
                'session_storage' => __('Session Storage', 'cookie-manager'),
                'pixel' => __('Tracking Pixel', 'cookie-manager')
            );
            $html .= esc_html($type_labels[$type] ?? ucfirst($type));
            $html .= '</td>';

            $html .= '</tr>';
        }

        $html .= '</tbody>';
        $html .= '</table>';
        $html .= '</div>';

        return $html;
    }

    /**
     * Format cookie duration for display
     */
    private function format_cookie_duration($duration)
    {
        if (empty($duration)) {
            return __('Not specified', 'cookie-manager');
        }

        // Handle different duration formats
        if (is_numeric($duration)) {
            // Assume seconds
            $seconds = intval($duration);
            if ($seconds < 60) {
                return sprintf(__('%d seconds', 'cookie-manager'), $seconds);
            } elseif ($seconds < 3600) {
                return sprintf(__('%d minutes', 'cookie-manager'), round($seconds / 60));
            } elseif ($seconds < 86400) {
                return sprintf(__('%d hours', 'cookie-manager'), round($seconds / 3600));
            } elseif ($seconds < 2592000) {
                return sprintf(__('%d days', 'cookie-manager'), round($seconds / 86400));
            } elseif ($seconds < 31536000) {
                return sprintf(__('%d months', 'cookie-manager'), round($seconds / 2592000));
            } else {
                return sprintf(__('%d years', 'cookie-manager'), round($seconds / 31536000));
            }
        }

        // Handle string formats
        $duration = strtolower($duration);

        if ($duration === 'session') {
            return __('Session (until browser is closed)', 'cookie-manager');
        }

        if ($duration === 'persistent') {
            return __('Persistent', 'cookie-manager');
        }

        // Try to parse common formats
        if (preg_match('/(\d+)\s*(day|days|d)/i', $duration, $matches)) {
            return sprintf(__('%d days', 'cookie-manager'), intval($matches[1]));
        }

        if (preg_match('/(\d+)\s*(month|months|m)/i', $duration, $matches)) {
            return sprintf(__('%d months', 'cookie-manager'), intval($matches[1]));
        }

        if (preg_match('/(\d+)\s*(year|years|y)/i', $duration, $matches)) {
            return sprintf(__('%d years', 'cookie-manager'), intval($matches[1]));
        }

        // Return as-is if we can't parse it
        return esc_html($duration);
    }


    /**
     * AJAX: Export policy
     */
    public function exportPolicy()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            $settings = get_option('cm_settings', array());
            $policy_content = $settings['cookie_policy'] ?? '';

            // Get cookies data safely
            $cookies_data = array();
            if ($this->policy) {
                $cookies_data = $this->policy->getCookiesData();
            }

            $export_data = array(
                'content' => $policy_content,
                'settings' => array(
                    'show_cookie_list' => $settings['show_cookie_list'] ?? true,
                    'cookie_list_position' => $settings['cookie_list_position'] ?? 'bottom',
                    'group_by_category' => $settings['group_by_category'] ?? true,
                    'policy_page_template' => $settings['policy_page_template'] ?? 'default'
                ),
                'cookies' => $cookies_data,
                'exported_at' => current_time('mysql'),
                'plugin_version' => defined('CM_VERSION') ? CM_VERSION : '1.0.0',
                'site_url' => get_site_url()
            );

            wp_send_json_success(array(
                'data' => $export_data,
                'filename' => 'cookie-policy-' . date('Y-m-d-H-i-s') . '.json'
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Export policy error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to export policy.', 'cookie-manager')
            ));
        }
    }

    /**
     * AJAX: Import policy
     */
    public function importPolicy()
    {
        check_ajax_referer('cm_policy_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(array(
                'message' => __('You do not have sufficient permissions.', 'cookie-manager')
            ));
        }

        try {
            $import_data = json_decode(stripslashes($_POST['import_data'] ?? ''), true);

            if (json_last_error() !== JSON_ERROR_NONE) {
                wp_send_json_error(array(
                    'message' => __('Invalid JSON data.', 'cookie-manager')
                ));
            }

            if (!isset($import_data['content']) && !isset($import_data['settings'])) {
                wp_send_json_error(array(
                    'message' => __('No valid policy data found.', 'cookie-manager')
                ));
            }

            $settings = get_option('cm_settings', array());
            $updated_count = 0;

            // Import content
            if (isset($import_data['content'])) {
                $settings['cookie_policy'] = wp_kses_post($import_data['content']);
                $updated_count++;
            }

            // Import settings
            if (isset($import_data['settings']) && is_array($import_data['settings'])) {
                $validated_settings = $this->validateImportedSettings($import_data['settings']);
                foreach ($validated_settings as $key => $value) {
                    $settings[$key] = $value;
                }
                if (!empty($validated_settings)) {
                    $updated_count++;
                }
            }

            // Update settings
            $result = update_option('cm_settings', $settings);

            if ($result !== false) {
                // Check if policy instance exists before calling method
                if ($this->policy) {
                    $this->policy->updatePolicyTimestamp();
                }

                wp_send_json_success(array(
                    'message' => sprintf(__('Policy imported successfully. %d items updated.', 'cookie-manager'), $updated_count),
                    'updated_count' => $updated_count
                ));
            } else {
                wp_send_json_error(array(
                    'message' => __('Failed to import policy.', 'cookie-manager')
                ));
            }
        } catch (Exception $e) {
            error_log('Cookie Manager: Import policy error - ' . $e->getMessage());
            wp_send_json_error(array(
                'message' => __('Failed to import policy.', 'cookie-manager')
            ));
        }
    }

    /**
     * Validate imported settings
     */
    private function validateImportedSettings($settings)
    {
        $valid_settings = array();
        $allowed_keys = array(
            'show_cookie_list',
            'cookie_list_position',
            'group_by_category',
            'policy_page_template'
        );

        foreach ($allowed_keys as $key) {
            if (isset($settings[$key])) {
                switch ($key) {
                    case 'show_cookie_list':
                    case 'group_by_category':
                        $valid_settings[$key] = (bool) $settings[$key];
                        break;
                    case 'cookie_list_position':
                        $allowed_positions = array('top', 'bottom', 'shortcode');
                        if (in_array($settings[$key], $allowed_positions)) {
                            $valid_settings[$key] = sanitize_text_field($settings[$key]);
                        }
                        break;
                    case 'policy_page_template':
                        $allowed_templates = array('default', 'full-width', 'sidebar');
                        if (in_array($settings[$key], $allowed_templates)) {
                            $valid_settings[$key] = sanitize_text_field($settings[$key]);
                        }
                        break;
                }
            }
        }

        return $valid_settings;
    }
}
