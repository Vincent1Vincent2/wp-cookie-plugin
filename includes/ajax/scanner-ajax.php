<?php

/**
 * Cookie Scanner AJAX Handlers
 * File: ajax/scanner.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class Cookie_Scanner_Ajax
{
    private $scanner;

    /**
     * Constructor 
     */
    public function __construct($scanner_instance = null)
    {
        // Accept policy instance to avoid circular dependency
        $this->scanner = $scanner_instance;
        $this->registerHandlers();
        $this->initScanner();
    }

    /**
     * Register AJAX handlers
     */
    private function registerHandlers()
    {
        // Scanner AJAX handlers
        add_action('wp_ajax_cm_scan_cookies', array($this, 'ajaxScanCookies')); //DONE
        add_action('wp_ajax_cm_get_scan_status', array($this, 'ajaxGetScanStatus')); //DONE
        add_action('wp_ajax_cm_get_scan_progress', array($this, 'ajaxGetScanProgress')); //DONE
        add_action('wp_ajax_cm_scan_page', array($this, 'ajaxScanPage')); //DONE
        add_action('wp_ajax_cm_get_scan_results', array($this, 'ajaxGetScanResults')); //DONE
        add_action('wp_ajax_cm_approve_cookie', array($this, 'ajaxApproveCookie')); //DONE
        add_action('wp_ajax_cm_approve_cookies', array($this, 'ajaxApproveCookies')); //DONE
        add_action('wp_ajax_cm_ignore_cookie', array($this, 'ajaxIgnoreCookie')); //DONE
        add_action('wp_ajax_cm_ignore_cookies', array($this, 'ajaxIgnoreCookies')); //DONE
        add_action('wp_ajax_cm_export_scan_results', array($this, 'ajaxExportScanResults')); //DONE
        add_action('wp_ajax_cm_clear_scan_results', array($this, 'ajaxClearScanResults')); //DONE
        add_action('wp_ajax_cm_stop_scan', array($this, 'ajaxStopScan')); //DONE
        add_action('wp_ajax_cm_pause_scan', array($this, 'ajaxPauseScan')); //DONE
        add_action('wp_ajax_cm_resume_scan', array($this, 'ajaxResumeScan')); //DONE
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
     * AJAX: Cookie Scanning
     */
    public function ajaxScanCookies()
    {
        // Enable error reporting for debugging
        error_reporting(E_ALL);
        ini_set('display_errors', 1);

        // Verify nonce first
        if (!check_ajax_referer('cm_scanner_nonce', 'nonce', false)) {
            error_log('Cookie Manager: Nonce verification failed in ajaxScanCookies');
            wp_send_json_error([
                'message' => __('Security check failed.', 'cookie-manager'),
                'error_code' => 'nonce_failed'
            ]);
            wp_die();
        }

        // Check permissions
        if (!current_user_can('manage_options')) {
            wp_send_json_error([
                'message' => __('You do not have sufficient permissions.', 'cookie-manager'),
                'error_code' => 'permission_denied'
            ]);
            wp_die();
        }

        // Initialize scanner if not already done
        if (!$this->scanner) {
            $this->initScanner();

            if (!$this->scanner) {
                wp_send_json_error([
                    'message' => __('Scanner initialization failed.', 'cookie-manager'),
                    'error_code' => 'scanner_init_failed'
                ]);
                wp_die();
            }
        }
        try {
            $scan_type = sanitize_text_field($_POST['scan_type'] ?? 'common');
            $pages = isset($_POST['pages']) ? array_map('sanitize_url', $_POST['pages']) : [];

            // Generate unique scan ID
            $scan_id = 'scan_' . time() . '_' . wp_generate_password(8, false);

            // Set initial scan status
            set_transient('cm_scan_status_' . $scan_id, array(
                'status' => 'starting',
                'scan_id' => $scan_id,
                'current_step' => 0,
                'found_cookies' => 0,
                'started_at' => current_time('mysql')
            ), HOUR_IN_SECONDS);

            // Start the scan
            $result = $this->scanner->startScan($scan_type, $pages, $scan_id);

            // Update last scan time
            update_option('cm_last_scan_time', current_time('mysql'));

            wp_send_json_success([
                'message' => __('Scan started successfully.', 'cookie-manager'),
                'scan_id' => $scan_id,
                'data' => $result
            ]);
        } catch (Exception $e) {
            error_log('Cookie Manager AJAX Error: ' . $e->getMessage());
            wp_send_json_error([
                'message' => __('Scan failed: ', 'cookie-manager') . $e->getMessage(),
                'error_code' => 'scan_exception',
                'error_details' => [
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                    'trace' => $e->getTraceAsString()
                ]
            ]);
        }
    }

    /**
     * AJAX: Get Scan Status
     */
    public function ajaxGetScanStatus()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        // Check for any active scan
        $active_scans = array();
        for ($i = 0; $i < 10; $i++) {
            $scan_id = 'scan_' . (time() - $i);
            $status = get_transient('cm_scan_status_' . $scan_id);
            if ($status && isset($status['status']) && $status['status'] !== 'completed') {
                $active_scans[] = $status;
            }
        }

        if (!empty($active_scans)) {
            wp_send_json_success($active_scans[0]);
        } else {
            // Get last scan results
            $last_results = get_option('cm_last_scan_results', array());
            wp_send_json_success(array(
                'status' => 'idle',
                'last_results' => $last_results
            ));
        }
    }

    /**
     * AJAX: Get Scan Progress
     */
    public function ajaxGetScanProgress()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        $scan_id = sanitize_text_field($_POST['scan_id'] ?? '');

        if (empty($scan_id)) {
            wp_send_json_error(array('message' => __('Scan ID required.', 'cookie-manager')));
        }

        $status = get_transient('cm_scan_status_' . $scan_id);

        if (!$status) {
            wp_send_json_error(array('message' => __('Scan not found.', 'cookie-manager')));
        }

        wp_send_json_success($status);
    }

    /**
     * AJAX: Process Single Page Scan
     */
    public function ajaxScanPage()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        if (!$this->scanner) {
            wp_send_json_error(array('message' => __('Scanner not available.', 'cookie-manager')));
        }

        try {
            $url = sanitize_url($_POST['url'] ?? '');
            $cookies_data = isset($_POST['cookies']) ? json_decode(stripslashes($_POST['cookies']), true) : array();

            $result = $this->scanner->process_page_cookies($url, $cookies_data);

            wp_send_json_success(array(
                'processed_cookies' => count($result),
                'new_cookies' => array_filter($result, function ($cookie) {
                    return $cookie['is_new'] ?? false;
                })
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Page scan error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to process page cookies.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Get Scan Results
     */
    public function ajaxGetScanResults()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        try {
            $scan_id = sanitize_text_field($_POST['scan_id'] ?? '');

            // Get recent scan results or all scanned cookies
            if (!empty($scan_id)) {
                // Get specific scan results if we have scan tracking
                $results = get_option('cm_scan_results_' . $scan_id, array());

                if (empty($results)) {
                    // Fallback to recent cookies
                    $results = $wpdb->get_results($wpdb->prepare(
                        "SELECT *, (detection_method != 'manual' AND updated_at >= %s) as is_new 
                         FROM {$table_name} 
                         WHERE detection_method != 'manual' 
                         AND updated_at >= %s 
                         ORDER BY updated_at DESC",
                        date('Y-m-d H:i:s', strtotime('-24 hours')),
                        date('Y-m-d H:i:s', strtotime('-24 hours'))
                    ), ARRAY_A);
                }
            } else {
                // Get all recent scan results (last 24 hours)
                $results = $wpdb->get_results($wpdb->prepare(
                    "SELECT *, (detection_method != 'manual' AND updated_at >= %s) as is_new 
                     FROM {$table_name} 
                     WHERE detection_method != 'manual' 
                     AND updated_at >= %s 
                     ORDER BY updated_at DESC",
                    date('Y-m-d H:i:s', strtotime('-24 hours')),
                    date('Y-m-d H:i:s', strtotime('-24 hours'))
                ), ARRAY_A);
            }

            wp_send_json_success($results);
        } catch (Exception $e) {
            error_log('Cookie Manager: Get scan results error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to load scan results.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Approve Cookie
     */
    public function ajaxApproveCookie()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        try {
            $cookie_id = absint($_POST['cookie_id'] ?? 0);

            if ($cookie_id <= 0) {
                wp_send_json_error(array('message' => __('Invalid cookie ID.', 'cookie-manager')));
            }

            $result = $wpdb->update(
                $table_name,
                array(
                    'status' => 'approved',
                    'display' => 1,
                    'updated_at' => current_time('mysql')
                ),
                array('id' => $cookie_id),
                array('%s', '%d', '%s'),
                array('%d')
            );

            if ($result === false) {
                wp_send_json_error(array('message' => __('Failed to approve cookie.', 'cookie-manager')));
            }
            $this->scanner->detect_immediate_cookies();
            wp_send_json_success(array('message' => __('Cookie approved successfully.', 'cookie-manager')));
        } catch (Exception $e) {
            error_log('Cookie Manager: Approve cookie error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to approve cookie.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Approve Multiple Cookies
     */
    public function ajaxApproveCookies()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        try {
            $cookie_ids = isset($_POST['cookie_ids']) ? array_map('absint', $_POST['cookie_ids']) : array();

            if (empty($cookie_ids)) {
                wp_send_json_error(array('message' => __('No cookies selected.', 'cookie-manager')));
            }

            $placeholders = implode(',', array_fill(0, count($cookie_ids), '%d'));

            $result = $wpdb->query($wpdb->prepare(
                "UPDATE {$table_name} 
                 SET status = 'approved', display = 1, updated_at = %s 
                 WHERE id IN ({$placeholders})",
                array_merge([current_time('mysql')], $cookie_ids)
            ));

            if ($result === false) {
                wp_send_json_error(array('message' => __('Failed to approve cookies.', 'cookie-manager')));
            }

            wp_send_json_success(array(
                'message' => sprintf(__('%d cookies approved successfully.', 'cookie-manager'), $result),
                'count' => $result
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Approve cookies error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to approve cookies.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Ignore Cookie
     */
    public function ajaxIgnoreCookie()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        try {
            $cookie_id = absint($_POST['cookie_id'] ?? 0);

            if ($cookie_id <= 0) {
                wp_send_json_error(array('message' => __('Invalid cookie ID.', 'cookie-manager')));
            }

            $result = $wpdb->update(
                $table_name,
                array(
                    'status' => 'ignored',
                    'display' => 0,
                    'updated_at' => current_time('mysql')
                ),
                array('id' => $cookie_id),
                array('%s', '%d', '%s'),
                array('%d')
            );

            if ($result === false) {
                wp_send_json_error(array('message' => __('Failed to ignore cookie.', 'cookie-manager')));
            }

            wp_send_json_success(array('message' => __('Cookie ignored successfully.', 'cookie-manager')));
        } catch (Exception $e) {
            error_log('Cookie Manager: Ignore cookie error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to ignore cookie.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Ignore Multiple Cookies
     */
    public function ajaxIgnoreCookies()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        try {
            $cookie_ids = isset($_POST['cookie_ids']) ? array_map('absint', $_POST['cookie_ids']) : array();

            if (empty($cookie_ids)) {
                wp_send_json_error(array('message' => __('No cookies selected.', 'cookie-manager')));
            }

            $placeholders = implode(',', array_fill(0, count($cookie_ids), '%d'));

            $result = $wpdb->query($wpdb->prepare(
                "UPDATE {$table_name} 
                 SET status = 'ignored', display = 0, updated_at = %s 
                 WHERE id IN ({$placeholders})",
                array_merge([current_time('mysql')], $cookie_ids)
            ));

            if ($result === false) {
                wp_send_json_error(array('message' => __('Failed to ignore cookies.', 'cookie-manager')));
            }

            wp_send_json_success(array(
                'message' => sprintf(__('%d cookies ignored successfully.', 'cookie-manager'), $result),
                'count' => $result
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Ignore cookies error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to ignore cookies.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Export Scan Results
     */
    public function ajaxExportScanResults()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_cookies';

        try {
            $results = $wpdb->get_results(
                "SELECT * FROM {$table_name} WHERE detection_method != 'manual' ORDER BY updated_at DESC",
                ARRAY_A
            );

            if (empty($results)) {
                wp_die(__('No scan results to export.', 'cookie-manager'));
            }

            // Set headers for CSV download
            header('Content-Type: text/csv');
            header('Content-Disposition: attachment; filename="cookie-scan-results-' . date('Y-m-d-H-i-s') . '.csv"');

            $output = fopen('php://output', 'w');

            // Add CSV headers
            fputcsv($output, array(
                'Name',
                'Category',
                'Purpose',
                'Provider',
                'Type',
                'Expiry',
                'Domain',
                'Detection Method',
                'Found On Pages',
                'Status',
                'Last Seen'
            ));

            // Add data rows
            foreach ($results as $cookie) {
                fputcsv($output, array(
                    $cookie['name'],
                    $cookie['category'],
                    $cookie['purpose'],
                    $cookie['provider'],
                    $cookie['type'],
                    $cookie['expiry'],
                    $cookie['domain'],
                    $cookie['detection_method'],
                    $cookie['found_on_pages'],
                    $cookie['status'],
                    $cookie['last_seen']
                ));
            }

            fclose($output);
            exit;
        } catch (Exception $e) {
            error_log('Cookie Manager: Export scan results error - ' . $e->getMessage());
            wp_die(__('Failed to export scan results.', 'cookie-manager'));
        }
    }

    /**
     * AJAX: Clear Scan Results
     */
    public function ajaxClearScanResults()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        if ($this->scanner) {
            $result = $this->scanner->clear_scan_data();

            if ($result) {
                wp_send_json_success(array('message' => __('Scan results cleared successfully.', 'cookie-manager')));
            } else {
                wp_send_json_error(array('message' => __('Failed to clear scan results.', 'cookie-manager')));
            }
        } else {
            wp_send_json_error(array('message' => __('Scanner not available.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Stop Scan
     */
    public function ajaxStopScan()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        $scan_id = sanitize_text_field($_POST['scan_id'] ?? '');

        if (!empty($scan_id)) {
            // Mark specific scan as stopped
            $status = get_transient('cm_scan_status_' . $scan_id);
            if ($status) {
                $status['status'] = 'stopped';
                $status['stopped_at'] = current_time('mysql');
                set_transient('cm_scan_status_' . $scan_id, $status, HOUR_IN_SECONDS);
            }
        }

        // Clear general scan status
        delete_transient('cm_scan_status');

        wp_send_json_success(array('message' => __('Scan stopped successfully.', 'cookie-manager')));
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

    /**
     * AJAX: Pause Scan
     */
    public function ajaxPauseScan()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        $scan_id = sanitize_text_field($_POST['scan_id'] ?? '');

        if (empty($scan_id)) {
            wp_send_json_error(array('message' => __('Scan ID required.', 'cookie-manager')));
        }

        $status = get_transient('cm_scan_status_' . $scan_id);

        if ($status) {
            $status['status'] = 'paused';
            $status['paused_at'] = current_time('mysql');
            set_transient('cm_scan_status_' . $scan_id, $status, HOUR_IN_SECONDS);

            wp_send_json_success(array('message' => __('Scan paused.', 'cookie-manager')));
        } else {
            wp_send_json_error(array('message' => __('Scan not found.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Resume Scan
     */
    public function ajaxResumeScan()
    {
        check_ajax_referer('cm_scanner_nonce', 'nonce');

        if (!current_user_can('manage_options')) {
            wp_die(__('You do not have sufficient permissions to access this page.', 'cookie-manager'));
        }

        $scan_id = sanitize_text_field($_POST['scan_id'] ?? '');

        if (empty($scan_id)) {
            wp_send_json_error(array('message' => __('Scan ID required.', 'cookie-manager')));
        }

        $status = get_transient('cm_scan_status_' . $scan_id);

        if ($status) {
            $status['status'] = 'running';
            unset($status['paused_at']);
            set_transient('cm_scan_status_' . $scan_id, $status, HOUR_IN_SECONDS);

            wp_send_json_success(array('message' => __('Scan resumed.', 'cookie-manager')));
        } else {
            wp_send_json_error(array('message' => __('Scan not found.', 'cookie-manager')));
        }
    }
}
