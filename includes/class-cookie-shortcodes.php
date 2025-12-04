<?php

/**
 * Cookie Manager - Shortcodes
 * File: includes/shortcodes.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Cookie Manager Shortcodes Class
 */
class Cookie_Shortcodes
{

    /**
     * Initialize shortcodes
     */
    public static function init()
    {
        add_shortcode('cm_cookie_list', array(__CLASS__, 'cookie_list_shortcode'));
        add_shortcode('cm_consent_button', array(__CLASS__, 'consent_button_shortcode'));
        add_shortcode('cm_last_updated', array(__CLASS__, 'last_updated_shortcode'));
        add_shortcode('cm_consent_status', array(__CLASS__, 'consent_status_shortcode'));
    }

    /**
     * Cookie List Shortcode
     * Usage: [cm_cookie_list] or [cm_cookie_list category="analytics"]
     */
    public static function cookie_list_shortcode($atts)
    {
        $atts = shortcode_atts(array(
            'category' => '',
            'show_description' => 'true',
            'group_by_category' => 'true',
            'style' => 'table' // table, list, cards
        ), $atts);

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        // Build query
        $where_clause = "WHERE display = 1";
        if (!empty($atts['category'])) {
            $where_clause .= $wpdb->prepare(" AND category = %s", $atts['category']);
        }

        $cookies = $wpdb->get_results("SELECT * FROM $table_name $where_clause ORDER BY category, name");

        // Sample data for visual purposes
        if (empty($cookies)) {
            $cookies = array(
                (object) array(
                    'id' => 1,
                    'name' => 'wordpress_logged_in',
                    'description' => 'Used to check whether the current visitor is a logged in WordPress user.',
                    'category' => 'necessary'
                ),
                (object) array(
                    'id' => 2,
                    'name' => 'PHPSESSID',
                    'description' => 'Preserves user session state across page requests.',
                    'category' => 'necessary'
                ),
                (object) array(
                    'id' => 3,
                    'name' => '_ga',
                    'description' => 'Used by Google Analytics to distinguish users.',
                    'category' => 'analytics'
                ),
                (object) array(
                    'id' => 4,
                    'name' => '_gid',
                    'description' => 'Used by Google Analytics to distinguish users.',
                    'category' => 'analytics'
                ),
                (object) array(
                    'id' => 5,
                    'name' => 'fbp',
                    'description' => 'Used by Facebook to deliver advertisements and measure their effectiveness.',
                    'category' => 'marketing'
                ),
                (object) array(
                    'id' => 6,
                    'name' => 'wp-settings-1',
                    'description' => 'Used to persist a user\'s wp-admin configuration.',
                    'category' => 'functional'
                )
            );
        }

        if (empty($cookies)) {
            return '<p class="cm-no-cookies">' . __('No cookies found.', 'cookie-manager') . '</p>';
        }

        $output = '<div class="cm-cookie-list cm-cookie-list-' . esc_attr($atts['style']) . '">';

        if ($atts['group_by_category'] === 'true' && empty($atts['category'])) {
            $output .= self::render_grouped_cookies($cookies, $atts);
        } else {
            $output .= self::render_cookie_list($cookies, $atts);
        }

        $output .= '</div>';

        // Add styles
        $output .= self::get_cookie_list_styles();

        return $output;
    }

    /**
     * Render grouped cookies by category
     */
    private static function render_grouped_cookies($cookies, $atts)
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
    private static function render_cookie_list($cookies, $atts)
    {
        switch ($atts['style']) {
            case 'cards':
                return self::render_cookie_cards($cookies, $atts);
            case 'list':
                return self::render_cookie_simple_list($cookies, $atts);
            case 'table':
            default:
                return self::render_cookie_table($cookies, $atts);
        }
    }

    /**
     * Render cookies as a table
     */
    private static function render_cookie_table($cookies, $atts)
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
    private static function render_cookie_cards($cookies, $atts)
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
    private static function render_cookie_simple_list($cookies, $atts)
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
     * Consent Button Shortcode
     * Usage: [cm_consent_button] or [cm_consent_button text="Manage Cookies"]
     */
    public static function consent_button_shortcode($atts)
    {
        $atts = shortcode_atts(array(
            'text' => __('Manage Cookie Preferences', 'cookie-manager'),
            'class' => 'cm-consent-button',
            'style' => 'button' // button, link
        ), $atts);

        $settings = get_option('cm_settings', array());


        $opacity = str_replace($settings['primary_color'], '#', "#66");

        $button_class = 'cm-consent-trigger ' . esc_attr($atts['class']);

        if ($atts['style'] === 'link') {
            $button_class .= ' cm-consent-link';
        } else {
            $button_class .= ' cm-consent-btn';
        }

        $output = '<button type="button" style="--primary-color:' . $settings['primary_color'] . '; --primary-color--o:' . $settings['primary_color'] . '66;  --secondary-color:' . $settings['secondary_color'] . '; " class="' . $button_class . '" onclick="CookieManager.showPreferences()">';
        $output .= esc_html($atts['text']);
        $output .= '</button>';

        return $output;
    }

    /**
     * Last Updated Shortcode
     * Usage: [cm_last_updated] or [cm_last_updated format="F j, Y"]
     */
    public static function last_updated_shortcode($atts)
    {
        $atts = shortcode_atts(array(
            'format' => 'F j, Y',
            'prefix' => __('Last updated:', 'cookie-manager')
        ), $atts);

        $settings = get_option('cm_settings', array());
        $last_updated = $settings['policy_last_updated'] ?? current_time('timestamp');

        if (is_string($last_updated)) {
            $last_updated = strtotime($last_updated);
        }

        $formatted_date = date($atts['format'], $last_updated);

        $output = '<span class="cm-last-updated">';
        if (!empty($atts['prefix'])) {
            $output .= esc_html($atts['prefix']) . ' ';
        }
        $output .= '<time datetime="' . date('Y-m-d', $last_updated) . '">';
        $output .= esc_html($formatted_date);
        $output .= '</time>';
        $output .= '</span>';

        return $output;
    }

    /**
     * Consent Status Shortcode
     * Usage: [cm_consent_status] or [cm_consent_status category="analytics"]
     */
    public static function consent_status_shortcode($atts)
    {
        $atts = shortcode_atts(array(
            'category' => '',
            'show_icon' => 'true',
            'allowed_text' => __('Allowed', 'cookie-manager'),
            'blocked_text' => __('Blocked', 'cookie-manager')
        ), $atts);

        $output = '<div class="cm-consent-status" data-category="' . esc_attr($atts['category']) . '">';

        if ($atts['show_icon'] === 'true') {
            $output .= '<span class="cm-status-icon"></span>';
        }

        $output .= '<span class="cm-status-text"></span>';
        $output .= '</div>';

        // Add JavaScript to update status based on consent
        $output .= '<script>
        document.addEventListener("DOMContentLoaded", function() {
            const statusElement = document.querySelector("[data-category=\'' . esc_js($atts['category']) . '\']");
            if (statusElement && typeof CookieManager !== "undefined") {
                const isAllowed = CookieManager.isAllowed("' . esc_js($atts['category']) . '");
                const icon = statusElement.querySelector(".cm-status-icon");
                const text = statusElement.querySelector(".cm-status-text");
                
                if (isAllowed) {
                    statusElement.classList.add("cm-status-allowed");
                    statusElement.classList.remove("cm-status-blocked");
                    if (icon) icon.textContent = "✅";
                    if (text) text.textContent = "' . esc_js($atts['allowed_text']) . '";
                } else {
                    statusElement.classList.add("cm-status-blocked");
                    statusElement.classList.remove("cm-status-allowed");
                    if (icon) icon.textContent = "❌";
                    if (text) text.textContent = "' . esc_js($atts['blocked_text']) . '";
                }
            }
        });
        </script>';

        return $output;
    }

    /**
     * Get cookie list styles
     */
    private static function get_cookie_list_styles()
    {
        return '<style>
        .cm-cookie-list {
            margin: 20px 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        
        .cm-cookie-category {
            margin-bottom: 30px;
        }
        
        .cm-category-title {
            color: #1d2327;
            border-bottom: 2px solid #dcdcde;
            padding-bottom: 10px;
            margin-bottom: 15px;
        }
        

        
        /* Table Style */
        .cm-cookies-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        
        .cm-cookies-table th,
        .cm-cookies-table td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #dcdcde;
        }
        
        .cm-cookies-table th {
            background: #f6f7f7;
            font-weight: 600;
            color: #1d2327;
        }
        
        .cm-cookie-name code {
            background: #f1f1f1;
            padding: 3px 6px;
            border-radius: 3px;
            font-size: 13px;
        }
        
        /* Cards Style */
        .cm-cookies-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 20px;
        }
        
        .cm-cookie-card {
            border: 1px solid #dcdcde;
            border-radius: 8px;
            padding: 20px;
            background: #fff;
        }
        
        .cm-cookie-card-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 10px;
        }
        
        .cm-cookie-card h4 {
            margin: 0 10px 0 0;
            flex: 1;
        }
        
        .cm-cookie-card-body p {
            margin: 0;
            color: #646970;
            font-size: 14px;
        }
        
        /* List Style */
        .cm-cookies-list {
            list-style: none;
            padding: 0;
            margin: 0;
        }
        
        .cm-cookie-item {
            padding: 15px;
            border-bottom: 1px solid #dcdcde;
        }
        
        .cm-cookie-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
        }
        
        .cm-cookie-description {
            margin: 0;
            color: #646970;
            font-size: 14px;
        }
        
        /* Category Badges */
        .cm-category-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
   
        
        /* Consent Button */
        .cm-consent-btn {
            color: #fff;
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
            transition: background 0.2s ease;
            background: var(--primary-color);
        }
        
        .cm-consent-btn:hover {
   background: var(--primary-color--o);
        }
        
        .cm-consent-link {
            background: none;
            color: #000000;
            border: none;
            padding: 0;
            text-decoration: underline;
            cursor: pointer;
            font-size: 14px;
        }
        
        .cm-consent-link:hover {
            color: #005a87;
            text-decoration: none;
        }
        
        /* Consent Status */
        .cm-consent-status {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 14px;
        }
        
        .cm-status-allowed {
            color: #00a32a;
        }
        
        .cm-status-blocked {
            color: #d63638;
        }
        
        /* Responsive */
        @media (max-width: 768px) {
            .cm-cookies-table {
                font-size: 14px;
            }
            
            .cm-cookies-table th,
            .cm-cookies-table td {
                padding: 8px;
            }
            
            .cm-cookies-grid {
                grid-template-columns: 1fr;
            }
            
            .cm-cookie-header {
                flex-direction: column;
                align-items: flex-start;
                gap: 5px;
            }
        }
        </style>';
    }
}

// Initialize shortcodes
Cookie_Shortcodes::init();
