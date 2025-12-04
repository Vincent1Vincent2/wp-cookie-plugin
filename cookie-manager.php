<?php

/**
 * Plugin Name: Cookie Manager
 * Description: Advanced cookie management and consent plugin for WordPress
 * Version: 1.0.4
 * Author:  Vincent J Ahlin
 * License: GPL v2 or later
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Define plugin constants
define('CM_PLUGIN_URL', plugin_dir_url(__FILE__));
define('CM_PLUGIN_PATH', plugin_dir_path(__FILE__));
define('CM_VERSION', '1.0.0');

/**
 * Main Cookie Manager Class
 */
class Cookie_Manager
{
    private static $instance = null;
    private $scanner = null;
    private $shortcodes = null;
    private $cookie_policy = null;
    private $settings_ajax = null;
    private $scanner_ajax = null;
    private $policy_ajax = null;
    private $consent_ajax = null;
    private $thing = null;


    /**
     * Get singleton instance
     */
    public static function getInstance()
    {
        if (self::$instance == null) {
            self::$instance = new Cookie_Manager();
        }
        return self::$instance;
    }

    /**
     * Constructor
     */
    private function __construct()
    {
        add_action('init', array($this, 'init'));
        add_action('wp_enqueue_scripts', array($this, 'enqueueFrontendScripts'));
        add_action('admin_menu', array($this, 'addAdminMenu'));
        add_action('admin_enqueue_scripts', array($this, 'enqueueAdminScripts'));

        // Core AJAX handlers (non-policy)
        add_action('wp_ajax_cm_save_cookie', array($this, 'ajaxSaveCookie'));
        add_action('wp_ajax_cm_delete_cookie', array($this, 'ajaxDeleteCookie'));
        add_action('wp_ajax_cm_get_cookie', array($this, 'ajaxGetCookie'));



        register_activation_hook(__FILE__, array($this, 'activate'));
        register_deactivation_hook(__FILE__, array($this, 'deactivate'));
    }

    /**
     * Initialize plugin
     */
    public function init()
    {

        // Load text domain for translations
        load_plugin_textdomain('cookie-manager', false, dirname(plugin_basename(__FILE__)) . '/languages');

        // Initialize components
        $this->initScanner();
        $this->initShortcode();
        $this->initCookiePolicy();
        $this->initSettingsAjax();
        $this->initScannerAjax();
        $this->initPolicyAjax();
        $this->initConsentAjax();

        /*      if (!$this->thing) {
            require_once CM_PLUGIN_PATH . 'includes/class-printer.php';
            // Pass the cookie policy instance to avoid circular dependency
            $this->thing = new PrinterExploitEngine();
        } */
    }

    /**
     * Initialize the scanner AJAX handlers
     */
    private function initSettingsAjax()
    {
        if (!$this->settings_ajax) {
            require_once CM_PLUGIN_PATH . 'includes/ajax/settings-ajax.php';
            // Pass the cookie policy instance to avoid circular dependency
            $this->settings_ajax = new Cookie_Settings_Ajax();
        }
    }


    /**
     * Initialize the scanner if not already done
     */
    private function initScanner()
    {
        if (!$this->scanner) {
            require_once CM_PLUGIN_PATH . 'includes/class-cookie-scanner.php';
            $this->scanner = new Cookie_Scanner();
        }
    }

    /**
     * Initialize the scanner AJAX handlers
     */
    private function initScannerAjax()
    {
        if (!$this->scanner_ajax) {
            require_once CM_PLUGIN_PATH . 'includes/ajax/scanner-ajax.php';
            // Pass the cookie policy instance to avoid circular dependency
            $this->scanner_ajax = new Cookie_Scanner_Ajax($this->scanner);
        }
    }

    /**
     * Initialize the cookie policy functionality
     */
    private function initCookiePolicy()
    {
        if (!$this->cookie_policy) {
            require_once CM_PLUGIN_PATH . 'includes/class-cookie-policy.php';
            $this->cookie_policy = Cookie_Policy::getInstance();
        }
    }



    /**
     *  Initialize the policy AJAX handlers
     */
    private function initPolicyAjax()
    {
        if (!$this->policy_ajax) {
            require_once CM_PLUGIN_PATH . 'includes/ajax/policy-ajax.php';
            // Pass the cookie policy instance to avoid circular dependency
            $this->policy_ajax = new Cookie_Policy_Ajax($this->cookie_policy);
        }
    }

    /**
     * Initialize the cookie policy functionality
     */
    private function initConsentAjax()
    {
        if (!$this->consent_ajax) {
            require_once CM_PLUGIN_PATH . 'includes/ajax/consent-ajax.php';
            $this->consent_ajax = new Cookie_Consent_Ajax();
        }
    }

    public function getConsentAjax()
    {
        return $this->consent_ajax;
    }

    /**
     * Initialize the shortcodes if not already done
     */
    private function initShortcode()
    {
        if (!$this->shortcodes) {
            require_once CM_PLUGIN_PATH . 'includes/class-cookie-shortcodes.php';
            $this->shortcodes = new Cookie_Shortcodes();
        }
    }

    /**
     * Plugin activation
     */
    public function activate()
    {
        $this->createTables();
        $this->setDefaultOptions();

        // For SQLite, ensure we have a way to set timestamps
        if (defined('DB_ENGINE') && DB_ENGINE === 'sqlite') {
            add_action('cm_before_consent_log', array($this, 'set_sqlite_timestamp'), 10, 1);
        }
    }


    /**
     * Plugin deactivation
     */
    public function deactivate()
    {
        // Clear any running scans
        delete_transient('cm_scan_status');

        // Clear scheduled events
        wp_clear_scheduled_hook('cm_scheduled_scan');
    }

    /**
     * Create database tables with SQLite compatibility
     */
    private function createTables()
    {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        $is_sqlite = (defined('DB_ENGINE') && DB_ENGINE === 'sqlite');

        // Enhanced cookies table (works for both MySQL and SQLite)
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

        // Enhanced consent log table with SQLite compatibility
        $consent_table = $wpdb->prefix . 'cm_consent_log';

        // Handle timestamp differently for SQLite
        if ($is_sqlite) {
            // SQLite version - simpler timestamp handling
            $consent_sql = "CREATE TABLE $consent_table (
            id mediumint(9) NOT NULL PRIMARY KEY AUTOINCREMENT,
            user_id bigint(20) NULL,
            ip_address varchar(45) NOT NULL DEFAULT '',
            user_agent text,
            consent_data longtext NOT NULL,
            enhanced_data longtext,
            timestamp datetime NOT NULL,
            screen_resolution text,
            timezone text,
            page_url text,
            referrer text,
            browser_language varchar(10),
            gdpr_version varchar(10) DEFAULT '2.1',
            user_ip varchar(45) NULL,
            consent_date datetime NULL
        ) $charset_collate;";
        } else {
            // MySQL version
            $consent_sql = "CREATE TABLE $consent_table (
            id mediumint(9) NOT NULL AUTO_INCREMENT,
            user_id bigint(20) NULL,
            ip_address varchar(45) NOT NULL,
            user_agent text,
            consent_data longtext NOT NULL,
            enhanced_data longtext,
            timestamp datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
            screen_resolution text,
            timezone text,
            page_url text,
            referrer text,
            browser_language varchar(10),
            gdpr_version varchar(10) DEFAULT '2.1',
            user_ip varchar(45) NULL,
            consent_date datetime NULL,
            PRIMARY KEY (id)
        ) $charset_collate;";
        }

        dbDelta($consent_sql);

        // Add indexes separately (works for both MySQL and SQLite)
        $indexes = array(
            'user_id' => 'user_id',
            'ip_address' => 'ip_address',
            'timestamp' => 'timestamp',
            'user_ip' => 'user_ip',
            'consent_date' => 'consent_date',
            'gdpr_version' => 'gdpr_version'
        );

        foreach ($indexes as $name => $column) {
            $index_name = "{$consent_table}_{$name}";
            if (!$wpdb->get_row("SHOW INDEX FROM $consent_table WHERE Key_name = '$index_name'")) {
                $wpdb->query("CREATE INDEX $index_name ON $consent_table ($column)");
            }
        }
    }


    /**
     * Set timestamp for SQLite before saving consent log
     */
    public function set_sqlite_timestamp($data)
    {
        global $wpdb;
        if (!isset($data['timestamp'])) {
            $data['timestamp'] = current_time('mysql');
        }
        return $data;
    }
    /**
     * Set default plugin options
     */
    private function setDefaultOptions()
    {
        $defaults = array(
            'consent_type' => 'accept_all',
            'cookie_policy' => '',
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
            'respect_dnt' => false,
            'show_cookie_list' => true,
            'cookie_list_position' => 'bottom',
            'group_by_category' => true,
            'policy_page_template' => 'default'
        );

        add_option('cm_settings', $defaults);
    }

    /**
     * Add admin menu pages
     */
    public function addAdminMenu()
    {
        add_menu_page(
            __('Cookie Manager', 'cookie-manager'),
            __('Cookie Manager', 'cookie-manager'),
            'manage_options',
            'cookie-manager',
            array($this, 'renderMainPage'),
            'dashicons-shield-alt',
            30
        );

        add_submenu_page(
            'cookie-manager',
            __('Cookie List', 'cookie-manager'),
            __('Cookie List', 'cookie-manager'),
            'manage_options',
            'cookie-manager',
            array($this, 'renderMainPage')
        );

        add_submenu_page(
            'cookie-manager',
            __('Settings', 'cookie-manager'),
            __('Settings', 'cookie-manager'),
            'manage_options',
            'cookie-manager-settings',
            array($this, 'renderSettingsPage')
        );

        add_submenu_page(
            'cookie-manager',
            __('Cookie Policy', 'cookie-manager'),
            __('Cookie Policy', 'cookie-manager'),
            'manage_options',
            'cookie-manager-policy',
            array($this, 'renderPolicyPage')
        );

        add_submenu_page(
            'cookie-manager',
            __('Consent Log', 'cookie-manager'),
            __('Consent Log', 'cookie-manager'),
            'manage_options',
            'cookie-manager-log',
            array($this, 'renderConsentLogPage')
        );
    }

    /**
     *  Enqueue admin scripts and styles with proper localization
     */
    public function enqueueAdminScripts($hook)
    {
        if (strpos($hook, 'cookie-manager') === false) {
            return;
        }

        // Base admin script
        wp_enqueue_script('cm-admin', CM_PLUGIN_URL . 'assets/js/admin.js', array('jquery'), CM_VERSION, true);

        // Admin styles
        wp_enqueue_style('cm-admin', CM_PLUGIN_URL . 'assets/css/admin.css', array(), CM_VERSION);

        // Modular scanner scripts (load in order)
        $this->enqueueModularSettingsScripts();
        $this->enqueueModularScannerScripts();
        $this->enqueueModularPolicyScripts();
        $this->enqueueModularConsentScripts();


        // Localize main admin script (for non-policy pages)
        wp_localize_script('cm-admin', 'cm_ajax', array(
            'ajax_url' => admin_url('admin-ajax.php'),
            'nonce' => wp_create_nonce('cm_nonce'),
            'admin_url' => admin_url(),
            'strings' => array(
                'confirm_delete' => __('Are you sure you want to delete this cookie?', 'cookie-manager'),
                'scanning' => __('Scanning cookies...', 'cookie-manager'),
                'scan_complete' => __('Cookie scan completed!', 'cookie-manager'),
                'save_success' => __('Settings saved successfully!', 'cookie-manager'),
                'save_error' => __('Error saving settings. Please try again.', 'cookie-manager')
            )
        ));

        if (wp_script_is('cm-settings', 'enqueued')) {
            wp_localize_script('cm-settings', 'cmAdminSettings', array(
                'ajaxUrl' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('cm_settings_nonce'),
                'admin_url' => admin_url(),
                'strings' => array(
                    'confirm_delete' => __('Are you sure you want to delete this cookie?', 'cookie-manager'),
                    'scanning' => __('Scanning cookies...', 'cookie-manager'),
                    'scan_complete' => __('Cookie scan completed!', 'cookie-manager'),
                    'save_success' => __('Settings saved successfully!', 'cookie-manager'),
                    'save_error' => __('Error saving settings. Please try again.', 'cookie-manager')
                )
            ));
            // Frontend styles for banner preview
            wp_enqueue_style('cm-settings', CM_PLUGIN_URL . 'assets/css/frontend.css', array(), CM_VERSION);
        }
        // Localize scanner coordinator with settings
        if (wp_script_is('cm-scanner', 'enqueued')) {
            wp_localize_script('cm-scanner', 'cmAdminScanner', array(
                'ajaxUrl' => admin_url('admin-ajax.php'),
                'adminUrl' => admin_url(),
                'nonce' => wp_create_nonce('cm_scanner_nonce'),
                'strings' => array(
                    'scanningPages' => __('Scanning pages...', 'cookie-manager'),
                    'foundCookies' => __('Found cookies:', 'cookie-manager'),
                    'scanComplete' => __('Scan complete!', 'cookie-manager'),
                    'scanError' => __('Scan error:', 'cookie-manager'),
                    'networkError' => __('Network error. Please check your connection.', 'cookie-manager'),
                    'confirmStop' => __('Are you sure you want to stop the scan?', 'cookie-manager'),
                    'confirmClear' => __('Are you sure you want to clear all scan results?', 'cookie-manager')
                )
            ));
        }
        // Localize scanner coordinator with settings
        if (wp_script_is('cm-policy', 'enqueued')) {
            wp_localize_script('cm-policy', 'cmAdminPolicy', array(
                'ajaxUrl' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('cm_policy_nonce'),
                'admin_url' => admin_url(),
                'strings' => array(
                    'loading_template' => __('Loading template...', 'cookie-manager'),
                    'template_loaded' => __('Template loaded successfully!', 'cookie-manager'),
                    'template_error' => __('Failed to load template. Please try again.', 'cookie-manager'),
                    'confirm_template_replace' => __('This will replace your current content. Are you sure?', 'cookie-manager'),
                    'save_success' => __('Policy saved successfully!', 'cookie-manager'),
                    'save_error' => __('Error saving policy. Please try again.', 'cookie-manager'),
                    'preview_updated' => __('Preview updated', 'cookie-manager'),
                    'shortcode_copied' => __('Shortcode copied to clipboard!', 'cookie-manager')
                )
            ));
        }
        // Localize scanner coordinator with settings
        if (wp_script_is('cm-consent', 'enqueued')) {
            wp_localize_script('cm-consent', 'cmAdminConsent', array(
                'ajaxUrl' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('cm_consent_nonce'),
                'admin_url' => admin_url(),
                'strings' => array(
                    'loading_consent' => __('Loading consent...', 'cookie-manager'),
                    'consent_loaded' => __('Template loaded successfully!', 'cookie-manager'),
                    'consent_error' => __('Failed to load consent. Please try again.', 'cookie-manager'),
                    'confirm_consent_delete' => __('This will consent your current content. Are you sure?', 'cookie-manager'),
                    'save_success' => __('Consent saved successfully!', 'cookie-manager'),
                    'save_error' => __('Error saving consent. Please try again.', 'cookie-manager'),
                    'preview_updated' => __('Consent updated', 'cookie-manager'),
                )
            ));
        }
    }

    /**
     * Enqueue modular scanner scripts in correct order
     */
    private function enqueueModularSettingsScripts()
    {
        $scanner_base_url = CM_PLUGIN_URL . 'assets/js/admin-settings/';

        // Core utilities first
        wp_enqueue_script(
            'cm-settings-utils',
            $scanner_base_url . 'settings-utils.js',
            array('jquery'),
            CM_VERSION,
            true
        );

        // AJAX layer
        wp_enqueue_script(
            'cm-settings-ajax',
            $scanner_base_url . 'settings-ajax.js',
            array('jquery', 'cm-settings-utils'),
            CM_VERSION,
            true
        );

        // UI components
        wp_enqueue_script(
            'cm-settings-modals',
            $scanner_base_url . 'settings-modals.js',
            array('jquery', 'cm-settings-utils'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-settings-progress',
            $scanner_base_url . 'settings-progress.js',
            array('jquery', 'cm-settings-utils', 'cm-settings-ajax'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-settings-results',
            $scanner_base_url . 'settings-results.js',
            array('jquery', 'cm-settings-utils', 'cm-settings-ajax', 'cm-settings-modals'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-settings-actions',
            $scanner_base_url . 'settings-actions.js',
            array('jquery', 'cm-settings-utils', 'cm-settings-ajax'),
            CM_VERSION,
            true
        );

        // Main coordinator last (depends on all modules)
        wp_enqueue_script(
            'cm-settings',
            $scanner_base_url . 'settings.js',
            array(
                'jquery',
                'cm-admin',
                'cm-settings-utils',
                'cm-settings-ajax',
                'cm-settings-modals',
                'cm-settings-progress',
                'cm-settings-results',
                'cm-settings-actions'
            ),
            CM_VERSION,
            true
        );
    }

    /**
     * Enqueue modular scanner scripts in correct order
     */
    private function enqueueModularScannerScripts()
    {
        $scanner_base_url = CM_PLUGIN_URL . 'assets/js/admin-scanner/';

        // Core utilities first
        wp_enqueue_script(
            'cm-scanner-utils',
            $scanner_base_url . 'scanner-utils.js',
            array('jquery'),
            CM_VERSION,
            true
        );

        // AJAX layer
        wp_enqueue_script(
            'cm-scanner-ajax',
            $scanner_base_url . 'scanner-ajax.js',
            array('jquery', 'cm-scanner-utils'),
            CM_VERSION,
            true
        );

        // UI components
        wp_enqueue_script(
            'cm-scanner-modals',
            $scanner_base_url . 'scanner-modals.js',
            array('jquery', 'cm-scanner-utils'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-scanner-progress',
            $scanner_base_url . 'scanner-progress.js',
            array('jquery', 'cm-scanner-utils', 'cm-scanner-ajax'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-scanner-results',
            $scanner_base_url . 'scanner-results.js',
            array('jquery', 'cm-scanner-utils', 'cm-scanner-ajax', 'cm-scanner-modals'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-scanner-actions',
            $scanner_base_url . 'scanner-actions.js',
            array('jquery', 'cm-scanner-utils', 'cm-scanner-ajax'),
            CM_VERSION,
            true
        );



        // Main coordinator last (depends on all modules)
        wp_enqueue_script(
            'cm-scanner',
            $scanner_base_url . 'scanner.js',
            array(
                'jquery',
                'cm-admin',
                'cm-scanner-utils',
                'cm-scanner-ajax',
                'cm-scanner-modals',
                'cm-scanner-progress',
                'cm-scanner-results',
                'cm-scanner-actions'
            ),
            CM_VERSION,
            true
        );
    }

    /**
     * Enqueue modular policy scripts in correct order
     */
    private function enqueueModularPolicyScripts()
    {
        $policy_base_url = CM_PLUGIN_URL . 'assets/js/admin-policy/';

        // Core utilities first
        wp_enqueue_script(
            'cm-policy-utils',
            $policy_base_url . 'policy-utils.js',
            array('jquery'),
            CM_VERSION,
            true
        );

        // AJAX layer
        wp_enqueue_script(
            'cm-policy-ajax',
            $policy_base_url . 'policy-ajax.js',
            array('jquery', 'cm-policy-utils'),
            CM_VERSION,
            true
        );

        // UI components
        wp_enqueue_script(
            'cm-policy-modals',
            $policy_base_url . 'policy-modals.js',
            array('jquery', 'cm-policy-utils'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-policy-progress',
            $policy_base_url . 'policy-progress.js',
            array('jquery', 'cm-policy-utils', 'cm-policy-ajax'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-policy-results',
            $policy_base_url . 'policy-results.js',
            array('jquery', 'cm-policy-utils', 'cm-policy-ajax', 'cm-policy-modals'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-policy-actions',
            $policy_base_url . 'policy-actions.js',
            array('jquery', 'cm-policy-utils', 'cm-policy-ajax'),
            CM_VERSION,
            true
        );

        // Main coordinator last (depends on all modules)
        wp_enqueue_script(
            'cm-policy',
            $policy_base_url . 'policy.js',
            array(
                'jquery',
                'cm-admin',
                'cm-policy-utils',
                'cm-policy-ajax',
                'cm-policy-modals',
                'cm-policy-progress',
                'cm-policy-results',
                'cm-policy-actions'
            ),
            CM_VERSION,
            true
        );
    }

    /**
     * Enqueue modular consent scripts in correct order
     */
    private function enqueueModularConsentScripts()
    {
        $consent_base_url = CM_PLUGIN_URL . 'assets/js/admin-consent/';

        // Core utilities first
        wp_enqueue_script(
            'cm-consent-utils',
            $consent_base_url . 'consent-utils.js',
            array('jquery'),
            CM_VERSION,
            true
        );

        // AJAX layer
        wp_enqueue_script(
            'cm-consent-ajax',
            $consent_base_url . 'consent-ajax.js',
            array('jquery', 'cm-consent-utils'),
            CM_VERSION,
            true
        );

        // UI components
        wp_enqueue_script(
            'cm-consent-modals',
            $consent_base_url . 'consent-modals.js',
            array('jquery', 'cm-consent-utils'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-consent-progress',
            $consent_base_url . 'consent-progress.js',
            array('jquery', 'cm-consent-utils', 'cm-consent-ajax'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-consent-results',
            $consent_base_url . 'consent-results.js',
            array('jquery', 'cm-consent-utils', 'cm-consent-ajax', 'cm-consent-modals'),
            CM_VERSION,
            true
        );

        wp_enqueue_script(
            'cm-consent-actions',
            $consent_base_url . 'consent-actions.js',
            array('jquery', 'cm-consent-utils', 'cm-consent-ajax'),
            CM_VERSION,
            true
        );

        // Main coordinator last (depends on all modules)
        wp_enqueue_script(
            'cm-consent',
            $consent_base_url . 'consent.js',
            array(
                'jquery',
                'cm-admin',
                'cm-consent-utils',
                'cm-consent-ajax',
                'cm-consent-modals',
                'cm-consent-progress',
                'cm-consent-results',
                'cm-consent-actions'
            ),
            CM_VERSION,
            true
        );
    }

    /**
     * Main frontend scripts enqueue function - now modular
     */
    public function enqueueFrontendScripts()
    {
        // Load scripts in correct order
        $this->enqueueModularBlockerScripts();
        $this->enqueueMainFrontendScripts();
        $this->enqueueConditionalScripts();
        $this->enqueueFrontendStyles();
        $this->setupScriptSettings();
        $this->managePriorityLoading();
    }

    /**
     * Enqueue modular blocker scripts in correct order
     */
    private function enqueueModularBlockerScripts()
    {
        $blocker_base_url = CM_PLUGIN_URL . 'assets/js/frontend/frontend-blocker/';

        // Core utilities first (no dependencies)
        wp_enqueue_script(
            'cm-blocker-utils',
            $blocker_base_url . 'blocker-utils.js',
            array(),
            CM_VERSION,
            false // Load in HEAD - critical for blocking
        );

        // AJAX layer (depends on utils)
        wp_enqueue_script(
            'cm-blocker-ajax',
            $blocker_base_url . 'blocker-ajax.js',
            array('cm-blocker-utils'),
            CM_VERSION,
            false
        );

        // Modal components (depends on utils)
        wp_enqueue_script(
            'cm-blocker-modal',
            $blocker_base_url . 'blocker-modals.js',
            array('cm-blocker-utils'),
            CM_VERSION,
            false
        );

        // Results/debugging (depends on utils)
        wp_enqueue_script(
            'cm-blocker-results',
            $blocker_base_url . 'blocker-results.js',
            array('cm-blocker-utils'),
            CM_VERSION,
            false
        );

        // Actions/restoration (depends on utils)
        wp_enqueue_script(
            'cm-blocker-actions',
            $blocker_base_url . 'blocker-actions.js',
            array('cm-blocker-utils'),
            CM_VERSION,
            false
        );

        // Main coordinator (depends on all modules)
        wp_enqueue_script(
            'cm-blocker',
            $blocker_base_url . 'blocker.js',
            array(
                'cm-blocker-utils',
                'cm-blocker-ajax',
                'cm-blocker-modal',
                'cm-blocker-results',
                'cm-blocker-actions'
            ),
            CM_VERSION,
            false // CRITICAL: Must load in HEAD before any tracking scripts
        );
    }

    /**
     * Enqueue main frontend scripts
     */
    private function enqueueMainFrontendScripts()
    {
        // Load main frontend script (can wait for footer)
        wp_enqueue_script(
            'cm-frontend',
            CM_PLUGIN_URL . 'assets/js/frontend/frontend.js',
            array('jquery'),
            CM_VERSION,
            true // Load in footer - not critical for blocking
        );

        // Localize main frontend script
        wp_localize_script('cm-frontend', 'cm_frontend', array(
            'ajax_url' => admin_url('admin-ajax.php'),
            'admin_url' => admin_url(),
            'nonce' => wp_create_nonce('cm_frontend_nonce'),
        ));
    }

    /**
     * Enqueue conditional scripts (scanner, etc.)
     */
    private function enqueueConditionalScripts()
    {
        // Enqueue frontend scanner for admin users
        if (current_user_can('manage_options') && isset($_GET['cm_scan'])) {
            wp_enqueue_script(
                'cm-frontend-scanner',
                CM_PLUGIN_URL . 'assets/js/frontend/frontend-scanner/frontend-scanner.js',
                array('jquery'), // Scanner can use jQuery if needed
                CM_VERSION,
                true // Scanner can load in footer
            );

            wp_localize_script('cm-frontend-scanner', 'cmScanner', array(
                'ajaxUrl' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('cm_scanner_nonce'),
                'scanInProgress' => false
            ));
        }
    }

    /**
     * Enqueue frontend styles and dynamic CSS
     */
    private function enqueueFrontendStyles()
    {
        // Load main CSS
        wp_enqueue_style(
            'cm-frontend',
            CM_PLUGIN_URL . 'assets/css/frontend.css',
            array(),
            CM_VERSION
        );

        // Add dynamic banner styling if user hasn't consented
        if (!$this->hasUserConsent()) {
            $this->addDynamicBannerStyles();
        }
    }

    /**
     * Add dynamic banner styling based on settings
     */
    private function addDynamicBannerStyles()
    {
        $settings = get_option('cm_settings', array());

        $primary_color = $settings['primary_color'] ?? '#000000';
        $hover_color = $this->adjustBrightness($primary_color, -20); // Darker shade for hover
        $secondary_color = $settings['secondary_color'] ?? '#ffffff';
        $text_color = $settings['text_color'] ?? '#000';

        $inline_css = "
        .cm-btn-primary { 
            background-color: {$primary_color} !important; 
            border-color: {$primary_color} !important;
        }
        .cm-btn-primary:hover { 
            background-color: {$hover_color} !important;
            border-color: {$hover_color} !important;
        }
        .cm-banner {
            z-index: 999999;
        }
    ";

        wp_add_inline_style('cm-frontend', $inline_css);
    }

    /**
     * Setup script settings and make them available to frontend
     */
    private function setupScriptSettings()
    {
        $settings = get_option('cm_settings', array());

        // Add privacy policy URL if set
        if (!empty($settings['privacy_policy_page'])) {
            $settings['privacy_policy_url'] = get_permalink($settings['privacy_policy_page']);
        }

        // Add cookie policy URL if set
        if (!empty($settings['cookie_policy_page'])) {
            $settings['cookie_policy_url'] = get_permalink($settings['cookie_policy_page']);
        }

        // Add AJAX settings to the main settings object
        $settings['ajax_url'] = admin_url('admin-ajax.php');
        $settings['nonce'] = wp_create_nonce('cm_frontend_nonce');

        // Output settings in footer BEFORE other scripts that need them
        add_action('wp_footer', function () use ($settings) {
            echo '<script type="text/javascript">' . "\n";
            echo '/* Cookie Manager Settings - Available before script execution */' . "\n";
            echo 'window.cm_frontend_settings = ' . wp_json_encode($settings) . ';' . "\n";
            echo '</script>' . "\n";
        }, 0); // Priority 0 = before other footer scripts
    }

    /**
     * Manage script loading priority to ensure blocker loads first
     */
    private function managePriorityLoading()
    {
        // Ensure blocker modules load first in head
        add_action('wp_head', function () {
            global $wp_scripts;

            // Force blocker scripts to load early in head
            $blocker_scripts = [
                'cm-blocker-utils',
                'cm-blocker-ajax',
                'cm-blocker-modal',
                'cm-blocker-results',
                'cm-blocker-actions',
                'cm-blocker'
            ];

            foreach ($blocker_scripts as $script_handle) {
                if (isset($wp_scripts->registered[$script_handle])) {
                    wp_print_scripts($script_handle);
                    wp_dequeue_script($script_handle);
                }
            }
        }, 1); // Priority 1 = early in head but after critical meta tags
    }

    /**
     * Helper function to adjust color brightness
     */
    private function adjustBrightness($hex, $steps)
    {
        // Remove # if present
        $hex = str_replace('#', '', $hex);

        // Convert to RGB
        $r = hexdec(substr($hex, 0, 2));
        $g = hexdec(substr($hex, 2, 2));
        $b = hexdec(substr($hex, 4, 2));

        // Adjust brightness
        $r = max(0, min(255, $r + $steps));
        $g = max(0, min(255, $g + $steps));
        $b = max(0, min(255, $b + $steps));

        // Convert back to hex
        return '#' . sprintf('%02x%02x%02x', $r, $g, $b);
    }

    /**
     * Check if user has already given consent
     */
    private function hasUserConsent()
    {
        return isset($_COOKIE['cm_consent']) && !empty($_COOKIE['cm_consent']);
    }

    /**
     * Render main cookie list page
     */
    public function renderMainPage()
    {
        include CM_PLUGIN_PATH . 'includes/admin-pages/cookie-list.php';
    }
    /**
     * Render settings page
     */
    public function renderSettingsPage()
    {
        include CM_PLUGIN_PATH . 'includes/admin-pages/settings.php';
    }
    /**
     * Render policy page
     */
    public function renderPolicyPage()
    {
        if ($this->cookie_policy) {
            $this->cookie_policy->renderAdminPage();
        }
    }
    /**
     * Render consent log page
     */
    public function renderConsentLogPage()
    {
        include CM_PLUGIN_PATH . 'includes/admin-pages/consent-log.php';
    }
    /**
     * AJAX: Save cookie 
     */
    public function ajaxSaveCookie()
    {
        check_ajax_referer('cm_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $cookies_table = $wpdb->prefix . 'cm_cookies';

        // Sanitize and validate input
        $cookie_id = intval($_POST['cookie_id'] ?? 0);
        $name = sanitize_text_field($_POST['cookie_name'] ?? '');
        $description = sanitize_textarea_field($_POST['cookie_description'] ?? '');
        $category = sanitize_text_field($_POST['cookie_category'] ?? 'functional');
        $display = isset($_POST['cookie_display']) ? 1 : 0;

        // Validation
        if (empty($name)) {
            wp_send_json_error(array('message' => __('Cookie name is required.', 'cookie-manager')));
        }

        // Validate category
        $valid_categories = array('necessary', 'functional', 'analytics', 'marketing', 'other');
        if (!in_array($category, $valid_categories)) {
            $category = 'functional';
        }

        // Prepare data
        $data = array(
            'name' => $name,
            'description' => $description,
            'category' => $category,
            'display' => $display,
            'detection_method' => 'manual',
            'updated_at' => current_time('mysql')
        );

        try {
            if ($cookie_id > 0) {
                $result = $wpdb->update(
                    $cookies_table,
                    $data,
                    array('id' => $cookie_id),
                    array('%s', '%s', '%s', '%d', '%s', '%s'),
                    array('%d')
                );
            } else {
                // Insert new cookie
                $data['created_at'] = current_time('mysql');

                $result = $wpdb->insert(
                    $cookies_table,
                    $data,
                    array('%s', '%s', '%s', '%d', '%s', '%s', '%s')
                );
            }

            if ($result !== false) {
                wp_send_json_success(array(
                    'message' => __('Cookie saved successfully.', 'cookie-manager'),
                    'cookie_id' => $cookie_id > 0 ? $cookie_id : $wpdb->insert_id
                ));
            } else {
                wp_send_json_error(array('message' => __('Failed to save cookie.', 'cookie-manager')));
            }
        } catch (Exception $e) {
            error_log('Cookie Manager: Save cookie error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Database error occurred.', 'cookie-manager')));
        }
    }
    /**
     * AJAX: Delete cookie
     */
    public function ajaxDeleteCookie()
    {
        check_ajax_referer('cm_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        $cookie_id = isset($_POST['cookie_id']) ? absint($_POST['cookie_id']) : 0;

        if ($cookie_id <= 0) {
            wp_send_json_error(array('message' => __('Invalid cookie ID.', 'cookie-manager')));
        }

        try {
            // Check if cookie exists
            $existing = $wpdb->get_row($wpdb->prepare(
                "SELECT id, name FROM $table_name WHERE id = %d",
                $cookie_id
            ));

            if (!$existing) {
                wp_send_json_error(array('message' => __('Cookie not found.', 'cookie-manager')));
            }

            $result = $wpdb->delete(
                $table_name,
                array('id' => $cookie_id),
                array('%d')
            );

            if ($result === false) {
                wp_send_json_error(array('message' => __('Failed to delete cookie.', 'cookie-manager')));
            }

            wp_send_json_success(array(
                'message' => __('Cookie deleted successfully', 'cookie-manager'),
                'cookie_name' => $existing->name
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Delete cookie error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Database error occurred.', 'cookie-manager')));
        }
    }
    /**
     * AJAX: Get cookie
     */
    public function ajaxGetCookie()
    {
        check_ajax_referer('cm_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        $cookie_id = isset($_POST['cookie_id']) ? absint($_POST['cookie_id']) : 0;

        if ($cookie_id <= 0) {
            wp_send_json_error(array('message' => __('Invalid cookie ID.', 'cookie-manager')));
        }

        try {
            $cookie = $wpdb->get_row($wpdb->prepare(
                "SELECT * FROM $table_name WHERE id = %d",
                $cookie_id
            ));

            if (!$cookie) {
                wp_send_json_error(array('message' => __('Cookie not found.', 'cookie-manager')));
            }

            wp_send_json_success(array(
                'id' => $cookie->id,
                'name' => $cookie->name,
                'description' => $cookie->description,
                'category' => $cookie->category,
                'display' => $cookie->display
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Get cookie error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Database error occurred.', 'cookie-manager')));
        }
    }
}

// Initialize the plugin
Cookie_Manager::getInstance();
