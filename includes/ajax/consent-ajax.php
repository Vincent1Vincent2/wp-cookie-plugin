<?php

/**
 * Cookie Consent AJAX Handlers - Enhanced for GDPR Compliance
 * File: ajax/consent.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class Cookie_Consent_Ajax
{
    private $consent;

    /**
     * Constructor - Accept consent instance as parameter
     */
    public function __construct($consent_instance = null)
    {
        // Accept consent instance to avoid circular dependency
        $this->consent = $consent_instance;
        $this->registerHandlers();
    }

    /**
     * Register AJAX handlers
     */
    private function registerHandlers()
    {
        // Admin-only consent AJAX handlers
        add_action('wp_ajax_cm_get_consent_details', array($this, 'ajaxGetConsentDetails'));
        add_action('wp_ajax_cm_delete_consent_log', array($this, 'ajaxDeleteConsentLog'));
        add_action('wp_ajax_cm_delete_consent_logs', array($this, 'ajaxDeleteConsentLogs'));
        add_action('wp_ajax_cm_get_group_individual_records', array($this, 'ajaxGetGroupIndividualRecords'));
        add_action('wp_ajax_cm_export_selected_consent', array($this, 'ajaxExportSelectedConsent'));
        add_action('wp_ajax_cm_export_consent_log', array($this, 'ajaxExportConsentLog'));
        add_action('wp_ajax_cm_clear_consent_log', array($this, 'ajaxClearConsentLog'));
        add_action('wp_ajax_cm_import_consent_data', array($this, 'ajaxImportConsentData'));
        add_action('wp_ajax_cm_get_consent_statistics', array($this, 'ajaxGetConsentStatistics'));
        add_action('wp_ajax_cm_anonymize_old_records', array($this, 'ajaxAnonymizeOldRecords'));
        add_action('wp_ajax_cm_delete_old_records', array($this, 'ajaxDeleteOldRecords'));
        add_action('wp_ajax_cm_verify_data_integrity', array($this, 'ajaxVerifyDataIntegrity'));
        add_action('wp_ajax_cm_generate_compliance_report', array($this, 'ajaxGenerateComplianceReport'));
        add_action('wp_ajax_cm_bulk_update_consent_status', array($this, 'ajaxBulkUpdateConsentStatus'));
        add_action('wp_ajax_cm_get_gdpr_compliance_status', array($this, 'ajaxGetGDPRComplianceStatus'));

        // Frontend consent saving (support both nonce types for compatibility)
        add_action('wp_ajax_cm_save_consent', array($this, 'ajaxSaveConsent'));
        add_action('wp_ajax_nopriv_cm_save_consent', array($this, 'ajaxSaveConsent'));

        // Cookie reporting handlers
        add_action('wp_ajax_cm_report_cookies', array($this, 'ajaxReportCookies'));
        add_action('wp_ajax_nopriv_cm_report_cookies', array($this, 'ajaxReportCookies'));

        // Blocked cookie reporting
        add_action('wp_ajax_cm_report_blocked_cookie', array($this, 'ajaxReportBlockedCookie'));
        add_action('wp_ajax_nopriv_cm_report_blocked_cookie', array($this, 'ajaxReportBlockedCookie'));
    }

    /**
     * AJAX: Get consent details for modal
     */
    public function ajaxGetConsentDetails()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $log_id = intval($_POST['log_id']);

        $log = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM $consent_table WHERE id = %d",
            $log_id
        ));

        if (!$log) {
            wp_send_json_error(array('message' => __('Consent record not found.', 'cookie-manager')));
        }

        $consent_data = json_decode($log->consent_data, true);
        $browser_info = $this->parseBrowserInfo($log->user_agent);

        // Enhanced details with more user data
        ob_start(); ?>

        <div class="cm-consent-details">
            <div class="cm-detail-section">
                <h4><?php _e('Basic Information', 'cookie-manager'); ?></h4>
                <table class="cm-detail-table">
                    <tr>
                        <td><strong><?php _e('Date & Time:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html(mysql2date('F j, Y g:i a', $log->consent_date)); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('IP Address:', 'cookie-manager'); ?></strong></td>
                        <td>
                            <?php echo esc_html($log->user_ip); ?>
                            <?php if ($this->isPrivateIP($log->user_ip)): ?>
                                <span class="cm-ip-badge cm-ip-private"><?php _e('Private IP', 'cookie-manager'); ?></span>
                            <?php endif; ?>
                            <br><small><?php _e('Geolocation:', 'cookie-manager'); ?> <?php echo esc_html($this->getIPLocation($log->user_ip)); ?></small>
                        </td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Record ID:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($log->id); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('User ID:', 'cookie-manager'); ?></strong></td>
                        <td>
                            <?php if (!empty($log->user_id)): ?>
                                <?php
                                $user = get_user_by('id', $log->user_id);
                                if ($user) {
                                    echo esc_html($user->display_name) . ' (' . esc_html($user->user_email) . ')';
                                } else {
                                    echo esc_html($log->user_id) . ' (user deleted)';
                                }
                                ?>
                            <?php else: ?>
                                <?php _e('Anonymous User', 'cookie-manager'); ?>
                            <?php endif; ?>
                        </td>
                    </tr>
                </table>
            </div>

            <div class="cm-detail-section">
                <h4><?php _e('Browser & Device Information', 'cookie-manager'); ?></h4>
                <table class="cm-detail-table">
                    <tr>
                        <td><strong><?php _e('Browser:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($browser_info['browser'] . ' ' . $browser_info['version']); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Operating System:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($browser_info['os']); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Device Type:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($this->getDeviceType($log->user_agent)); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Screen Resolution:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html(($log->screen_resolution)); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('User Agent:', 'cookie-manager'); ?></strong></td>
                        <td><code style="word-break: break-all;"><?php echo esc_html($log->user_agent); ?></code></td>
                    </tr>
                </table>
            </div>

            <div class="cm-detail-section">
                <h4><?php _e('Consent Choices', 'cookie-manager'); ?></h4>
                <div class="cm-consent-choices">
                    <?php foreach ($consent_data as $category => $allowed): ?>
                        <div class="cm-consent-choice">
                            <span class="cm-consent-category"><?php echo esc_html(ucfirst($category)); ?>:</span>
                            <span class="cm-consent-value <?php echo $allowed ? 'allowed' : 'denied'; ?>">
                                <?php echo $allowed ? __('Allowed', 'cookie-manager') : __('Denied', 'cookie-manager'); ?>
                            </span>
                            <?php if ($allowed): ?>
                                <span class="cm-consent-icon">✅</span>
                            <?php else: ?>
                                <span class="cm-consent-icon">❌</span>
                            <?php endif; ?>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>

            <div class="cm-detail-section">
                <h4><?php _e('Technical Data', 'cookie-manager'); ?></h4>
                <table class="cm-detail-table">
                    <tr>
                        <td><strong><?php _e('Referrer:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($this->getReferrer($log->user_agent)); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Language:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($this->getBrowserLanguage($log->user_agent)); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Timezone:', 'cookie-manager'); ?></strong></td>
                        <td><?php echo esc_html($log->timezone); ?></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Page URL:', 'cookie-manager'); ?></strong></td>
                        <td>
                            <?php if (!empty($log->page_url)): ?>
                                <a href="<?php echo esc_url($log->page_url); ?>" target="_blank"><?php echo esc_html($log->page_url); ?></a>
                            <?php else: ?>
                                <?php _e('Not recorded', 'cookie-manager'); ?>
                            <?php endif; ?>
                        </td>
                    </tr>
                </table>
            </div>

            <div class="cm-detail-section">
                <h4><?php _e('Privacy & Compliance', 'cookie-manager'); ?></h4>
                <table class="cm-detail-table">
                    <tr>
                        <td><strong><?php _e('Record Hash:', 'cookie-manager'); ?></strong></td>
                        <td><code><?php echo esc_html($this->generateRecordHash($log)); ?></code></td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('Data Retention:', 'cookie-manager'); ?></strong></td>
                        <td>
                            <?php
                            $created = new DateTime($log->consent_date);
                            $now = new DateTime();
                            $age = $now->diff($created);
                            echo sprintf(__('%d days old', 'cookie-manager'), $age->days);
                            ?>
                        </td>
                    </tr>
                    <tr>
                        <td><strong><?php _e('GDPR Status:', 'cookie-manager'); ?></strong></td>
                        <td>
                            <?php if ($this->checkRecordGDPRCompliance($log)): ?>
                                <span style="color: #46b450;">✅ <?php _e('Compliant', 'cookie-manager'); ?></span>
                            <?php else: ?>
                                <span style="color: #dc3232;">⚠️ <?php _e('Needs Attention', 'cookie-manager'); ?></span>
                            <?php endif; ?>
                        </td>
                    </tr>
                </table>
            </div>

            <div class="cm-detail-section">
                <h4><?php _e('Raw Data', 'cookie-manager'); ?></h4>
                <textarea class="cm-raw-data" readonly style="width: 100%; height: 120px; font-family: monospace; font-size: 12px;"><?php echo esc_textarea(wp_json_encode(array(
                                                                                                                                        'consent_data' => $consent_data,
                                                                                                                                        'browser_info' => $browser_info,
                                                                                                                                        'ip_info' => array(
                                                                                                                                            'address' => $log->user_ip,
                                                                                                                                            'is_private' => $this->isPrivateIP($log->user_ip),
                                                                                                                                            'location' => $this->getIPLocation($log->user_ip)
                                                                                                                                        )
                                                                                                                                    ), JSON_PRETTY_PRINT)); ?></textarea>
            </div>
        </div>

        <style>
            .cm-detail-table {
                width: 100%;
                border-collapse: collapse;
                margin: 10px 0;
            }

            .cm-detail-table td {
                padding: 8px;
                border-bottom: 1px solid #eee;
                vertical-align: top;
            }

            .cm-detail-table td:first-child {
                width: 30%;
                font-weight: 600;
            }

            .cm-consent-choice {
                display: flex;
                align-items: center;
                padding: 8px;
                margin: 5px 0;
                background: #f9f9f9;
                border-radius: 4px;
            }

            .cm-consent-category {
                flex: 1;
                font-weight: 600;
                text-transform: capitalize;
            }

            .cm-consent-value {
                margin-right: 10px;
                padding: 2px 8px;
                border-radius: 3px;
                font-size: 12px;
                font-weight: 600;
            }

            .cm-consent-value.allowed {
                background: #46b450;
                color: white;
            }

            .cm-consent-value.denied {
                background: #dc3232;
                color: white;
            }

            .cm-consent-icon {
                font-size: 16px;
            }

            .cm-ip-badge {
                background: #666;
                color: white;
                padding: 2px 6px;
                border-radius: 3px;
                font-size: 10px;
                margin-left: 5px;
            }
        </style>

<?php $html = ob_get_clean();

        wp_send_json_success(array('html' => $html));
    }

    /**
     * AJAX: Delete single consent log
     */
    public function ajaxDeleteConsentLog()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $log_id = intval($_POST['log_id']);

        $result = $wpdb->delete(
            $consent_table,
            array('id' => $log_id),
            array('%d')
        );

        if ($result !== false) {
            wp_send_json_success(array('message' => __('Consent record deleted.', 'cookie-manager')));
        } else {
            wp_send_json_error(array('message' => __('Failed to delete consent record.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Delete multiple consent logs
     */
    public function ajaxDeleteConsentLogs()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $log_ids = explode(',', sanitize_text_field($_POST['log_ids']));
        $log_ids = array_map('intval', $log_ids);

        if (empty($log_ids)) {
            wp_send_json_error(array('message' => __('No records selected.', 'cookie-manager')));
        }

        $placeholders = implode(',', array_fill(0, count($log_ids), '%d'));
        $result = $wpdb->query(
            $wpdb->prepare(
                "DELETE FROM $consent_table WHERE id IN ($placeholders)",
                $log_ids
            )
        );

        if ($result !== false) {
            wp_send_json_success(array(
                'message' => sprintf(__('%d consent records deleted.', 'cookie-manager'), $result),
                'deleted_count' => $result
            ));
        } else {
            wp_send_json_error(array('message' => __('Failed to delete consent records.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Get individual records for a consent group
     */
    public function ajaxGetGroupIndividualRecords()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $consent_data = sanitize_text_field($_POST['consent_data']);

        // Debug: Log what we're searching for
        error_log('Cookie Manager: Searching for consent_data: ' . $consent_data);

        // First try exact match
        $records = $wpdb->get_results(
            $wpdb->prepare(
                "SELECT * FROM $consent_table WHERE consent_data = %s ORDER BY consent_date DESC LIMIT 50",
                $consent_data
            )
        );

        error_log('Cookie Manager: Exact match found: ' . count($records) . ' records');
        if (!empty($records)) {
            foreach ($records as $rec) {
                error_log('Exact Match Record: ' . print_r($rec, true));
            }
        }

        // If no exact match, try different approaches
        if (empty($records)) {
            error_log('Cookie Manager: No exact match found, trying other methods');

            // Try without escaped quotes
            $unescaped_data = stripslashes($consent_data);
            if ($unescaped_data !== $consent_data) {
                error_log('Cookie Manager: Trying unescaped version: ' . $unescaped_data);
                $records = $wpdb->get_results(
                    $wpdb->prepare(
                        "SELECT * FROM $consent_table WHERE consent_data = %s ORDER BY consent_date DESC LIMIT 50",
                        $unescaped_data
                    )
                );
                error_log('Cookie Manager: Unescaped match found: ' . count($records) . ' records');
                if (!empty($records)) {
                    foreach ($records as $rec) {
                        error_log('Unescaped Match Record: ' . print_r($rec, true));
                    }
                }
            }

            // If still no match, try normalized JSON comparison
            if (empty($records)) {
                error_log('Cookie Manager: Trying normalized JSON comparison');

                // Get all records and compare normalized JSON
                $all_records = $wpdb->get_results(
                    "SELECT * FROM $consent_table ORDER BY consent_date DESC"
                );

                error_log('Cookie Manager: Retrieved ' . count($all_records) . ' total records for normalization');
                $search_data = json_decode($consent_data, true);
                if (json_last_error() !== JSON_ERROR_NONE) {
                    error_log('Cookie Manager: Invalid JSON in input: ' . json_last_error_msg());
                }

                $matching_records = array();

                foreach ($all_records as $record) {
                    $record_data = json_decode($record->consent_data, true);

                    if (json_last_error() !== JSON_ERROR_NONE) {
                        error_log('Cookie Manager: Invalid JSON in DB record ID ' . $record->id . ': ' . json_last_error_msg());
                        continue;
                    }

                    // Compare arrays instead of JSON strings
                    if ($record_data && $search_data && $this->arraysEqual($record_data, $search_data)) {
                        $matching_records[] = $record;
                        error_log('Cookie Manager: Normalized match found - Record ID: ' . $record->id);
                        if (count($matching_records) >= 50) break; // Limit results
                    }
                }

                $records = $matching_records;
                error_log('Cookie Manager: Normalized search found: ' . count($records) . ' records');
            }
        }

        if ($wpdb->last_error) {
            error_log('Cookie Manager: DB error: ' . $wpdb->last_error);
            wp_send_json_error('Database error: ' . $wpdb->last_error);
            return;
        }

        $formatted_records = array();

        foreach ($records as $record) {
            $browser_info = $this->parseBrowserInfo($record->user_agent);
            $formatted = array(
                'id' => $record->id,
                'consent_date' => mysql2date('M j, Y g:i a', $record->consent_date),
                'user_ip' => $record->user_ip,
                'browser_info' => ($browser_info['browser'] ?? 'Unknown') . ' ' . ($browser_info['version'] ?? ''),
                'user_agent' => $record->user_agent,
                'is_private_ip' => $this->isPrivateIP($record->user_ip),
                'device_type' => $this->getDeviceType($record->user_agent),
                'location' => $this->getIPLocation($record->user_ip)
            );

            error_log('Formatted Record: ' . print_r($formatted, true));
            $formatted_records[] = $formatted;
        }

        error_log('Cookie Manager: Returning ' . count($formatted_records) . ' formatted records');
        wp_send_json_success($formatted_records);
    }
    /**
     * AJAX: Save consent - Enhanced with more user data (SQLite compatible)
     */
    public function ajaxSaveConsent()
    {
        // Support both nonce types for compatibility
        $nonce_valid = false;
        if (isset($_POST['nonce'])) {
            $nonce_valid = wp_verify_nonce($_POST['nonce'], 'cm_frontend_nonce') ||
                wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce');
        }

        if (!$nonce_valid) {
            wp_send_json_error(array('message' => __('Security check failed.', 'cookie-manager')));
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';

        try {
            // Get basic user data
            $user_ip = $this->getUserIP();
            $user_agent = sanitize_text_field($_SERVER['HTTP_USER_AGENT'] ?? '');
            $user_id = get_current_user_id();
            $page_url = sanitize_url($_POST['page_url'] ?? $_SERVER['REQUEST_URI'] ?? '');
            $referrer = sanitize_url($_SERVER['HTTP_REFERER'] ?? '');
            $browser_language = sanitize_text_field($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '');
            $timezone = sanitize_text_field($_POST['timezone'] ?? '');
            $screen_resolution = sanitize_text_field($_POST['screen_resolution'] ?? '');



            // Get consent data
            $consent_json = isset($_POST['consent']) ? $_POST['consent'] : (isset($_POST['consent_data']) ? $_POST['consent_data'] : '{}');
            $consent_data = json_decode(stripslashes($consent_json), true);

            // Sanitize consent data
            $sanitized_consent = array();
            if (is_array($consent_data)) {
                foreach ($consent_data as $key => $value) {
                    $sanitized_consent[sanitize_text_field($key)] = (bool) $value;
                }
            }

            // Ensure necessary is always true
            $sanitized_consent['necessary'] = true;

            // Enhanced data collection
            $enhanced_data = array(
                'consent_choices' => $sanitized_consent,
                'browser_info' => method_exists($this, 'parseBrowserInfo') ? $this->parseBrowserInfo($user_agent) : null,
                'device_info' => method_exists($this, 'getDeviceType') ? $this->getDeviceType($user_agent) : null,
                'screen_resolution' => sanitize_text_field($_POST['screen_resolution'] ?? ''),
                'timezone' => sanitize_text_field($_POST['timezone'] ?? ''),
                'language' => substr($browser_language, 0, 5),
                'do_not_track' => sanitize_text_field($_SERVER['HTTP_DNT'] ?? ''),
                'ip_location' => method_exists($this, 'getIPLocation') ? $this->getIPLocation($user_ip) : null,
                'referrer' => $referrer,
                'session_data' => array(
                    'pages_visited' => intval($_POST['pages_visited'] ?? 1),
                    'time_on_site' => intval($_POST['time_on_site'] ?? 0),
                    'return_visitor' => (bool) ($_POST['return_visitor'] ?? false)
                )
            );

            // Get table columns in a database-agnostic way
            $columns = $this->getTableColumnsSafe($consent_table);

            // Prepare data based on available columns
            $data = array();
            $format = array();

            // Common fields
            $this->addColumnIfExists($columns, $data, $format, 'user_id', $user_id ?: null, '%d');
            $this->addColumnIfExists($columns, $data, $format, 'ip_address', $user_ip, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'user_ip', $user_ip, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'user_agent', $user_agent, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'consent_data', wp_json_encode($sanitized_consent), '%s');

            // Timestamp fields
            $current_time = current_time('mysql');
            $this->addColumnIfExists($columns, $data, $format, 'timestamp', $current_time, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'consent_date', $current_time, '%s');

            // Enhanced data
            $this->addColumnIfExists($columns, $data, $format, 'enhanced_data', wp_json_encode($enhanced_data), '%s');

            // Additional fields
            $this->addColumnIfExists($columns, $data, $format, 'page_url', $page_url, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'referrer', $referrer, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'browser_language', $browser_language, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'gdpr_version', '2.1', '%s');
            $this->addColumnIfExists($columns, $data, $format, 'timezone', $timezone, '%s');
            $this->addColumnIfExists($columns, $data, $format, 'screen_resolution', $screen_resolution, '%s');



            // Insert the data
            $result = $wpdb->insert($consent_table, $data, $format);

            if ($result === false) {
                error_log('Cookie Manager: Database insert failed - ' . $wpdb->last_error);
                wp_send_json_error(array('message' => __('Failed to save consent.', 'cookie-manager')));
            }

            // Update user meta if logged in
            if ($user_id) {
                update_user_meta($user_id, 'cm_consent', $sanitized_consent);
                update_user_meta($user_id, 'cm_consent_timestamp', $current_time);
                update_user_meta($user_id, 'cm_enhanced_data', $enhanced_data);
            }

            // Trigger action for other plugins
            do_action('cm_consent_saved', $sanitized_consent, $user_id, $user_ip, $enhanced_data);

            wp_send_json_success(array(
                'message' => __('Consent saved successfully', 'cookie-manager'),
                'consent_id' => $wpdb->insert_id,
                'consent_data' => $sanitized_consent,
                'enhanced_data' => $enhanced_data
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Save consent error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to save consent.', 'cookie-manager')));
        }
    }

    /**
     * Get table columns in a database-agnostic way
     */
    private function getTableColumnsSafe($table_name)
    {
        global $wpdb;

        // First try the universal LIMIT 0 approach
        $columns = array();
        $result = $wpdb->get_results("SELECT * FROM $table_name LIMIT 0", ARRAY_A);

        if ($result && isset($result[0])) {
            return array_keys($result[0]);
        }

        // If that failed, try database-specific approaches
        try {
            // Check database type safely
            $db_type = '';
            if (isset($wpdb->use_mysqli) && $wpdb->use_mysqli) {
                $db_type = 'mysql';
            } elseif (defined('DB_ENGINE') && DB_ENGINE === 'sqlite') {
                $db_type = 'sqlite';
            }

            // MySQL/MariaDB approach
            if ($db_type === 'mysql') {
                $columns = $wpdb->get_col("SHOW COLUMNS FROM $table_name");
            }
            // SQLite approach
            elseif ($db_type === 'sqlite') {
                $create_table = $wpdb->get_var(
                    $wpdb->prepare(
                        "SELECT sql FROM sqlite_master WHERE type='table' AND name=%s",
                        $table_name
                    )
                );

                if ($create_table) {
                    // Parse the CREATE TABLE statement to get columns
                    preg_match_all('/`?(\w+)`?\s+([^,\s]+)/', $create_table, $matches);
                    if (!empty($matches[1])) {
                        $columns = $matches[1];
                    }
                }
            }
        } catch (Exception $e) {
            error_log("Cookie Manager: Error getting columns for $table_name - " . $e->getMessage());
        }

        return $columns ?: array();
    }

    /**
     * Helper to safely add column data if it exists
     */
    private function addColumnIfExists($columns, &$data, &$format, $column, $value, $format_type)
    {
        if (in_array($column, $columns)) {
            $data[$column] = $value;
            $format[] = $format_type;
        }
    }
    /**
     * AJAX: Get consent statistics
     */
    public function ajaxGetConsentStatistics()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $date_range = intval($_POST['date_range'] ?? 30);

        $start_date = date('Y-m-d H:i:s', strtotime("-{$date_range} days"));

        // Get total records
        $total_records = $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM $consent_table WHERE consent_date >= %s",
            $start_date
        ));

        // Get category breakdown
        $categories = array();
        $records = $wpdb->get_results($wpdb->prepare(
            "SELECT consent_data FROM $consent_table WHERE consent_date >= %s",
            $start_date
        ));

        foreach ($records as $record) {
            $data = json_decode($record->consent_data, true);
            if (is_array($data)) {
                foreach ($data as $category => $allowed) {
                    if (!isset($categories[$category])) {
                        $categories[$category] = array('accepted' => 0, 'rejected' => 0);
                    }
                    if ($allowed) {
                        $categories[$category]['accepted']++;
                    } else {
                        $categories[$category]['rejected']++;
                    }
                }
            }
        }

        // Get timeline data
        $timeline = $wpdb->get_results($wpdb->prepare(
            "SELECT DATE(consent_date) as date, COUNT(*) as count 
             FROM $consent_table 
             WHERE consent_date >= %s 
             GROUP BY DATE(consent_date) 
             ORDER BY date",
            $start_date
        ));

        $timeline_data = array();
        foreach ($timeline as $day) {
            $timeline_data[$day->date] = array('total' => intval($day->count));
        }

        wp_send_json_success(array(
            'total_records' => intval($total_records),
            'accepted_consents' => array_sum(array_column($categories, 'accepted')),
            'rejected_consents' => array_sum(array_column($categories, 'rejected')),
            'categories' => $categories,
            'timeline' => $timeline_data,
            'current_month' => $wpdb->get_var($wpdb->prepare(
                "SELECT COUNT(*) FROM $consent_table WHERE consent_date >= %s",
                date('Y-m-01 00:00:00')
            ))
        ));
    }

    /**
     * AJAX: Anonymize old records
     */
    public function ajaxAnonymizeOldRecords()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $days_old = intval($_POST['days_old']);

        if ($days_old < 30) {
            wp_send_json_error(array('message' => __('Minimum age for anonymization is 30 days.', 'cookie-manager')));
        }

        $cutoff_date = date('Y-m-d H:i:s', strtotime("-{$days_old} days"));

        // Anonymize IP addresses and remove enhanced data
        $result = $wpdb->query($wpdb->prepare(
            "UPDATE $consent_table 
             SET user_ip = '0.0.0.0', 
                 ip_address = '0.0.0.0',
                 user_agent = 'Anonymized',
                 enhanced_data = NULL,
                 referrer = NULL,
                 browser_language = NULL
             WHERE consent_date < %s 
             AND user_ip != '0.0.0.0'",
            $cutoff_date
        ));

        if ($result !== false) {
            wp_send_json_success(array(
                'message' => sprintf(__('%d records anonymized successfully.', 'cookie-manager'), $result),
                'anonymized_count' => $result
            ));
        } else {
            wp_send_json_error(array('message' => __('Failed to anonymize records.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Delete old records
     */
    public function ajaxDeleteOldRecords()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $days_old = intval($_POST['days_old']);

        if ($days_old < 365) {
            wp_send_json_error(array('message' => __('Minimum age for deletion is 365 days for compliance.', 'cookie-manager')));
        }

        $cutoff_date = date('Y-m-d H:i:s', strtotime("-{$days_old} days"));

        $result = $wpdb->query($wpdb->prepare(
            "DELETE FROM $consent_table WHERE consent_date < %s",
            $cutoff_date
        ));

        if ($result !== false) {
            wp_send_json_success(array(
                'message' => sprintf(__('%d old records deleted successfully.', 'cookie-manager'), $result),
                'deleted_count' => $result
            ));
        } else {
            wp_send_json_error(array('message' => __('Failed to delete old records.', 'cookie-manager')));
        }
    }

    /**
     * AJAX: Verify data integrity
     */
    public function ajaxVerifyDataIntegrity()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';
        $issues = array();

        // Check for invalid JSON in consent_data
        $invalid_json = $wpdb->get_var(
            "SELECT COUNT(*) FROM $consent_table WHERE consent_data = '' OR consent_data IS NULL OR consent_data = '{}'"
        );

        if ($invalid_json > 0) {
            $issues[] = sprintf(__('%d records with invalid or empty consent data', 'cookie-manager'), $invalid_json);
        }

        // Check for missing IP addresses
        $missing_ips = $wpdb->get_var(
            "SELECT COUNT(*) FROM $consent_table WHERE (user_ip = '' OR user_ip IS NULL) AND (ip_address = '' OR ip_address IS NULL)"
        );

        if ($missing_ips > 0) {
            $issues[] = sprintf(__('%d records with missing IP addresses', 'cookie-manager'), $missing_ips);
        }

        // Check for duplicate records
        $duplicates = $wpdb->get_var(
            "SELECT COUNT(*) - COUNT(DISTINCT CONCAT(user_ip, user_agent, consent_data, DATE(consent_date))) FROM $consent_table"
        );

        if ($duplicates > 0) {
            $issues[] = sprintf(__('%d potential duplicate records found', 'cookie-manager'), $duplicates);
        }

        // Check retention compliance
        $old_records = $wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM $consent_table WHERE consent_date < %s",
            date('Y-m-d H:i:s', strtotime('-3 years'))
        ));

        if ($old_records > 0) {
            $issues[] = sprintf(__('%d records older than 3 years (retention concern)', 'cookie-manager'), $old_records);
        }

        wp_send_json_success(array(
            'issues' => $issues,
            'total_records' => $wpdb->get_var("SELECT COUNT(*) FROM $consent_table"),
            'checked_at' => current_time('mysql')
        ));
    }

    /**
     * AJAX: Generate compliance report
     */
    public function ajaxGenerateComplianceReport()
    {
        if (!current_user_can('manage_options') || !wp_verify_nonce($_POST['nonce'], 'cm_consent_nonce')) {
            wp_die('Unauthorized');
        }

        $start_date = sanitize_text_field($_POST['start_date']);
        $end_date = sanitize_text_field($_POST['end_date']);

        $report_data = $this->generateGDPRReport($start_date, $end_date);

        // Create downloadable report
        $this->downloadComplianceReport($report_data, $start_date, $end_date);
    }

    /**
     * AJAX: Report cookies from frontend with SQLite compatibility
     */
    public function ajaxReportCookies()
    {
        // Verify nonce
        if (!wp_verify_nonce($_POST['nonce'], 'cm_frontend_nonce')) {
            wp_send_json_error(array('message' => __('Security check failed.', 'cookie-manager')));
        }

        global $wpdb;
        $cookies_table = $wpdb->prefix . 'cm_cookies';

        try {
            // Get new data structure
            $cookies_json = isset($_POST['cookies']) ? $_POST['cookies'] : '[]';
            $cookie_details_json = isset($_POST['cookie_details']) ? $_POST['cookie_details'] : '[]';
            $blocked_cookies_json = isset($_POST['blocked_cookies']) ? $_POST['blocked_cookies'] : '[]';
            $immediate_blocked_json = isset($_POST['immediate_blocked']) ? $_POST['immediate_blocked'] : '[]';
            $url = sanitize_url($_POST['url'] ?? '');
            $user_agent = sanitize_text_field($_POST['user_agent'] ?? '');
            $consent_status_json = isset($_POST['consent_status']) ? $_POST['consent_status'] : '{}';
            $timestamp = current_time('mysql');

            // Decode JSON data
            $cookies = json_decode(stripslashes($cookies_json), true);
            $cookie_details = json_decode(stripslashes($cookie_details_json), true);
            $blocked_cookies = json_decode(stripslashes($blocked_cookies_json), true);
            $immediate_blocked = json_decode(stripslashes($immediate_blocked_json), true);
            $consent_status = json_decode(stripslashes($consent_status_json), true);

            if (!is_array($cookies)) $cookies = array();
            if (!is_array($cookie_details)) $cookie_details = array();
            if (!is_array($blocked_cookies)) $blocked_cookies = array();
            if (!is_array($immediate_blocked)) $immediate_blocked = array();
            if (!is_array($consent_status)) $consent_status = array();

            $processed_count = 0;
            $blocked_count = 0;

            $columns = $this->getTableColumns($cookies_table);

            // Process regular cookies with details
            foreach ($cookie_details as $cookie) {
                if (!isset($cookie['name']) || empty($cookie['name'])) {
                    continue;
                }

                $cookie_name = sanitize_text_field($cookie['name']);

                // Check if cookie already exists
                $existing = $wpdb->get_var($wpdb->prepare(
                    "SELECT id FROM $cookies_table WHERE name = %s",
                    $cookie_name
                ));


                if (!$existing) {
                    // Use provided category or auto-categorize
                    $category = isset($cookie['category']) ? sanitize_text_field($cookie['category']) : $this->categorizeCookie($cookie_name);
                    $provider = $this->identifyProvider($cookie_name);

                    // Prepare insert data - only use existing columns
                    $insert_data = array(
                        'name' => $cookie_name,
                        'description' => $this->generateCookieDescription($cookie_name, $category),
                        'category' => $category,
                        'domain' => sanitize_text_field($cookie['domain'] ?? ''),
                        'path' => '/',
                        'secure' => isset($cookie['secure']) ? (bool) $cookie['secure'] : false,
                        'httponly' => isset($cookie['httponly']) ? (bool) $cookie['httponly'] : false,
                        'provider' => $provider,
                        'found_on_pages' => wp_json_encode(array($url)),
                        'detection_method' => 'frontend_scan',
                        'is_scanned' => 1,
                        'status' => 'pending',
                        'last_seen' => $timestamp,
                        'created_at' => $timestamp
                    );

                    $insert_format = array('%s', '%s', '%s', '%s', '%s', '%d', '%d', '%s', '%s', '%s', '%d', '%s', '%s', '%s');

                    // Add optional columns if they exist
                    if (in_array('size', $columns)) {
                        $insert_data['size'] = isset($cookie['size']) ? intval($cookie['size']) : 0;
                        $insert_format[] = '%d';
                    }

                    if (in_array('is_third_party', $columns)) {
                        $insert_data['is_third_party'] = isset($cookie['isThirdParty']) ? (bool) $cookie['isThirdParty'] : false;
                        $insert_format[] = '%d';
                    }

                    if (in_array('is_blocked', $columns)) {
                        $insert_data['is_blocked'] = isset($cookie['isBlocked']) ? (bool) $cookie['isBlocked'] : false;
                        $insert_format[] = '%d';
                    }

                    // Insert new cookie
                    $result = $wpdb->insert($cookies_table, $insert_data, $insert_format);

                    if ($result) {
                        $processed_count++;
                    }
                } else {
                    // Update existing cookie
                    $existing_pages = $wpdb->get_var($wpdb->prepare(
                        "SELECT found_on_pages FROM $cookies_table WHERE id = %d",
                        $existing
                    ));

                    $pages = json_decode($existing_pages, true) ?: array();
                    if (!in_array($url, $pages)) {
                        $pages[] = $url;
                    }

                    $update_data = array(
                        'found_on_pages' => wp_json_encode($pages),
                        'last_seen' => $timestamp
                    );
                    $update_format = array('%s', '%s');

                    // Add optional columns if they exist
                    if (in_array('size', $columns)) {
                        $insert_data['size'] = isset($cookie['size']) ? intval($cookie['size']) : 0;
                        $insert_format[] = '%d';
                    }

                    if (in_array('is_third_party', $columns)) {
                        $update_data['is_third_party'] = isset($cookie['isThirdParty']) ? (bool) $cookie['isThirdParty'] : false;
                        $update_format[] = '%d';
                    }

                    if (in_array('is_blocked', $columns)) {
                        $update_data['is_blocked'] = isset($cookie['isBlocked']) ? (bool) $cookie['isBlocked'] : false;
                        $update_format[] = '%d';
                    }

                    $wpdb->update(
                        $cookies_table,
                        $update_data,
                        array('id' => $existing),
                        $update_format,
                        array('%d')
                    );
                }
            }

            // Process blocked cookies and immediate blocked
            $all_blocked = array_merge($blocked_cookies, $immediate_blocked);
            foreach ($all_blocked as $blocked_cookie) {
                if (!isset($blocked_cookie['name']) || empty($blocked_cookie['name'])) {
                    continue;
                }

                $cookie_name = sanitize_text_field($blocked_cookie['name']);

                // Check if cookie already exists
                $existing = $wpdb->get_var($wpdb->prepare(
                    "SELECT id FROM $cookies_table WHERE name = %s",
                    $cookie_name
                ));

                if (!$existing) {
                    $category = isset($blocked_cookie['category']) ? sanitize_text_field($blocked_cookie['category']) : $this->categorizeCookie($cookie_name);
                    $provider = $this->identifyProvider($cookie_name);
                    $domain = isset($blocked_cookie['domain']) ? sanitize_text_field($blocked_cookie['domain']) : '';
                    $source = isset($blocked_cookie['source']) ? sanitize_text_field($blocked_cookie['source']) : 'frontend_blocker';

                    // Insert blocked cookie
                    $insert_data = array(
                        'name' => $cookie_name,
                        'description' => $this->generateCookieDescription($cookie_name, $category),
                        'category' => $category,
                        'domain' => $domain,
                        'path' => '/',
                        'secure' => false,
                        'httponly' => false,
                        'provider' => $provider,
                        'found_on_pages' => wp_json_encode(array($url)),
                        'detection_method' => $source,
                        'is_scanned' => 1,
                        'status' => 'blocked',
                        'last_seen' => $timestamp,
                        'created_at' => $timestamp
                    );

                    $insert_format = array('%s', '%s', '%s', '%s', '%s', '%d', '%d', '%s', '%s', '%s', '%d', '%s', '%s', '%s');

                    // Add optional columns if they exist
                    if (in_array('is_third_party', $columns)) {
                        $insert_data['is_third_party'] = isset($blocked_cookie['isThirdParty']) ? (bool) $blocked_cookie['isThirdParty'] : true;
                        $insert_format[] = '%d';
                    }

                    if (in_array('is_blocked', $columns)) {
                        $insert_data['is_blocked'] = true;
                        $insert_format[] = '%d';
                    }

                    $result = $wpdb->insert($cookies_table, $insert_data, $insert_format);

                    if ($result) {
                        $blocked_count++;
                    }
                } else {
                    // Update existing blocked cookie
                    $update_data = array(
                        'status' => 'blocked',
                        'last_seen' => $timestamp
                    );
                    $update_format = array('%s', '%s');

                    if (in_array('is_blocked', $columns)) {
                        $update_data['is_blocked'] = true;
                        $update_format[] = '%d';
                    }

                    $wpdb->update(
                        $cookies_table,
                        $update_data,
                        array('id' => $existing),
                        $update_format,
                        array('%d')
                    );
                }
            }

            // Store consent status for this session
            if (!empty($consent_status)) {
                update_option('cm_last_consent_status', wp_json_encode($consent_status));
                update_option('cm_last_consent_timestamp', $timestamp);
                update_option('cm_last_consent_url', $url);
                update_option('cm_last_consent_user_agent', $user_agent);
            }

            error_log('Cookie Manager: Processed ' . $processed_count . ' new cookies and ' . $blocked_count . ' blocked cookies from ' . $url);

            wp_send_json_success(array(
                'message' => sprintf(__('%d new items detected and saved, %d blocked items recorded.', 'cookie-manager'), $processed_count, $blocked_count),
                'processed_count' => $processed_count,
                'blocked_count' => $blocked_count,
                'total_cookies' => count($cookie_details),
                'total_blocked' => count($all_blocked),
                'consent_status' => $consent_status
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Report cookies error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to process cookies.', 'cookie-manager')));
        }
    }

    /**
     * Get table columns in a completely database-agnostic way
     */
    private function getTableColumns($table_name)
    {
        global $wpdb;

        // First try the universal LIMIT 0 approach
        $columns = array();
        $result = $wpdb->get_results("SELECT * FROM $table_name LIMIT 0", ARRAY_A);

        if ($result && isset($result[0])) {
            return array_keys($result[0]);
        }

        // If that failed, try database-specific approaches
        try {
            // Check database type safely
            $db_type = '';
            if (isset($wpdb->use_mysqli) && $wpdb->use_mysqli) {
                $db_type = 'mysql';
            } elseif (defined('DB_ENGINE') && DB_ENGINE === 'sqlite') {
                $db_type = 'sqlite';
            }

            // MySQL/MariaDB approach
            if ($db_type === 'mysql') {
                $columns = $wpdb->get_col("SHOW COLUMNS FROM $table_name");
            }
            // SQLite approach
            elseif ($db_type === 'sqlite') {
                $create_table = $wpdb->get_var(
                    $wpdb->prepare(
                        "SELECT sql FROM sqlite_master WHERE type='table' AND name=%s",
                        $table_name
                    )
                );

                if ($create_table) {
                    // Parse the CREATE TABLE statement to get columns
                    preg_match_all('/`?(\w+)`?\s+([^,\s]+)/', $create_table, $matches);
                    if (!empty($matches[1])) {
                        $columns = $matches[1];
                    }
                }
            }
        } catch (Exception $e) {
            error_log("Cookie Manager: Error getting columns for $table_name - " . $e->getMessage());
        }

        return $columns ?: array();
    }

    /**
     * Check if a column exists in a table with caching
     */
    private function columnExists($table, $column)
    {
        static $column_cache = array();

        $cache_key = $table . '|' . $column;
        if (isset($column_cache[$cache_key])) {
            return $column_cache[$cache_key];
        }

        $columns = $this->getTableColumns($table);
        $exists = in_array($column, $columns);

        $column_cache[$cache_key] = $exists;
        return $exists;
    }

    /**
     * AJAX: Report blocked cookies from frontend blocker
     */
    public function ajaxReportBlockedCookie()
    {
        // Verify nonce for security
        if (!wp_verify_nonce($_POST['nonce'], 'cm_frontend_nonce')) {
            wp_send_json_error(array('message' => __('Security check failed.', 'cookie-manager')));
        }

        global $wpdb;
        $blocked_cookies_table = $wpdb->prefix . 'cm_blocked_cookies';

        try {
            // Get blocked cookie data
            $blocked_items_json = isset($_POST['blocked_items']) ? $_POST['blocked_items'] : '{}';
            $page_url = sanitize_url($_POST['page_url'] ?? '');
            $user_ip = $this->getUserIP();
            $user_agent = sanitize_text_field($_SERVER['HTTP_USER_AGENT'] ?? '');
            $timestamp = current_time('mysql');

            $blocked_items = json_decode(stripslashes($blocked_items_json), true);

            if (!is_array($blocked_items)) {
                wp_send_json_error(array('message' => __('Invalid blocked items data.', 'cookie-manager')));
            }

            // Create blocked cookies table if it doesn't exist
            $this->createBlockedCookiesTable();

            $processed_count = 0;
            $total_blocked = 0;

            // Process each category of blocked items
            foreach (['cookies', 'scripts', 'iframes', 'requests'] as $item_type) {
                if (!isset($blocked_items[$item_type]) || !is_array($blocked_items[$item_type])) {
                    continue;
                }

                foreach ($blocked_items[$item_type] as $item) {
                    $total_blocked++;

                    // Extract relevant data based on item type
                    $item_name = '';
                    $item_domain = '';
                    $item_category = '';
                    $item_method = '';
                    $item_src = '';

                    switch ($item_type) {
                        case 'cookies':
                            $item_name = sanitize_text_field($item['name'] ?? '');
                            $item_domain = sanitize_text_field($item['domain'] ?? '');
                            $item_category = sanitize_text_field($item['category'] ?? 'marketing');
                            $item_method = sanitize_text_field($item['method'] ?? 'document.cookie');
                            break;

                        case 'scripts':
                            $item_name = sanitize_text_field($item['src'] ?? '');
                            $item_domain = sanitize_text_field($item['domain'] ?? '');
                            $item_category = 'scripts';
                            $item_method = 'script_blocking';
                            $item_src = sanitize_url($item['src'] ?? '');
                            break;

                        case 'iframes':
                            $item_name = sanitize_text_field($item['src'] ?? '');
                            $item_domain = sanitize_text_field($item['domain'] ?? '');
                            $item_category = 'iframes';
                            $item_method = 'iframe_blocking';
                            $item_src = sanitize_url($item['src'] ?? '');
                            break;

                        case 'requests':
                            $item_name = sanitize_text_field($item['url'] ?? '');
                            $item_domain = sanitize_text_field($item['domain'] ?? '');
                            $item_category = 'requests';
                            $item_method = sanitize_text_field($item['method'] ?? 'fetch');
                            $item_src = sanitize_url($item['url'] ?? '');
                            break;
                    }

                    // Skip if no meaningful data
                    if (empty($item_name) && empty($item_domain)) {
                        continue;
                    }

                    // Check if this blocked item already exists recently (prevent spam)
                    $existing = $wpdb->get_var($wpdb->prepare(
                        "SELECT id FROM $blocked_cookies_table 
                     WHERE item_name = %s 
                     AND item_domain = %s 
                     AND page_url = %s 
                     AND user_ip = %s 
                     AND blocked_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)",
                        $item_name,
                        $item_domain,
                        $page_url,
                        $user_ip
                    ));

                    if (!$existing) {
                        // Insert new blocked item record
                        $result = $wpdb->insert(
                            $blocked_cookies_table,
                            array(
                                'item_type' => $item_type,
                                'item_name' => $item_name,
                                'item_domain' => $item_domain,
                                'item_category' => $item_category,
                                'item_method' => $item_method,
                                'item_src' => $item_src,
                                'page_url' => $page_url,
                                'user_ip' => $user_ip,
                                'user_agent' => $user_agent,
                                'blocked_at' => $timestamp,
                                'additional_data' => wp_json_encode($item)
                            ),
                            array('%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s')
                        );

                        if ($result) {
                            $processed_count++;
                        }
                    } else {
                        // Update count for existing record
                        $wpdb->query($wpdb->prepare(
                            "UPDATE $blocked_cookies_table 
                         SET block_count = block_count + 1, 
                             blocked_at = %s 
                         WHERE id = %d",
                            $timestamp,
                            $existing
                        ));
                    }
                }
            }

            // Log the blocking activity
            error_log("Cookie Manager: Blocked items reported - {$processed_count} new records from {$total_blocked} total blocked items on {$page_url}");

            // Trigger action for other plugins/logging
            do_action('cm_blocked_items_reported', $blocked_items, $page_url, $user_ip, $processed_count);

            wp_send_json_success(array(
                'message' => sprintf(__('%d new blocked items recorded.', 'cookie-manager'), $processed_count),
                'processed_count' => $processed_count,
                'total_blocked' => $total_blocked,
                'page_url' => $page_url,
                'timestamp' => $timestamp
            ));
        } catch (Exception $e) {
            error_log('Cookie Manager: Report blocked cookies error - ' . $e->getMessage());
            wp_send_json_error(array('message' => __('Failed to process blocked items.', 'cookie-manager')));
        }
    }
    /**
     * Create blocked cookies tracking table
     */
    private function createBlockedCookiesTable()
    {
        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_blocked_cookies';
        $charset_collate = $wpdb->get_charset_collate();

        // Check if table already exists
        if ($wpdb->get_var("SHOW TABLES LIKE '$table_name'") == $table_name) {
            return;
        }

        $sql = "CREATE TABLE $table_name (
        id mediumint(9) NOT NULL AUTO_INCREMENT,
        item_type varchar(20) NOT NULL DEFAULT 'cookie',
        item_name varchar(255) NOT NULL,
        item_domain varchar(255) NOT NULL,
        item_category varchar(50) NOT NULL DEFAULT 'marketing',
        item_method varchar(50) NOT NULL DEFAULT 'document.cookie',
        item_src text,
        page_url text NOT NULL,
        user_ip varchar(45) NOT NULL,
        user_agent text,
        blocked_at datetime DEFAULT CURRENT_TIMESTAMP NOT NULL,
        block_count int(11) DEFAULT 1,
        additional_data longtext,
        INDEX item_type (item_type),
        INDEX item_domain (item_domain),
        INDEX item_category (item_category),
        INDEX page_url (page_url(100)),
        INDEX user_ip (user_ip),
        INDEX blocked_at (blocked_at),
        INDEX block_count (block_count),
        PRIMARY KEY (id)
    ) $charset_collate;";

        require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
        dbDelta($sql);

        // Add some initial indexes for better performance
        $wpdb->query("ALTER TABLE $table_name ADD INDEX idx_domain_page (item_domain(50), page_url(50))");
        $wpdb->query("ALTER TABLE $table_name ADD INDEX idx_type_category (item_type, item_category)");
    }
    /**
     * Auto-categorize cookie based on name patterns
     */
    private function categorizeCookie($name)
    {
        $name_lower = strtolower($name);

        // Analytics patterns
        $analytics_patterns = array('_ga', '_gid', '_gat', 'gtm', 'gtag', 'analytics', '_utm', 'mixpanel', 'segment');
        foreach ($analytics_patterns as $pattern) {
            if (strpos($name_lower, $pattern) !== false) {
                return 'analytics';
            }
        }

        // Marketing patterns
        $marketing_patterns = array('_fbp', '_fbc', 'facebook', 'doubleclick', 'adsystem', 'advertising', 'marketing', 'campaign');
        foreach ($marketing_patterns as $pattern) {
            if (strpos($name_lower, $pattern) !== false) {
                return 'marketing';
            }
        }

        // Functional patterns
        $functional_patterns = array('pref', 'settings', 'theme', 'lang', 'currency', 'cart', 'session', 'login', 'auth');
        foreach ($functional_patterns as $pattern) {
            if (strpos($name_lower, $pattern) !== false) {
                return 'functional';
            }
        }

        // Necessary patterns
        $necessary_patterns = array('wordpress', 'wp-', 'phpsessid', 'csrf', 'xsrf', 'security', 'nonce');
        foreach ($necessary_patterns as $pattern) {
            if (strpos($name_lower, $pattern) !== false) {
                return 'necessary';
            }
        }

        // Default to functional if no pattern matches
        return 'functional';
    }
    /**
     * Identify service provider based on cookie name
     */
    private function identifyProvider($name)
    {
        $name_lower = strtolower($name);

        $providers = array(
            'google' => array('_ga', '_gid', '_gat', 'gtm', 'gtag', '__utma', '__utmb', '__utmc', '__utmz'),
            'facebook' => array('_fbp', '_fbc', 'facebook', 'fb_'),
            'youtube' => array('youtube', 'yt-', 'ysc'),
            'twitter' => array('twitter', 'twtr', '_twitter_sess'),
            'linkedin' => array('linkedin', 'li_', 'lidc'),
            'doubleclick' => array('doubleclick', 'ide', 'test_cookie'),
            'wordpress' => array('wordpress', 'wp-', 'woocommerce'),
            'cloudflare' => array('__cfduid', '__cf_bm', 'cf_'),
            'hotjar' => array('_hjid', '_hjuser', 'hotjar'),
            'intercom' => array('intercom', '_intercom'),
            'hubspot' => array('hubspot', '__hstc', '__hssc', '__hssrc'),
            'mailchimp' => array('mailchimp', '_mcid'),
            'stripe' => array('stripe', '__stripe_mid', '__stripe_sid')
        );

        foreach ($providers as $provider => $patterns) {
            foreach ($patterns as $pattern) {
                if (strpos($name_lower, $pattern) !== false) {
                    return ucfirst($provider);
                }
            }
        }

        return 'Unknown';
    }
    /**
     * Generate cookie description
     */
    private function generateCookieDescription($name, $category)
    {
        $provider = $this->identifyProvider($name);

        $descriptions = array(
            'necessary' => __('Essential cookie required for website functionality.', 'cookie-manager'),
            'functional' => __('Functional cookie that enhances user experience and website features.', 'cookie-manager'),
            'analytics' => __('Analytics cookie used to collect anonymous usage statistics.', 'cookie-manager'),
            'marketing' => __('Marketing cookie used for advertising and retargeting purposes.', 'cookie-manager')
        );

        $base_description = $descriptions[$category] ?? $descriptions['functional'];

        if ($provider !== 'Unknown') {
            return sprintf(__('%s Set by %s.', 'cookie-manager'), $base_description, $provider);
        }

        return $base_description;
    }

    // Helper methods for enhanced functionality



    /**
     * Get IP geolocation
     */
    private function getIPLocation($ip)
    {
        if ($this->isPrivateIP($ip)) {
            return 'Private Network';
        }

        // Simple geolocation - you can integrate with services like GeoIP
        $response = wp_remote_get("http://ip-api.com/json/{$ip}?fields=country,city");

        if (!is_wp_error($response)) {
            $body = wp_remote_retrieve_body($response);
            $data = json_decode($body, true);

            if ($data && isset($data['country'])) {
                return $data['city'] . ', ' . $data['country'];
            }
        }

        return 'Unknown';
    }

    /**
     * Get device type from user agent
     */
    private function getDeviceType($user_agent)
    {
        if (strpos($user_agent, 'Mobile') !== false || strpos($user_agent, 'Android') !== false) {
            return 'Mobile';
        } elseif (strpos($user_agent, 'Tablet') !== false || strpos($user_agent, 'iPad') !== false) {
            return 'Tablet';
        } else {
            return 'Desktop';
        }
    }

    /**
     * Get screen resolution hint from user agent
     */
    private function getScreenResolution($user_agent)
    {
        // This would typically come from JavaScript, placeholder for now
        return 'Unknown';
    }

    /**
     * Get referrer from user agent context
     */
    private function getReferrer($user_agent)
    {
        return sanitize_url($_SERVER['HTTP_REFERER'] ?? 'Direct');
    }

    /**
     * Get browser language
     */
    private function getBrowserLanguage($user_agent)
    {
        $lang = $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'en';
        return substr($lang, 0, 2); // First two characters
    }

    /**
     * Get timezone from IP
     */
    private function getTimezone($ip)
    {
        // Placeholder - would integrate with timezone API
        return get_option('timezone_string', 'UTC');
    }

    /**
     * Generate record hash for integrity
     */
    private function generateRecordHash($record)
    {
        $data = array(
            'ip' => $record->user_ip,
            'consent' => $record->consent_data,
            'timestamp' => $record->consent_date
        );
        return hash('sha256', serialize($data));
    }

    /**
     * Check if record is GDPR compliant
     */
    private function checkRecordGDPRCompliance($record)
    {
        $created = new DateTime($record->consent_date);
        $now = new DateTime();
        $age = $now->diff($created);

        // Check if older than 3 years (typical retention period)
        if ($age->days > (3 * 365)) {
            return false;
        }

        // Check if consent data is valid
        $consent_data = json_decode($record->consent_data, true);
        if (!$consent_data || empty($consent_data)) {
            return false;
        }

        return true;
    }

    /**
     * Generate comprehensive GDPR report
     */
    private function generateGDPRReport($start_date, $end_date)
    {
        global $wpdb;
        $consent_table = $wpdb->prefix . 'cm_consent_log';

        $report = array(
            'period' => array(
                'start' => $start_date,
                'end' => $end_date
            ),
            'summary' => array(),
            'compliance' => array(),
            'recommendations' => array(),
            'generated_at' => current_time('mysql')
        );

        // Get records in date range
        $records = $wpdb->get_results($wpdb->prepare(
            "SELECT * FROM $consent_table WHERE consent_date BETWEEN %s AND %s",
            $start_date . ' 00:00:00',
            $end_date . ' 23:59:59'
        ));

        $report['summary']['total_records'] = count($records);

        // Analyze compliance
        $compliant_records = 0;
        $category_stats = array();

        foreach ($records as $record) {
            if ($this->checkRecordGDPRCompliance($record)) {
                $compliant_records++;
            }

            $consent_data = json_decode($record->consent_data, true);
            if (is_array($consent_data)) {
                foreach ($consent_data as $category => $allowed) {
                    if (!isset($category_stats[$category])) {
                        $category_stats[$category] = array('accepted' => 0, 'rejected' => 0);
                    }
                    $category_stats[$category][$allowed ? 'accepted' : 'rejected']++;
                }
            }
        }

        $report['compliance']['compliant_records'] = $compliant_records;
        $report['compliance']['compliance_rate'] = $report['summary']['total_records'] > 0
            ? round(($compliant_records / $report['summary']['total_records']) * 100, 2)
            : 100;

        $report['summary']['category_breakdown'] = $category_stats;

        // Generate recommendations
        if ($report['compliance']['compliance_rate'] < 100) {
            $report['recommendations'][] = 'Review and clean up non-compliant records';
        }

        if ($report['summary']['total_records'] > 10000) {
            $report['recommendations'][] = 'Consider implementing data archiving for better performance';
        }

        return $report;
    }

    /**
     * Download compliance report as PDF/CSV
     */
    private function downloadComplianceReport($report_data, $start_date, $end_date)
    {
        $filename = "gdpr-compliance-report-{$start_date}-to-{$end_date}.json";

        header('Content-Type: application/json');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Cache-Control: no-cache, must-revalidate');
        header('Expires: Sat, 26 Jul 1997 05:00:00 GMT');

        echo wp_json_encode($report_data, JSON_PRETTY_PRINT);
        exit;
    }
    /**
     * Create enhanced consent table with GDPR compliance features
     */
    private function createConsentTable()
    {
        global $wpdb;
        $table_name = $wpdb->prefix . 'cm_consent_log';
        $charset_collate = $wpdb->get_charset_collate();

        $sql = "CREATE TABLE $table_name (
            id mediumint(9) NOT NULL AUTO_INCREMENT,
            user_id bigint(20) NULL,
            ip_address varchar(45) NOT NULL,
            user_agent text,
            consent_data longtext NOT NULL,
            enhanced_data longtext,
            timestamp datetime DEFAULT CURRENT_TIMESTAMP NOT NULL,
            page_url text,
            referrer text,
            browser_language varchar(10),
            gdpr_version varchar(10) DEFAULT '2.1',
            user_ip varchar(45) NULL, -- Legacy compatibility
            consent_date datetime NULL, -- Legacy compatibility
            INDEX user_id (user_id),
            INDEX ip_address (ip_address),
            INDEX timestamp (timestamp),
            INDEX user_ip (user_ip),
            INDEX consent_date (consent_date),
            INDEX gdpr_version (gdpr_version),
            PRIMARY KEY (id)
        ) $charset_collate;";

        require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
        dbDelta($sql);
    }


    // Standard helper methods
    public function parseBrowserInfo($user_agent)
    {
        // Simple browser detection
        $browser = 'Unknown';
        $version = '';
        $os = 'Unknown OS';

        if (strpos($user_agent, 'Firefox') !== false) {
            $browser = 'Firefox';
            preg_match('/Firefox\/([0-9.]+)/', $user_agent, $matches);
            $version = $matches[1] ?? '';
        } elseif (strpos($user_agent, 'Chrome') !== false) {
            $browser = 'Chrome';
            preg_match('/Chrome\/([0-9.]+)/', $user_agent, $matches);
            $version = $matches[1] ?? '';
        } elseif (strpos($user_agent, 'Safari') !== false) {
            $browser = 'Safari';
            preg_match('/Version\/([0-9.]+)/', $user_agent, $matches);
            $version = $matches[1] ?? '';
        } elseif (strpos($user_agent, 'Edge') !== false) {
            $browser = 'Edge';
            preg_match('/Edge\/([0-9.]+)/', $user_agent, $matches);
            $version = $matches[1] ?? '';
        }

        if (strpos($user_agent, 'Windows') !== false) {
            $os = 'Windows';
        } elseif (strpos($user_agent, 'Macintosh') !== false) {
            $os = 'macOS';
        } elseif (strpos($user_agent, 'Linux') !== false) {
            $os = 'Linux';
        } elseif (strpos($user_agent, 'iPhone') !== false) {
            $os = 'iOS';
        } elseif (strpos($user_agent, 'Android') !== false) {
            $os = 'Android';
        }

        return array(
            'browser' => $browser,
            'version' => $version,
            'os' => $os
        );
    }




    /**
     * Compare two arrays for equality (order-independent)
     */
    private function arraysEqual($array1, $array2)
    {
        if (!is_array($array1) || !is_array($array2)) {
            return false;
        }

        if (count($array1) !== count($array2)) {
            return false;
        }

        foreach ($array1 as $key => $value) {
            if (!array_key_exists($key, $array2) || $array2[$key] !== $value) {
                return false;
            }
        }

        return true;
    }

    public function isPrivateIP($ip)
    {
        return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false;
    }


    public function getUserIP()
    {
        $ip = $_SERVER['REMOTE_ADDR'];

        // Priority order for proxy headers
        $headers = [
            'HTTP_CF_CONNECTING_IP',      // Cloudflare
            'HTTP_X_REAL_IP',             // Nginx proxy
            'HTTP_X_FORWARDED_FOR',       // Standard proxy
            'HTTP_X_FORWARDED',           // Proxy
            'HTTP_X_CLUSTER_CLIENT_IP',   // Cluster
            'HTTP_CLIENT_IP',             // Proxy
            'HTTP_FORWARDED_FOR',         // Proxy
            'HTTP_FORWARDED'              // RFC 7239
        ];

        foreach ($headers as $header) {
            if (isset($_SERVER[$header]) && !empty($_SERVER[$header])) {
                $ips = explode(',', $_SERVER[$header]);

                foreach ($ips as $candidate_ip) {
                    $candidate_ip = trim($candidate_ip);

                    // Skip private/local IPs in forwarded headers
                    if (filter_var($candidate_ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                        return $candidate_ip;
                    }
                }
            }
        }

        // Validate and return the original IP
        return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : false;
    }
}
