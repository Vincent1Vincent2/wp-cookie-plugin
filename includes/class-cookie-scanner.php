<?php

/**
 * Advanced Cookie Scanner Class
 * 
 * Handles automated cookie detection, categorization, and third-party service identification
 * for the WordPress Cookie Manager plugin.
 * 
 * @package CookieManager
 * @version 1.0.0
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

class Cookie_Scanner
{
    /**
     * Database table names
     */
    private $cookies_table;
    private $consent_table;

    /**
     * Scanning configuration
     */
    private $scan_config = [
        'max_pages' => 50,
        'timeout' => 30,
        'user_agent' => 'Cookie Manager Scanner/1.0',
        'concurrent_requests' => 3,
        'max_scan_time' => 120 // Maximum scan time in seconds
    ];

    /**
     * Current scan tracking
     */
    private $current_scan_id = null;
    private $scan_steps = [
        ['name' => 'Initializing scanner', 'progress' => 5],
        ['name' => 'Analyzing current page', 'progress' => 15],
        ['name' => 'Detecting browser cookies', 'progress' => 25],
        ['name' => 'Identifying third-party scripts', 'progress' => 40],
        ['name' => 'Scanning additional pages', 'progress' => 60],
        ['name' => 'Processing results', 'progress' => 80],
        ['name' => 'Finalizing scan', 'progress' => 95],
    ];

    /**
     * Known third-party services and their cookie patterns
     */
    private $known_services = [
        'google_analytics' => [
            'name' => 'Google Analytics',
            'category' => 'analytics',
            'patterns' => ['_ga', '_gid', '_gat', '__utma', '__utmb', '__utmc', '__utmt', '__utmz'],
            'domains' => ['google-analytics.com', 'googletagmanager.com'],
            'scripts' => ['ga.js', 'analytics.js', 'gtag/js', 'gtm.js']
        ],
        'google_ads' => [
            'name' => 'Google Ads',
            'category' => 'marketing',
            'patterns' => ['_gcl_au', '_gcl_aw', '_gcl_dc', 'IDE', 'DSID'],
            'domains' => ['doubleclick.net', 'googleadservices.com'],
            'scripts' => ['conversion.js', 'adnxs.com']
        ],
        'facebook' => [
            'name' => 'Facebook Pixel',
            'category' => 'marketing',
            'patterns' => ['_fbp', '_fbc', 'fr', 'sb', 'datr'],
            'domains' => ['facebook.com', 'connect.facebook.net'],
            'scripts' => ['fbevents.js', 'all.js']
        ],
        'youtube' => [
            'name' => 'YouTube',
            'category' => 'functional',
            'patterns' => ['VISITOR_INFO1_LIVE', 'YSC', 'PREF', 'CONSENT'],
            'domains' => ['youtube.com', 'youtube-nocookie.com'],
            'scripts' => ['youtube.com/iframe_api']
        ],
        'hotjar' => [
            'name' => 'Hotjar',
            'category' => 'analytics',
            'patterns' => ['_hjid', '_hjFirstSeen', '_hjIncludedInPageviewSample', '_hjSessionUser_'],
            'domains' => ['hotjar.com', 'hotjar.io'],
            'scripts' => ['static.hotjar.com']
        ],
        'wordpress' => [
            'name' => 'WordPress',
            'category' => 'necessary',
            'patterns' => ['wordpress_logged_in_', 'wordpress_sec_', 'wp-settings-', 'wordpress_test_cookie'],
            'domains' => [],
            'scripts' => []
        ]
    ];

    /**
     * Cookie categories for auto-classification
     */
    private $cookie_categories = [
        'necessary' => [
            'keywords' => ['session', 'login', 'csrf', 'security', 'auth', 'wordpress', 'phpsessid'],
            'patterns' => ['/^(session|login|auth|csrf|security|wp-)/i', '/phpsessid/i']
        ],
        'functional' => [
            'keywords' => ['preference', 'settings', 'language', 'currency', 'theme', 'layout'],
            'patterns' => ['/^(pref|setting|lang|currency|theme)/i']
        ],
        'analytics' => [
            'keywords' => ['analytics', 'tracking', 'stats', 'visitor', 'pageview'],
            'patterns' => ['/^(_ga|_gid|_gat|__utm|_hjid)/i']
        ],
        'marketing' => [
            'keywords' => ['ads', 'marketing', 'conversion', 'retargeting', 'affiliate'],
            'patterns' => ['/^(_fbp|_fbc|_gcl)/i']
        ]
    ];

    public function __construct()
    {
        global $wpdb;

        $this->cookies_table = $wpdb->prefix . 'cm_cookies';
        $this->consent_table = $wpdb->prefix . 'cm_consent_log';

        // Register scheduled events
        add_action('cm_scheduled_scan', [$this, 'scheduled_scan']);

        // Ensure tables exist
        add_action('init', [$this, 'maybe_create_tables']);
    }

    /**
     * Maybe create database tables if they don't exist
     */
    public function maybe_create_tables()
    {
        global $wpdb;

        $table_exists = $wpdb->get_var("SHOW TABLES LIKE '{$this->cookies_table}'") === $this->cookies_table;
        if (!$table_exists) {
            $this->create_cookies_table();
        } else {
            $this->maybe_update_cookies_table();
        }
    }

    /**
     * Start cookie scanning process with scan ID tracking
     */
    public function startScan($scan_type = 'full', $specific_pages = [], $scan_id = null)
    {
        error_log('Cookie Manager: Starting scan - Type: ' . $scan_type . ', Scan ID: ' . $scan_id);

        // Generate scan ID if not provided
        if (!$scan_id) {
            $scan_id = 'scan_' . time() . '_' . wp_generate_password(8, false);
        }

        $this->current_scan_id = $scan_id;
        $start_time = time();

        // Set initial scan status
        $this->updateScanStatus($scan_id, [
            'status' => 'running',
            'scan_id' => $scan_id,
            'current_step' => 0,
            'progress' => 5,
            'current_page' => '',
            'found_cookies' => 0,
            'start_time' => $start_time,
            'scan_type' => $scan_type
        ]);

        try {
            // Step 1: Initialize scanner
            $this->updateScanProgress($scan_id, 0, 'Initializing scanner...');

            // Step 2: Detect immediate cookies
            $this->updateScanProgress($scan_id, 1, 'Analyzing current page...');
            $immediate_cookies = $this->detect_immediate_cookies();

            // Step 3: Get pages to scan
            $this->updateScanProgress($scan_id, 2, 'Detecting browser cookies...');
            $pages_to_scan = $this->get_pages_to_scan($scan_type, $specific_pages);
            $total_pages = count($pages_to_scan);

            error_log('Cookie Manager: Found ' . $total_pages . ' pages to scan');

            $found_cookies = $immediate_cookies;
            $processed_pages = 0;

            // Step 4: Scan pages
            $this->updateScanProgress($scan_id, 3, 'Identifying third-party scripts...');

            foreach ($pages_to_scan as $page_url) {
                // Check if scan should continue
                if (time() - $start_time > $this->scan_config['max_scan_time']) {
                    error_log('Cookie Manager: Scan timeout reached');
                    break;
                }

                // Check if scan was stopped
                $current_status = $this->getScanStatus($scan_id);
                if ($current_status && isset($current_status['status']) && $current_status['status'] === 'stopped') {
                    error_log('Cookie Manager: Scan stopped by user');
                    break;
                }

                $processed_pages++;

                // Update progress for individual pages
                $page_progress = 40 + (($processed_pages / $total_pages) * 35); // 40-75% range
                $this->updateScanStatus($scan_id, [
                    'status' => 'running',
                    'current_step' => 4,
                    'progress' => $page_progress,
                    'current_page' => $page_url,
                    'found_cookies' => count($found_cookies),
                    'pages_processed' => $processed_pages,
                    'total_pages' => $total_pages
                ]);

                $page_cookies = $this->scan_page($page_url);
                $found_cookies = array_merge($found_cookies, $page_cookies);

                // Brief pause to prevent overwhelming the server
                usleep(100000); // 0.1 second
            }

            // Step 5: Process results
            $this->updateScanProgress($scan_id, 5, 'Processing results...');
            $processed_cookies = $this->process_found_cookies($found_cookies);

            // Step 6: Finalize
            $this->updateScanProgress($scan_id, 6, 'Finalizing scan...');

            // Save scan results
            update_option('cm_scan_results_' . $scan_id, $processed_cookies);
            update_option('cm_last_scan_results', $processed_cookies);

            // Mark scan as complete
            $this->updateScanStatus($scan_id, [
                'status' => 'complete',
                'progress' => 100,
                'current_page' => '',
                'found_cookies' => count($processed_cookies),
                'processed_cookies' => $processed_cookies,
                'completed_at' => current_time('mysql'),
                'total_pages' => $total_pages,
                'pages_processed' => $processed_pages
            ]);

            error_log('Cookie Manager: Scan completed successfully. Found ' . count($processed_cookies) . ' cookies');

            return [
                'scan_id' => $scan_id,
                'total_pages' => $total_pages,
                'pages_processed' => $processed_pages,
                'found_cookies' => count($processed_cookies),
                'new_cookies' => array_filter($processed_cookies, function ($cookie) {
                    return $cookie['is_new'] ?? false;
                }),
                'immediate_cookies' => count($immediate_cookies)
            ];
        } catch (Exception $e) {
            error_log('Cookie Manager: Scan failed - ' . $e->getMessage());

            // Mark scan as failed
            $this->updateScanStatus($scan_id, [
                'status' => 'error',
                'error_message' => $e->getMessage(),
                'failed_at' => current_time('mysql')
            ]);

            throw $e;
        }
    }

    /**
     * Update scan progress with step tracking
     */
    private function updateScanProgress($scan_id, $step_index, $details = '')
    {
        if (!isset($this->scan_steps[$step_index])) {
            return;
        }

        $step = $this->scan_steps[$step_index];

        $status_data = [
            'current_step' => $step_index,
            'progress' => $step['progress'],
            'step_name' => $step['name']
        ];

        if ($details) {
            $status_data['details'] = $details;
        }

        $this->updateScanStatus($scan_id, $status_data);
    }

    /**
     * Update scan status in transient
     */
    private function updateScanStatus($scan_id, $status_data)
    {
        $current_status = get_transient('cm_scan_status_' . $scan_id) ?: [];
        $updated_status = array_merge($current_status, $status_data);
        $updated_status['last_updated'] = current_time('mysql');

        set_transient('cm_scan_status_' . $scan_id, $updated_status, HOUR_IN_SECONDS);
    }

    /**
     * Get scan status
     */
    public function getScanStatus($scan_id)
    {
        return get_transient('cm_scan_status_' . $scan_id);
    }

    /**
     * AJAX compatible method for immediate cookie detection
     */
    public function ajax_scan_cookies()
    {
        error_log('Cookie Manager: Starting immediate cookie detection');
        return $this->detect_immediate_cookies();
    }

    /**
     * Detect immediate cookies from current request
     */
    public function detect_immediate_cookies()
    {
        global $wpdb;

        $found_cookies = [];

        // 1. Check $_COOKIE superglobal
        if (!empty($_COOKIE)) {
            foreach ($_COOKIE as $name => $value) {
                $found_cookies[] = [
                    'name' => $name,
                    'value' => $value,
                    'domain' => $_SERVER['HTTP_HOST'] ?? '',
                    'path' => '/',
                    'detection_method' => 'server_cookie',
                    'found_on' => home_url($_SERVER['REQUEST_URI'] ?? '/'),
                    'timestamp' => current_time('mysql')
                ];
            }
        }

        // 2. Check common WordPress cookies
        $wp_cookies = [
            'wordpress_logged_in_' . COOKIEHASH,
            'wordpress_sec_' . COOKIEHASH,
            'wp-settings-' . get_current_user_id(),
            'wp-settings-time-' . get_current_user_id()
        ];

        foreach ($wp_cookies as $cookie_pattern) {
            foreach ($_COOKIE as $name => $value) {
                if (strpos($name, str_replace(COOKIEHASH, '', $cookie_pattern)) !== false) {
                    $found_cookies[] = [
                        'name' => $name,
                        'value' => $value,
                        'domain' => $_SERVER['HTTP_HOST'] ?? '',
                        'path' => '/',
                        'detection_method' => 'wordpress_cookie',
                        'category' => 'necessary',
                        'found_on' => home_url($_SERVER['REQUEST_URI'] ?? '/'),
                        'timestamp' => current_time('mysql')
                    ];
                }
            }
        }

        // 3. Process and save immediate cookies
        if (!empty($found_cookies)) {
            $this->process_found_cookies($found_cookies);
        }

        return $found_cookies;
    }

    /**
     * Get list of pages to scan
     */
    private function get_pages_to_scan($scan_type, $specific_pages = [])
    {
        if (!empty($specific_pages)) {
            return $specific_pages;
        }

        $pages = [home_url('/')];

        switch ($scan_type) {
            case 'homepage':
                return $pages;

            case 'current':
                return [home_url($_SERVER['REQUEST_URI'] ?? '/')];

            case 'common':
                // Add common pages
                $common_pages = [
                    get_permalink(get_option('page_for_posts')),
                    get_privacy_policy_url(),
                    home_url('/contact/'),
                    home_url('/about/'),
                    home_url('/shop/') // For WooCommerce
                ];
                $pages = array_merge($pages, array_filter($common_pages));
                break;

            case 'full':
            default:
                // Get all published pages and posts
                $posts = get_posts([
                    'post_type' => ['page', 'post', 'product'],
                    'post_status' => 'publish',
                    'numberposts' => $this->scan_config['max_pages'] - 1,
                    'fields' => 'ids'
                ]);

                foreach ($posts as $post_id) {
                    $pages[] = get_permalink($post_id);
                }
                break;
        }

        return array_unique(array_filter($pages));
    }

    /**
     * Scan a single page for cookies
     */
    private function scan_page($url)
    {
        $found_cookies = [];

        // Get page content
        $response = wp_remote_get($url, [
            'timeout'     => $this->scan_config['timeout'],
            'user-agent'  => $this->scan_config['user_agent'],
            'cookies'     => [], // Start with no cookies
            'sslverify'   => false // For local development
        ]);

        if (is_wp_error($response)) {
            error_log('Cookie Manager: Failed to scan page: ' . $url . ' - ' . $response->get_error_message());
            return $found_cookies;
        }

        $body = wp_remote_retrieve_body($response);
        $headers = wp_remote_retrieve_headers($response);

        // 1. Extract cookies from HTTP headers
        if (isset($headers['set-cookie'])) {
            $cookies = is_array($headers['set-cookie']) ? $headers['set-cookie'] : [$headers['set-cookie']];
            foreach ($cookies as $cookie_header) {
                $cookie_data = $this->parse_cookie_header($cookie_header);
                if ($cookie_data) {
                    $cookie_data['found_on'] = $url;
                    $cookie_data['detection_method'] = 'http_header';
                    $found_cookies[] = $cookie_data;
                }
            }
        }

        // 2. Scan for JavaScript-set cookies
        $js_cookies = $this->scan_javascript_cookies($body, $url);
        $found_cookies = array_merge($found_cookies, $js_cookies);

        // 3. Scan for third-party scripts
        $third_party_cookies = $this->scan_third_party_scripts($body, $url);
        $found_cookies = array_merge($found_cookies, $third_party_cookies);

        // 4. Scan for localStorage/sessionStorage usage
        $storage_items = $this->scan_web_storage($body, $url);
        $found_cookies = array_merge($found_cookies, $storage_items);

        // Categorize cookies
        $this->categorize_cookies($found_cookies);

        return $found_cookies;
    }

    /**
     * Parse Set-Cookie header
     */
    private function parse_cookie_header($header)
    {
        $parts = explode(';', $header);
        $cookie_part = trim(array_shift($parts));

        if (strpos($cookie_part, '=') === false) {
            return null;
        }

        list($name, $value) = explode('=', $cookie_part, 2);

        $cookie = [
            'name' => trim($name),
            'value' => trim($value),
            'domain' => '',
            'path' => '/',
            'expires' => '',
            'secure' => false,
            'httponly' => false,
            'samesite' => ''
        ];

        foreach ($parts as $part) {
            $part = trim($part);
            if (stripos($part, 'domain=') === 0) {
                $cookie['domain'] = substr($part, 7);
            } elseif (stripos($part, 'path=') === 0) {
                $cookie['path'] = substr($part, 5);
            } elseif (stripos($part, 'expires=') === 0) {
                $cookie['expires'] = substr($part, 8);
            } elseif (stripos($part, 'max-age=') === 0) {
                $max_age = (int)substr($part, 8);
                $cookie['expires'] = date('D, d M Y H:i:s T', time() + $max_age);
            } elseif (strtolower($part) === 'secure') {
                $cookie['secure'] = true;
            } elseif (strtolower($part) === 'httponly') {
                $cookie['httponly'] = true;
            } elseif (stripos($part, 'samesite=') === 0) {
                $cookie['samesite'] = substr($part, 9);
            }
        }

        return $cookie;
    }

    /**
     * Scan for localStorage/sessionStorage usage
     */
    private function scan_web_storage($content, $url)
    {
        $found_items = [];
        $patterns = [
            '/localStorage\.(setItem|getItem)\(["\']([^"\']+)["\']/i',
            '/sessionStorage\.(setItem|getItem)\(["\']([^"\']+)["\']/i'
        ];

        foreach ($patterns as $pattern) {
            if (preg_match_all($pattern, $content, $matches)) {
                foreach ($matches[2] as $key) {
                    $found_items[] = [
                        'name' => $key,
                        'value' => '',
                        'domain' => parse_url($url, PHP_URL_HOST),
                        'path' => '/',
                        'expires' => 'Persistent',
                        'secure' => false,
                        'httponly' => false,
                        'samesite' => '',
                        'found_on' => $url,
                        'detection_method' => 'web_storage',
                        'storage_type' => strpos($pattern, 'localStorage') !== false ? 'local' : 'session'
                    ];
                }
            }
        }

        return $found_items;
    }

    /**
     * Scan for JavaScript-set cookies in page content
     */
    private function scan_javascript_cookies($content, $url)
    {
        $found_cookies = [];
        $patterns = [
            // Standard cookie assignments
            '/document\.cookie\s*=\s*["\']([^"\']+)["\']/i',
            '/document\.cookie\s*=\s*`([^`]+)`/i',

            // jQuery and JS cookie libraries
            '/\$\.cookie\(["\']([^"\']+)["\']/i',
            '/Cookies\.set\(["\']([^"\']+)["\']/i',
            '/js\-cookie\/dist\/js\.cookie\.js/i',

            // Common framework patterns
            '/setCookie\(["\']([^"\']+)["\']/i',
            '/cookie\.set\(["\']([^"\']+)["\']/i',

            // Server-side rendered cookies
            '/<meta[^>]+http-equiv=["\']set-cookie["\'][^>]+content=["\']([^"\']+)["\']/i'
        ];

        foreach ($patterns as $pattern) {
            if (preg_match_all($pattern, $content, $matches)) {
                foreach ($matches[1] as $cookie_string) {
                    $cookie_data = $this->parse_js_cookie_string($cookie_string);
                    if ($cookie_data) {
                        $cookie_data['found_on'] = $url;
                        $cookie_data['detection_method'] = 'javascript';
                        $found_cookies[] = $cookie_data;
                    }
                }
            }
        }

        return $found_cookies;
    }

    /**
     * Parse JavaScript cookie string
     */
    private function parse_js_cookie_string($cookie_string)
    {
        if (strpos($cookie_string, '=') === false) {
            return null;
        }

        $parts = explode(';', $cookie_string);
        $cookie_part = trim(array_shift($parts));
        list($name, $value) = explode('=', $cookie_part, 2);

        return [
            'name' => trim($name),
            'value' => trim($value),
            'domain' => '',
            'path' => '/',
            'expires' => '',
            'secure' => false,
            'httponly' => false,
            'samesite' => ''
        ];
    }

    /**
     * Scan for third-party scripts that set cookies
     */
    private function scan_third_party_scripts($content, $url)
    {
        $found_cookies = [];

        // 1. Detect script tags
        if (preg_match_all('/<script[^>]*src=["\']([^"\']+)["\']/i', $content, $matches)) {
            foreach ($matches[1] as $script_src) {
                $service = $this->identify_third_party_service($script_src);
                if ($service) {
                    foreach ($service['patterns'] as $cookie_name) {
                        $found_cookies[] = [
                            'name' => $cookie_name,
                            'value' => '',
                            'domain' => $this->extract_domain($script_src),
                            'path' => '/',
                            'expires' => '',
                            'secure' => false,
                            'httponly' => false,
                            'samesite' => '',
                            'found_on' => $url,
                            'detection_method' => 'third_party_script',
                            'service' => $service['name'],
                            'category' => $service['category'],
                            'provider' => $service['name']
                        ];
                    }
                }
            }
        }

        // 2. Detect iframes (e.g., YouTube embeds)
        if (preg_match_all('/<iframe[^>]*src=["\']([^"\']+)["\']/i', $content, $matches)) {
            foreach ($matches[1] as $iframe_src) {
                $service = $this->identify_third_party_service($iframe_src);
                if ($service) {
                    foreach ($service['patterns'] as $cookie_name) {
                        $found_cookies[] = [
                            'name' => $cookie_name,
                            'value' => '',
                            'domain' => $this->extract_domain($iframe_src),
                            'path' => '/',
                            'expires' => '',
                            'secure' => false,
                            'httponly' => false,
                            'samesite' => '',
                            'found_on' => $url,
                            'detection_method' => 'third_party_iframe',
                            'service' => $service['name'],
                            'category' => $service['category'],
                            'provider' => $service['name']
                        ];
                    }
                }
            }
        }

        return $found_cookies;
    }

    /**
     * Identify third-party service from script URL
     */
    private function identify_third_party_service($script_url)
    {
        foreach ($this->known_services as $service_key => $service_data) {
            foreach ($service_data['domains'] as $domain) {
                if (strpos($script_url, $domain) !== false) {
                    return $service_data;
                }
            }

            foreach ($service_data['scripts'] as $script_pattern) {
                if (strpos($script_url, $script_pattern) !== false) {
                    return $service_data;
                }
            }
        }

        return null;
    }

    /**
     * Process and save found cookies
     */
    public function process_found_cookies($found_cookies)
    {
        global $wpdb;

        if (empty($found_cookies)) {
            error_log('Cookie Manager: No cookies to process');
            return [];
        }

        error_log('Cookie Manager: Processing ' . count($found_cookies) . ' found cookies');

        $table_name = $wpdb->prefix . 'cm_cookies';
        $processed_cookies = [];

        // Verify table exists
        $table_exists = $wpdb->get_var("SHOW TABLES LIKE '$table_name'") === $table_name;
        if (!$table_exists) {
            error_log('Cookie Manager: Table ' . $table_name . ' does not exist - creating');
            $this->create_cookies_table();
        }

        foreach ($found_cookies as $cookie) {
            try {
                // Validate required fields
                if (empty($cookie['name'])) {
                    error_log('Cookie Manager: Skipping cookie with empty name');
                    continue;
                }

                $cookie_name = sanitize_text_field($cookie['name']);

                // Check if cookie already exists
                $existing_cookie = $wpdb->get_row($wpdb->prepare(
                    "SELECT * FROM {$table_name} WHERE name = %s",
                    $cookie_name
                ));

                // Determine if this is a third-party cookie
                $is_third_party = $this->determine_cookie_type($cookie) === 'third-party';

                // Auto-categorize cookie
                $category = $this->auto_categorize_cookie($cookie);

                // Get provider/service name
                $provider = $cookie['provider'] ?? $cookie['service'] ?? $this->identify_provider($cookie);

                // Prepare cookie data
                $cookie_data = [
                    'name' => $cookie_name,
                    'description' => $this->generate_purpose_description($cookie, null),
                    'category' => $category,
                    'purpose' => $this->generate_purpose_description($cookie, null),
                    'expiry' => $this->parse_expiry($cookie['expires'] ?? ''),
                    'type' => $is_third_party ? 'third-party' : 'first-party',
                    'domain' => sanitize_text_field($cookie['domain'] ?? ''),
                    'path' => sanitize_text_field($cookie['path'] ?? '/'),
                    'secure' => isset($cookie['secure']) ? (int)$cookie['secure'] : 0,
                    'httponly' => isset($cookie['httponly']) ? (int)$cookie['httponly'] : 0,
                    'samesite' => sanitize_text_field($cookie['samesite'] ?? ''),
                    'provider' => $provider,
                    'found_on_pages' => is_array($cookie['found_on']) ? implode(',', $cookie['found_on']) : sanitize_text_field($cookie['found_on'] ?? ''),
                    'detection_method' => sanitize_text_field($cookie['detection_method'] ?? 'unknown'),
                    'display' => 1,
                    'is_scanned' => 1,
                    'status' => 'pending',
                    'last_seen' => current_time('mysql')
                ];

                if ($existing_cookie) {
                    // Update existing cookie
                    $cookie_data['updated_at'] = current_time('mysql');

                    $result = $wpdb->update(
                        $table_name,
                        $cookie_data,
                        ['id' => $existing_cookie->id],
                        null,
                        ['%d']
                    );

                    if ($result !== false) {
                        $cookie_data['id'] = $existing_cookie->id;
                        $cookie_data['is_new'] = false;
                        $processed_cookies[] = $cookie_data;
                        error_log('Cookie Manager: Updated existing cookie: ' . $cookie_name);
                    } else {
                        error_log('Cookie Manager: Failed to update cookie: ' . $cookie_name . ' - ' . $wpdb->last_error);
                    }
                } else {
                    // Insert new cookie
                    $cookie_data['created_at'] = current_time('mysql');
                    $cookie_data['updated_at'] = current_time('mysql');

                    $result = $wpdb->insert($table_name, $cookie_data);

                    if ($result !== false) {
                        $cookie_data['id'] = $wpdb->insert_id;
                        $cookie_data['is_new'] = true;
                        $processed_cookies[] = $cookie_data;
                        error_log('Cookie Manager: Inserted new cookie: ' . $cookie_name);
                    } else {
                        error_log('Cookie Manager: Failed to insert cookie: ' . $cookie_name . ' - ' . $wpdb->last_error);
                    }
                }
            } catch (Exception $e) {
                error_log('Cookie Manager: Error processing cookie: ' . $e->getMessage());
                continue;
            }
        }

        error_log('Cookie Manager: Successfully processed ' . count($processed_cookies) . ' cookies');
        return $processed_cookies;
    }

    /**
     * Process cookies from frontend JavaScript scanning
     */
    public function process_page_cookies($url, $cookies_data)
    {
        $processed_cookies = [];

        foreach ($cookies_data as $cookie) {
            $cookie['found_on'] = $url;
            $cookie['detection_method'] = 'javascript_realtime';
            $processed_cookies[] = $cookie;
        }

        return $this->process_found_cookies($processed_cookies);
    }

    /**
     * Auto-categorize cookie based on name and patterns
     */
    private function auto_categorize_cookie($cookie)
    {
        $name = strtolower($cookie['name']);

        // Check known service categories first
        if (isset($cookie['category'])) {
            return $cookie['category'];
        }

        // Check against category patterns
        foreach ($this->cookie_categories as $category => $rules) {
            // Check keywords
            foreach ($rules['keywords'] as $keyword) {
                if (strpos($name, $keyword) !== false) {
                    return $category;
                }
            }

            // Check patterns
            foreach ($rules['patterns'] as $pattern) {
                if (preg_match($pattern, $name)) {
                    return $category;
                }
            }
        }

        // Default to functional if unsure
        return 'functional';
    }

    /**
     * Categorize cookies based on patterns and known services
     */
    private function categorize_cookies(&$cookies)
    {
        foreach ($cookies as &$cookie) {
            // Skip if already categorized
            if (isset($cookie['category'])) continue;

            $name = strtolower($cookie['name']);
            $domain = strtolower($cookie['domain'] ?? '');

            // 1. Check known services first
            foreach ($this->known_services as $service) {
                if (
                    in_array($name, $service['patterns']) ||
                    (strpos($name, str_replace('*', '', $service['patterns'][0])) !== false)
                ) {
                    $cookie['category'] = $service['category'];
                    $cookie['service'] = $service['name'];
                    continue 2;
                }
            }

            // 2. Check category patterns
            foreach ($this->cookie_categories as $category => $rules) {
                // Check keywords
                foreach ($rules['keywords'] as $keyword) {
                    if (strpos($name, $keyword) !== false) {
                        $cookie['category'] = $category;
                        continue 3;
                    }
                }

                // Check regex patterns
                foreach ($rules['patterns'] as $pattern) {
                    if (preg_match($pattern, $name)) {
                        $cookie['category'] = $category;
                        continue 3;
                    }
                }
            }

            // 3. Default to functional
            $cookie['category'] = 'functional';
        }
    }

    /**
     * Identify the provider of a cookie
     */
    private function identify_provider($cookie)
    {
        $name = strtolower($cookie['name']);

        // Check if service is already identified
        if (isset($cookie['service'])) {
            return $cookie['service'];
        }

        // Check known providers by patterns
        $providers = [
            'Google' => ['_ga', '_gid', '_gat', 'gtm', 'gtag', '__utm'],
            'Facebook' => ['_fbp', '_fbc', 'facebook', 'fb_'],
            'YouTube' => ['youtube', 'yt-', 'ysc'],
            'Twitter' => ['twitter', 'twtr', '_twitter_sess'],
            'LinkedIn' => ['linkedin', 'li_', 'lidc'],
            'DoubleClick' => ['doubleclick', 'ide', 'test_cookie'],
            'WordPress' => ['wordpress', 'wp-', 'woocommerce'],
            'Cloudflare' => ['__cfduid', '__cf_bm', 'cf_'],
            'Hotjar' => ['_hjid', '_hjuser', 'hotjar'],
            'Intercom' => ['intercom', '_intercom'],
            'HubSpot' => ['hubspot', '__hstc', '__hssc', '__hssrc'],
            'Mailchimp' => ['mailchimp', '_mcid'],
            'Stripe' => ['stripe', '__stripe_mid', '__stripe_sid']
        ];

        foreach ($providers as $provider => $patterns) {
            foreach ($patterns as $pattern) {
                if (strpos($name, $pattern) !== false) {
                    return $provider;
                }
            }
        }

        return 'Unknown';
    }

    /**
     * Generate purpose description for cookie
     */
    private function generate_purpose_description($cookie, $service)
    {
        $category = $this->auto_categorize_cookie($cookie);
        $provider = $this->identify_provider($cookie);

        // Provider-specific descriptions
        if ($provider !== 'Unknown') {
            $provider_descriptions = [
                'Google' => 'Used by Google services for analytics, advertising, and user experience optimization.',
                'Facebook' => 'Used by Facebook for advertising, social plugins, and user tracking.',
                'YouTube' => 'Used by YouTube to remember user preferences and track video statistics.',
                'WordPress' => 'Essential for WordPress functionality including user authentication and security.',
                'Hotjar' => 'Used by Hotjar to track user behavior and generate heatmaps.',
            ];

            if (isset($provider_descriptions[$provider])) {
                return $provider_descriptions[$provider];
            }
        }

        // Generic purpose based on category
        $category_purposes = [
            'necessary' => 'Essential for the website to function properly.',
            'functional' => 'Used to enhance the functionality and personalization of the website.',
            'analytics' => 'Used to analyze website traffic and user behavior.',
            'marketing' => 'Used for advertising and marketing purposes.'
        ];

        return $category_purposes[$category] ?? 'Cookie purpose not yet determined.';
    }

    /**
     * Parse cookie expiry time
     */
    private function parse_expiry($expires_string)
    {
        if (empty($expires_string)) {
            return 'Session';
        }

        $timestamp = strtotime($expires_string);
        if ($timestamp === false) {
            return 'Session';
        }

        $diff = $timestamp - time();

        if ($diff < 3600) {
            return 'Less than 1 hour';
        } elseif ($diff < 86400) {
            return round($diff / 3600) . ' hours';
        } elseif ($diff < 2592000) {
            return round($diff / 86400) . ' days';
        } elseif ($diff < 31536000) {
            return round($diff / 2592000) . ' months';
        } else {
            return round($diff / 31536000) . ' years';
        }
    }

    /**
     * Determine cookie type (first-party or third-party)
     */
    private function determine_cookie_type($cookie)
    {
        $site_domain = parse_url(home_url(), PHP_URL_HOST);
        $cookie_domain = $cookie['domain'] ?? '';

        if (empty($cookie_domain) || $cookie_domain === $site_domain) {
            return 'first-party';
        }

        // Check if it's a subdomain
        if (strpos($cookie_domain, '.' . $site_domain) !== false) {
            return 'first-party';
        }

        return 'third-party';
    }

    /**
     * Extract domain from URL
     */
    private function extract_domain($url)
    {
        $parsed = parse_url($url);
        return $parsed['host'] ?? '';
    }

    /**
     * Scheduled background scan
     */
    public function scheduled_scan()
    {
        if (get_option('cm_auto_scan_enabled', false)) {
            $this->startScan('common');
        }
    }

    /**
     * Get scan statistics
     */
    public function get_scan_stats()
    {
        global $wpdb;

        return [
            'total_cookies' => $wpdb->get_var("SELECT COUNT(*) FROM {$this->cookies_table}"),
            'by_category' => $wpdb->get_results("
                SELECT category, COUNT(*) as count 
                FROM {$this->cookies_table} 
                GROUP BY category
            ", ARRAY_A),
            'by_type' => $wpdb->get_results("
                SELECT type, COUNT(*) as count 
                FROM {$this->cookies_table} 
                GROUP BY type
            ", ARRAY_A),
            'last_scan' => get_option('cm_last_scan_time', 'Never')
        ];
    }

    /**
     * Clear all scan data
     */
    public function clear_scan_data()
    {
        global $wpdb;

        $wpdb->query("DELETE FROM {$this->cookies_table} WHERE detection_method != 'manual'");

        // Clear all scan-related transients
        $wpdb->query("DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_cm_scan_status_%'");
        $wpdb->query("DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_timeout_cm_scan_status_%'");

        delete_option('cm_last_scan_time');
        delete_option('cm_last_scan_results');

        return true;
    }

    /**
     * Create cookies table
     */
    private function create_cookies_table()
    {
        global $wpdb;

        $charset_collate = $wpdb->get_charset_collate();
        $table_name = $wpdb->prefix . 'cm_cookies';

        $sql = "CREATE TABLE $table_name (
            id mediumint(9) NOT NULL AUTO_INCREMENT,
            name varchar(100) NOT NULL,
            description text,
            category varchar(50) DEFAULT 'functional',
            purpose text,
            expiry varchar(100) DEFAULT '',
            type varchar(20) DEFAULT 'first-party',
            domain varchar(100) DEFAULT '',
            path varchar(100) DEFAULT '/',
            secure tinyint(1) DEFAULT 0,
            httponly tinyint(1) DEFAULT 0,
            samesite varchar(10) DEFAULT '',
            provider varchar(100) DEFAULT '',
            found_on_pages text,
            detection_method varchar(50) DEFAULT 'manual',
            display tinyint(1) DEFAULT 1,
            is_scanned tinyint(1) DEFAULT 0,
            status varchar(20) DEFAULT 'active',
            last_seen datetime DEFAULT CURRENT_TIMESTAMP,
            created_at datetime DEFAULT CURRENT_TIMESTAMP,
            updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY name (name),
            KEY category (category),
            KEY detection_method (detection_method),
            KEY status (status)
        ) $charset_collate;";

        require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
        dbDelta($sql);
    }

    /**
     * Update cookies table structure if needed
     */
    private function maybe_update_cookies_table()
    {
        global $wpdb;

        $table_name = $wpdb->prefix . 'cm_cookies';
        $columns = $wpdb->get_col("DESCRIBE $table_name", 0);

        $required_columns = [
            'last_seen',
            'status',
            'display',
            'created_at',
            'updated_at',
            'is_scanned',
            'provider',
            'expiry',
            'type',
            'secure',
            'httponly',
            'samesite'
        ];

        $missing_columns = array_diff($required_columns, $columns);

        if (!empty($missing_columns)) {
            $alter_sql = "ALTER TABLE $table_name ";
            $add_columns = [];

            foreach ($missing_columns as $column) {
                switch ($column) {
                    case 'last_seen':
                        $add_columns[] = "ADD COLUMN last_seen datetime DEFAULT CURRENT_TIMESTAMP";
                        break;
                    case 'status':
                        $add_columns[] = "ADD COLUMN status varchar(20) DEFAULT 'active'";
                        break;
                    case 'display':
                        $add_columns[] = "ADD COLUMN display tinyint(1) DEFAULT 1";
                        break;
                    case 'created_at':
                        $add_columns[] = "ADD COLUMN created_at datetime DEFAULT CURRENT_TIMESTAMP";
                        break;
                    case 'updated_at':
                        $add_columns[] = "ADD COLUMN updated_at datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP";
                        break;
                    case 'is_scanned':
                        $add_columns[] = "ADD COLUMN is_scanned tinyint(1) DEFAULT 0";
                        break;
                    case 'provider':
                        $add_columns[] = "ADD COLUMN provider varchar(100) DEFAULT ''";
                        break;
                    case 'expiry':
                        $add_columns[] = "ADD COLUMN expiry varchar(100) DEFAULT ''";
                        break;
                    case 'type':
                        $add_columns[] = "ADD COLUMN type varchar(20) DEFAULT 'first-party'";
                        break;
                    case 'secure':
                        $add_columns[] = "ADD COLUMN secure tinyint(1) DEFAULT 0";
                        break;
                    case 'httponly':
                        $add_columns[] = "ADD COLUMN httponly tinyint(1) DEFAULT 0";
                        break;
                    case 'samesite':
                        $add_columns[] = "ADD COLUMN samesite varchar(10) DEFAULT ''";
                        break;
                }
            }

            if (!empty($add_columns)) {
                $alter_sql .= implode(", ", $add_columns);
                $wpdb->query($alter_sql);
            }
        }
    }
}

// Initialize the scanner
new Cookie_Scanner();
