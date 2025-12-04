<?php

/**
 * Consent Log Admin Page with Enhanced Functionality
 * File: includes/admin-pages/consent-log.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

global $wpdb; // Access WordPress database object

// Get plugin instance
$cookie_manager = Cookie_Manager::getInstance();
$consent_ajax = $cookie_manager->getConsentAjax();

// Define table name
$table_name = $wpdb->prefix . 'cm_consent_log';

// Initialize filter variables
$date_from = isset($_GET['date_from']) ? sanitize_text_field($_GET['date_from']) : '';
$date_to = isset($_GET['date_to']) ? sanitize_text_field($_GET['date_to']) : '';
$consent_type = isset($_GET['consent_type']) ? sanitize_text_field($_GET['consent_type']) : '';
$ip_address = isset($_GET['ip_address']) ? sanitize_text_field($_GET['ip_address']) : '';
$group_mode = isset($_GET['group_mode']) ? sanitize_text_field($_GET['group_mode']) : 'grouped';

// Build WHERE clause for filters
$where_clause = "WHERE 1=1";
$query_args = array();

if ($date_from) {
    $where_clause .= " AND consent_date >= %s";
    $query_args[] = $date_from . ' 00:00:00';
}

if ($date_to) {
    $where_clause .= " AND consent_date <= %s";
    $query_args[] = $date_to . ' 23:59:59';
}

if ($ip_address) {
    $where_clause .= " AND user_ip LIKE %s";
    $query_args[] = '%' . $wpdb->esc_like($ip_address) . '%';
}

// Add consent type filter
if ($consent_type) {
    switch ($consent_type) {
        case 'accept_all':
            $where_clause .= " AND consent_data LIKE %s AND consent_data LIKE %s";
            $query_args[] = '%"analytics":true%';
            $query_args[] = '%"marketing":true%';
            break;
        case 'necessary_only':
            $where_clause .= " AND consent_data NOT LIKE %s AND consent_data NOT LIKE %s";
            $query_args[] = '%"analytics":true%';
            $query_args[] = '%"marketing":true%';
            break;
        case 'custom':
            $where_clause .= " AND ((consent_data LIKE %s AND consent_data NOT LIKE %s) OR (consent_data NOT LIKE %s AND consent_data LIKE %s))";
            $query_args[] = '%"analytics":true%';
            $query_args[] = '%"marketing":true%';
            $query_args[] = '%"analytics":true%';
            $query_args[] = '%"marketing":true%';
            break;
    }
}

// Pagination setup
$items_per_page = 20;
$current_page = isset($_GET['paged']) ? absint($_GET['paged']) : 1;
$offset = ($current_page - 1) * $items_per_page;

// Check if using SQLite (common in local development)
$is_sqlite = true;
$detection_method = 'forced - sqlite-database-integration detected in environment';

// Log the detection result for debugging
error_log("Cookie Manager: SQLite detected: " . ($is_sqlite ? 'true' : 'false') . " via " . $detection_method);

if ($group_mode === 'grouped') {
    // Get grouped consent data with database-specific syntax
    if ($is_sqlite) {
        // SQLite syntax - no ORDER BY in GROUP_CONCAT, and use comma separator
        $grouped_query = "
            SELECT 
                consent_data,
                COUNT(*) as consent_count,
                MIN(consent_date) as first_consent,
                MAX(consent_date) as last_consent,
                GROUP_CONCAT(DISTINCT user_ip) as ip_addresses,
                COUNT(DISTINCT user_ip) as unique_ips
            FROM $table_name 
            $where_clause 
            GROUP BY consent_data 
            ORDER BY consent_count DESC, last_consent DESC
        ";
    } else {
        // MySQL syntax
        $grouped_query = "
            SELECT 
                consent_data,
                COUNT(*) as consent_count,
                MIN(consent_date) as first_consent,
                MAX(consent_date) as last_consent,
                GROUP_CONCAT(DISTINCT user_ip ORDER BY user_ip SEPARATOR ', ') as ip_addresses,
                COUNT(DISTINCT user_ip) as unique_ips
            FROM $table_name 
            $where_clause 
            GROUP BY consent_data 
            ORDER BY consent_count DESC, last_consent DESC
        ";
    }

    // Try the main query first
    if (!empty($query_args)) {
        $consent_groups = $wpdb->get_results(
            $wpdb->prepare($grouped_query, $query_args)
        );
    } else {
        $consent_groups = $wpdb->get_results($grouped_query);
    }

    // Debug logging
    error_log('Cookie Manager: Main grouped query completed. Error: ' . ($wpdb->last_error ? $wpdb->last_error : 'none'));
    error_log('Cookie Manager: Results count: ' . (is_array($consent_groups) ? count($consent_groups) : 'not array'));

    // Handle potential database errors - fallback to simpler query
    if ($wpdb->last_error || !is_array($consent_groups) || empty($consent_groups)) {
        if ($wpdb->last_error) {
            error_log('Cookie Manager Consent Log Error: ' . $wpdb->last_error);
        }

        // Fallback: simpler query without GROUP_CONCAT
        $fallback_query = "
            SELECT 
                consent_data,
                COUNT(*) as consent_count,
                MIN(consent_date) as first_consent,
                MAX(consent_date) as last_consent,
                COUNT(DISTINCT user_ip) as unique_ips
            FROM $table_name 
            $where_clause 
            GROUP BY consent_data 
            ORDER BY consent_count DESC, last_consent DESC
        ";

        if (!empty($query_args)) {
            $consent_groups = $wpdb->get_results(
                $wpdb->prepare($fallback_query, $query_args)
            );
        } else {
            $consent_groups = $wpdb->get_results($fallback_query);
        }

        error_log('Cookie Manager: Fallback query completed. Error: ' . ($wpdb->last_error ? $wpdb->last_error : 'none'));
        error_log('Cookie Manager: Fallback results count: ' . (is_array($consent_groups) ? count($consent_groups) : 'not array'));

        // If still failing, try the most basic query
        if ($wpdb->last_error || !is_array($consent_groups) || empty($consent_groups)) {
            error_log('Cookie Manager Fallback Query Error: ' . $wpdb->last_error);

            // Most basic query - just get unique consent_data values
            $basic_query = "
                SELECT DISTINCT consent_data, 1 as consent_count, 
                       MIN(consent_date) as first_consent, 
                       MAX(consent_date) as last_consent,
                       1 as unique_ips
                FROM $table_name 
                $where_clause
                ORDER BY consent_date DESC
            ";

            if (!empty($query_args)) {
                $consent_groups = $wpdb->get_results(
                    $wpdb->prepare($basic_query, $query_args)
                );
            } else {
                $consent_groups = $wpdb->get_results($basic_query);
            }

            error_log('Cookie Manager: Basic query completed. Results: ' . (is_array($consent_groups) ? count($consent_groups) : 'failed'));
        }

        // Set ip_addresses to empty for fallback results
        if (is_array($consent_groups)) {
            foreach ($consent_groups as $group) {
                if (!isset($group->ip_addresses)) {
                    $group->ip_addresses = '';
                }
            }
        }
    }

    // Ensure we have an array
    if (!is_array($consent_groups)) {
        $consent_groups = array();
        error_log('Cookie Manager: All queries failed, using empty array');
    }

    // Paginate grouped results
    $total_groups = count($consent_groups);
    error_log("Cookie Manager: Total groups before pagination: " . $total_groups);
    error_log("Cookie Manager: Current page: " . $current_page . ", Offset: " . $offset . ", Items per page: " . $items_per_page);

    $consent_groups = array_slice($consent_groups, $offset, $items_per_page);
    error_log("Cookie Manager: Groups after pagination: " . count($consent_groups));

    $total_pages = ceil($total_groups / $items_per_page);

    // Calculate total items across all groups
    if (!empty($consent_groups)) {
        $total_items = array_sum(array_column($consent_groups, 'consent_count'));
    } else {
        $total_items = 0;
    }

    error_log("Cookie Manager: Total items calculated: " . $total_items);
} else {
    // Individual records mode
    if (!empty($query_args)) {
        $total_items = $wpdb->get_var(
            $wpdb->prepare(
                "SELECT COUNT(*) FROM $table_name $where_clause",
                $query_args
            )
        );
    } else {
        $total_items = $wpdb->get_var("SELECT COUNT(*) FROM $table_name $where_clause");
    }

    // Get individual results
    if (!empty($query_args)) {
        $consent_logs = $wpdb->get_results(
            $wpdb->prepare(
                "SELECT * FROM $table_name $where_clause ORDER BY consent_date DESC LIMIT %d OFFSET %d",
                array_merge($query_args, array($items_per_page, $offset))
            )
        );
    } else {
        $consent_logs = $wpdb->get_results(
            $wpdb->prepare(
                "SELECT * FROM $table_name $where_clause ORDER BY consent_date DESC LIMIT %d OFFSET %d",
                array($items_per_page, $offset)
            )
        );
    }

    // Handle potential database errors
    if ($wpdb->last_error) {
        error_log('Cookie Manager Consent Log Error: ' . $wpdb->last_error);
        $consent_logs = array();
    }

    // Ensure we have an array
    if (!is_array($consent_logs)) {
        $consent_logs = array();
    }

    $total_pages = ceil($total_items / $items_per_page);
}

// Calculate consent statistics (always use total data for stats)
// First get the total count for the current filters
if (!empty($query_args)) {
    $stats_total_items = $wpdb->get_var(
        $wpdb->prepare(
            "SELECT COUNT(*) FROM $table_name $where_clause",
            $query_args
        )
    );
} else {
    $stats_total_items = $wpdb->get_var("SELECT COUNT(*) FROM $table_name $where_clause");
}

// Handle errors and set defaults
if ($wpdb->last_error || $stats_total_items === null) {
    error_log('Cookie Manager Stats Error: ' . $wpdb->last_error);
    $stats_total_items = 0;
}

// Calculate specific consent type counts
$accept_all_count = 0;
$necessary_only_count = 0;

if ($stats_total_items > 0) {
    if (!empty($query_args)) {
        $accept_all_count = $wpdb->get_var(
            $wpdb->prepare(
                "SELECT COUNT(*) FROM $table_name $where_clause AND consent_data LIKE %s AND consent_data LIKE %s",
                array_merge($query_args, array('%"analytics":true%', '%"marketing":true%'))
            )
        );

        $necessary_only_count = $wpdb->get_var(
            $wpdb->prepare(
                "SELECT COUNT(*) FROM $table_name $where_clause AND consent_data NOT LIKE %s AND consent_data NOT LIKE %s",
                array_merge($query_args, array('%"analytics":true%', '%"marketing":true%'))
            )
        );
    } else {
        $accept_all_count = $wpdb->get_var(
            "SELECT COUNT(*) FROM $table_name $where_clause AND consent_data LIKE '%\"analytics\":true%' AND consent_data LIKE '%\"marketing\":true%'"
        );

        $necessary_only_count = $wpdb->get_var(
            "SELECT COUNT(*) FROM $table_name $where_clause AND consent_data NOT LIKE '%\"analytics\":true%' AND consent_data NOT LIKE '%\"marketing\":true%'"
        );
    }

    // Handle errors in individual counts
    if ($wpdb->last_error) {
        error_log('Cookie Manager Stats Detail Error: ' . $wpdb->last_error);
        $accept_all_count = 0;
        $necessary_only_count = 0;
    }
}

// Ensure counts are numeric
$accept_all_count = intval($accept_all_count);
$necessary_only_count = intval($necessary_only_count);
$custom_count = max(0, $stats_total_items - $accept_all_count - $necessary_only_count);

// Use stats_total_items for display instead of $total_items which may be different in grouped mode
$display_total_items = intval($stats_total_items);

// Function to get consent type label
function get_consent_type_label($consent_data)
{
    $data = json_decode($consent_data, true);
    if (!$data) return 'Unknown';

    $analytics = isset($data['analytics']) && $data['analytics'];
    $marketing = isset($data['marketing']) && $data['marketing'];

    if ($analytics && $marketing) {
        return 'Accept All';
    } elseif (!$analytics && !$marketing) {
        return 'Necessary Only';
    } else {
        return 'Custom';
    }
}
?>

<div class="wrap">
    <h1 class="wp-heading-inline">
        <?php echo esc_html(get_admin_page_title()); ?>
    </h1>

    <a href="#" class="page-title-action" id="export-consent-log">
        <?php _e('Export Log', 'cookie-manager'); ?>
    </a>

    <a href="#" class="page-title-action" id="clear-consent-log">
        <?php _e('Clear Log', 'cookie-manager'); ?>
    </a>

    <a href="#" class="page-title-action" id="data-management-tools">
        <?php _e('Data Management', 'cookie-manager'); ?>
    </a>

    <hr class="wp-header-end">

    <!-- Statistics Cards -->
    <div class="cm-stats-container">
        <div class="cm-stats-grid">
            <div class="cm-stat-card">
                <div class="cm-stat-icon">📊</div>
                <div class="cm-stat-content">
                    <div class="cm-stat-number"><?php echo number_format($display_total_items); ?></div>
                    <div class="cm-stat-label"><?php _e('Total Consents', 'cookie-manager'); ?></div>
                </div>
            </div>

            <div class="cm-stat-card">
                <div class="cm-stat-icon">✅</div>
                <div class="cm-stat-content">
                    <div class="cm-stat-number"><?php echo number_format($accept_all_count); ?></div>
                    <div class="cm-stat-label"><?php _e('Accept All', 'cookie-manager'); ?></div>
                </div>
            </div>

            <div class="cm-stat-card">
                <div class="cm-stat-icon">🔒</div>
                <div class="cm-stat-content">
                    <div class="cm-stat-number"><?php echo number_format($necessary_only_count); ?></div>
                    <div class="cm-stat-label"><?php _e('Necessary Only', 'cookie-manager'); ?></div>
                </div>
            </div>

            <div class="cm-stat-card">
                <div class="cm-stat-icon">⚙️</div>
                <div class="cm-stat-content">
                    <div class="cm-stat-number"><?php echo number_format($custom_count); ?></div>
                    <div class="cm-stat-label"><?php _e('Custom Settings', 'cookie-manager'); ?></div>
                </div>
            </div>
        </div>
    </div>

    <!-- Filters -->
    <div class="cm-filters-container">
        <div class="cm-settings-section">
            <h3><?php _e('Filter Consent Records', 'cookie-manager'); ?></h3>

            <form method="get" class="cm-filter-form">
                <input type="hidden" name="page" value="cookie-manager-log">

                <div class="cm-filter-row">
                    <div class="cm-filter-group">
                        <label for="filter-group-mode"><?php _e('View Mode:', 'cookie-manager'); ?></label>
                        <select id="filter-group-mode" name="group_mode">
                            <option value="grouped" <?php selected($group_mode, 'grouped'); ?>><?php _e('Grouped', 'cookie-manager'); ?></option>
                            <option value="individual" <?php selected($group_mode, 'individual'); ?>><?php _e('Individual Records', 'cookie-manager'); ?></option>
                        </select>
                    </div>

                    <div class="cm-filter-group">
                        <label for="filter-date-from"><?php _e('Date From:', 'cookie-manager'); ?></label>
                        <input type="date" id="filter-date-from" name="date_from" value="<?php echo esc_attr($_GET['date_from'] ?? ''); ?>">
                    </div>

                    <div class="cm-filter-group">
                        <label for="filter-date-to"><?php _e('Date To:', 'cookie-manager'); ?></label>
                        <input type="date" id="filter-date-to" name="date_to" value="<?php echo esc_attr($_GET['date_to'] ?? ''); ?>">
                    </div>

                    <div class="cm-filter-group">
                        <label for="filter-consent-type"><?php _e('Consent Type:', 'cookie-manager'); ?></label>
                        <select id="filter-consent-type" name="consent_type">
                            <option value=""><?php _e('All Types', 'cookie-manager'); ?></option>
                            <option value="accept_all" <?php selected($_GET['consent_type'] ?? '', 'accept_all'); ?>><?php _e('Accept All', 'cookie-manager'); ?></option>
                            <option value="necessary_only" <?php selected($_GET['consent_type'] ?? '', 'necessary_only'); ?>><?php _e('Necessary Only', 'cookie-manager'); ?></option>
                            <option value="custom" <?php selected($_GET['consent_type'] ?? '', 'custom'); ?>><?php _e('Custom', 'cookie-manager'); ?></option>
                        </select>
                    </div>

                    <div class="cm-filter-group">
                        <label for="filter-ip"><?php _e('IP Address:', 'cookie-manager'); ?></label>
                        <input type="text" id="filter-ip" name="ip_address" value="<?php echo esc_attr($_GET['ip_address'] ?? ''); ?>" placeholder="192.168.1.1">
                    </div>
                </div>

                <div class="cm-filter-actions">
                    <button type="submit" class="button button-primary">
                        <?php _e('Apply Filters', 'cookie-manager'); ?>
                    </button>
                    <a href="<?php echo admin_url('admin.php?page=cookie-manager-log'); ?>" class="button">
                        <?php _e('Clear Filters', 'cookie-manager'); ?>
                    </a>
                    <?php if ($group_mode === 'individual'): ?>
                        <p><a href="?page=cookie-manager-log&group_mode=grouped" class="button">Switch to Grouped Records View</a></p>
                    <?php else: ?>
                        <p><a href="?page=cookie-manager-log&group_mode=individual" class="button">Switch to Individual Records View</a></p>
                    <?php endif; ?>
                </div>
            </form>
        </div>
    </div>

    <!-- Consent Log Table -->
    <div class="cm-table-container">
        <?php if (($group_mode === 'grouped' && empty($consent_groups)) || ($group_mode === 'individual' && empty($consent_logs))): ?>
            <div class="cm-empty-state">
                <div class="cm-empty-icon">📋</div>
                <h3><?php _e('No consent records found', 'cookie-manager'); ?></h3>
                <p><?php _e('Consent records will appear here as users interact with your cookie banner.', 'cookie-manager'); ?></p>

                <?php if ($group_mode === 'grouped' && $display_total_items > 0): ?>
                    <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; margin-top: 15px; text-align: left;">
                        <h4>Troubleshooting Information:</h4>
                        <p>We can see there are <?php echo $display_total_items; ?> consent records in the database, but the grouped view isn't working properly.</p>
                        <p><strong>Try switching to "Individual Records" view mode in the filter above, or try the following:</strong></p>
                        <ul>
                            <li>Clear any applied filters</li>
                            <li>Check the WordPress error log for database errors</li>
                            <li>Switch to Individual Records view mode which should work better</li>
                        </ul>
                        <p><a href="?page=cookie-manager-log&group_mode=individual" class="button">Switch to Individual Records View</a></p>
                    </div>
                <?php endif; ?>
            </div>
        <?php else: ?>
            <?php if ($group_mode === 'grouped'): ?>
                <!-- Grouped View -->
                <table class="wp-list-table widefat fixed striped">
                    <thead>
                        <tr>
                            <th scope="col" class="manage-column column-cb check-column" style="width: 40px;">
                                <input type="checkbox" id="cb-select-all" />
                            </th>
                            <th scope="col" class="manage-column" style="width: 40px;">
                                <span class="dashicons dashicons-arrow-down"></span>
                            </th>
                            <th scope="col" class="manage-column column-consent">
                                <?php _e('Consent Type', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-count">
                                <?php _e('Count', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-ips">
                                <?php _e('Unique IPs', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-date-range">
                                <?php _e('Date Range', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-actions">
                                <?php _e('Actions', 'cookie-manager'); ?>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($consent_groups as $index => $group): ?>
                            <?php
                            $consent_data = json_decode($group->consent_data, true);
                            $group_id = 'group-' . md5($group->consent_data);
                            $consent_type = get_consent_type_label($group->consent_data);
                            ?>
                            <tr class="cm-group-row" data-group-id="<?php echo esc_attr($group_id); ?>" data-consent-data="<?php echo esc_attr($group->consent_data); ?>">
                                <th scope="row" class="check-column">
                                    <input type="checkbox" name="log[]" value="<?php echo esc_attr($group_id); ?>" class="group-checkbox" />
                                </th>
                                <td class="column-expand">
                                    <button class="cm-expand-btn" data-group-id="<?php echo esc_attr($group_id); ?>">
                                        <span class="dashicons dashicons-arrow-right"></span>
                                    </button>
                                </td>
                                <td class="column-consent">
                                    <div class="cm-consent-summary">
                                        <strong><?php echo esc_html($consent_type); ?></strong>
                                        <div class="cm-consent-badges">
                                            <?php if (isset($consent_data['necessary']) && $consent_data['necessary']): ?>
                                                <span class="cm-consent-badge cm-consent-necessary">
                                                    <?php _e('Necessary', 'cookie-manager'); ?>
                                                </span>
                                            <?php endif; ?>

                                            <?php if (isset($consent_data['functional']) && $consent_data['functional']): ?>
                                                <span class="cm-consent-badge cm-consent-functional">
                                                    <?php _e('Functional', 'cookie-manager'); ?>
                                                </span>
                                            <?php endif; ?>

                                            <?php if (isset($consent_data['analytics']) && $consent_data['analytics']): ?>
                                                <span class="cm-consent-badge cm-consent-analytics">
                                                    <?php _e('Analytics', 'cookie-manager'); ?>
                                                </span>
                                            <?php endif; ?>

                                            <?php if (isset($consent_data['marketing']) && $consent_data['marketing']): ?>
                                                <span class="cm-consent-badge cm-consent-marketing">
                                                    <?php _e('Marketing', 'cookie-manager'); ?>
                                                </span>
                                            <?php endif; ?>
                                        </div>
                                    </div>
                                </td>
                                <td class="column-count">
                                    <strong class="cm-count-badge"><?php echo number_format($group->consent_count); ?></strong>
                                    <?php _e('records', 'cookie-manager'); ?>
                                </td>
                                <td class="column-ips">
                                    <strong><?php echo number_format($group->unique_ips); ?></strong>
                                    <?php _e('unique IPs', 'cookie-manager'); ?>
                                    <?php if ($group->unique_ips <= 3 && !empty($group->ip_addresses)): ?>
                                        <br><small class="cm-ip-list"><?php echo esc_html($group->ip_addresses); ?></small>
                                    <?php endif; ?>
                                </td>
                                <td class="column-date-range">
                                    <div class="cm-date-range">
                                        <div><?php echo esc_html(mysql2date('M j, Y', $group->first_consent)); ?></div>
                                        <?php if ($group->first_consent !== $group->last_consent): ?>
                                            <small>to <?php echo esc_html(mysql2date('M j, Y', $group->last_consent)); ?></small>
                                        <?php endif; ?>
                                    </div>
                                </td>
                                <td class="column-actions">
                                    <button class="button button-small view-group-details" data-consent-data="<?php echo esc_attr($group->consent_data); ?>">
                                        <?php _e('View Details', 'cookie-manager'); ?>
                                    </button>
                                    <button class="button button-small button-link-delete delete-group" data-consent-data="<?php echo esc_attr($group->consent_data); ?>">
                                        <?php _e('Delete Group', 'cookie-manager'); ?>
                                    </button>
                                </td>
                            </tr>
                            <!-- Expandable details row (initially hidden) -->
                            <tr class="cm-group-details" id="<?php echo esc_attr($group_id); ?>-details" style="display: none;">
                                <td colspan="7">
                                    <div class="cm-group-details-content">
                                        <div class="cm-loading"><?php _e('Loading individual records...', 'cookie-manager'); ?></div>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            <?php else: ?>
                <!-- Individual Records View -->
                <table class="wp-list-table widefat fixed striped">
                    <thead>
                        <tr>
                            <th scope="col" class="manage-column column-cb check-column">
                                <input type="checkbox" id="cb-select-all" />
                            </th>
                            <th scope="col" class="manage-column column-date">
                                <a href="<?php echo esc_url(add_query_arg('orderby', 'date')); ?>">
                                    <?php _e('Date & Time', 'cookie-manager'); ?>
                                </a>
                            </th>
                            <th scope="col" class="manage-column column-ip">
                                <?php _e('IP Address', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-consent">
                                <?php _e('Consent Choices', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-browser">
                                <?php _e('Browser Info', 'cookie-manager'); ?>
                            </th>
                            <th scope="col" class="manage-column column-actions">
                                <?php _e('Actions', 'cookie-manager'); ?>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($consent_logs as $log): ?>
                            <?php
                            $consent_data = json_decode($log->consent_data, true);
                            $browser_info = $consent_ajax->parseBrowserInfo($log->user_agent);
                            ?>
                            <tr data-log-id="<?php echo esc_attr($log->id); ?>">
                                <th scope="row" class="check-column">
                                    <input type="checkbox" name="log[]" value="<?php echo esc_attr($log->id); ?>" />
                                </th>
                                <td class="column-date">
                                    <strong><?php echo esc_html(mysql2date('M j, Y', $log->consent_date)); ?></strong><br>
                                    <span class="cm-time"><?php echo esc_html(mysql2date('g:i a', $log->consent_date)); ?></span>
                                </td>
                                <td class="column-ip">
                                    <span class="cm-ip-address"><?php echo esc_html($log->user_ip); ?></span>
                                    <?php if ($consent_ajax->isPrivateIP($log->user_ip)): ?>
                                        <span class="cm-ip-badge cm-ip-private"><?php _e('Private', 'cookie-manager'); ?></span>
                                    <?php endif; ?>
                                </td>
                                <td class="column-consent">
                                    <div class="cm-consent-summary">
                                        <?php if (isset($consent_data['necessary']) && $consent_data['necessary']): ?>
                                            <span class="cm-consent-badge cm-consent-necessary">
                                                <?php _e('Necessary', 'cookie-manager'); ?>
                                            </span>
                                        <?php endif; ?>

                                        <?php if (isset($consent_data['functional']) && $consent_data['functional']): ?>
                                            <span class="cm-consent-badge cm-consent-functional">
                                                <?php _e('Functional', 'cookie-manager'); ?>
                                            </span>
                                        <?php endif; ?>

                                        <?php if (isset($consent_data['analytics']) && $consent_data['analytics']): ?>
                                            <span class="cm-consent-badge cm-consent-analytics">
                                                <?php _e('Analytics', 'cookie-manager'); ?>
                                            </span>
                                        <?php endif; ?>

                                        <?php if (isset($consent_data['marketing']) && $consent_data['marketing']): ?>
                                            <span class="cm-consent-badge cm-consent-marketing">
                                                <?php _e('Marketing', 'cookie-manager'); ?>
                                            </span>
                                        <?php endif; ?>
                                    </div>
                                </td>
                                <td class="column-browser">
                                    <div class="cm-browser-info">
                                        <div class="cm-browser-name">
                                            <?php echo esc_html($browser_info['browser'] ?? 'Unknown'); ?>
                                            <?php if (!empty($browser_info['version'])): ?>
                                                <span class="cm-browser-version"><?php echo esc_html($browser_info['version']); ?></span>
                                            <?php endif; ?>
                                        </div>
                                        <div class="cm-os-name">
                                            <?php echo esc_html($browser_info['os'] ?? 'Unknown OS'); ?>
                                        </div>
                                    </div>
                                </td>
                                <td class="column-actions">
                                    <button class="button button-small view-details" data-log-id="<?php echo esc_attr($log->id); ?>">
                                        <?php _e('View Details', 'cookie-manager'); ?>
                                    </button>
                                    <button class="button button-small button-link-delete delete-log" data-log-id="<?php echo esc_attr($log->id); ?>">
                                        <?php _e('Delete', 'cookie-manager'); ?>
                                    </button>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            <?php endif; ?>

            <!-- Pagination -->
            <?php if ($total_pages > 1): ?>
                <div class="cm-pagination">
                    <?php
                    $page_links = paginate_links(array(
                        'base' => add_query_arg('paged', '%#%'),
                        'format' => '',
                        'prev_text' => __('&laquo; Previous', 'cookie-manager'),
                        'next_text' => __('Next &raquo;', 'cookie-manager'),
                        'total' => $total_pages,
                        'current' => $current_page
                    ));
                    echo $page_links;
                    ?>
                </div>
            <?php endif; ?>
        <?php endif; ?>
    </div>

    <!-- Details Modal -->
    <div id="consent-details-modal" class="cm-modal" style="display: none;">
        <div class="cm-modal-content">
            <div class="cm-modal-header">
                <h2><?php _e('Consent Record Details', 'cookie-manager'); ?></h2>
                <span class="cm-modal-close">&times;</span>
            </div>

            <div class="cm-modal-body">
                <div id="consent-details-content">
                    <!-- Details will be loaded here via AJAX -->
                </div>
            </div>

            <div class="cm-modal-footer">
                <button type="button" class="button" onclick="cmCloseModal()">
                    <?php _e('Close', 'cookie-manager'); ?>
                </button>
            </div>
        </div>
    </div>

    <!-- Bulk Actions -->
    <div class="cm-bulk-actions">
        <div class="cm-settings-section">
            <h3><?php _e('Bulk Actions', 'cookie-manager'); ?></h3>
            <p class="description">
                <?php _e('Perform actions on multiple consent records at once.', 'cookie-manager'); ?>
            </p>

            <div class="cm-bulk-buttons">
                <button type="button" class="button" id="select-all-logs">
                    <?php _e('Select All Visible', 'cookie-manager'); ?>
                </button>
                <button type="button" class="button" id="deselect-all-logs">
                    <?php _e('Deselect All', 'cookie-manager'); ?>
                </button>
                <button type="button" class="button button-link-delete" id="delete-selected-logs" disabled>
                    <?php _e('Delete Selected', 'cookie-manager'); ?>
                </button>
                <button type="button" class="button button-secondary" id="export-selected-logs" disabled>
                    <?php _e('Export Selected', 'cookie-manager'); ?>
                </button>
                <button type="button" class="button button-secondary" id="anonymize-selected-logs" disabled>
                    <?php _e('Anonymize Selected', 'cookie-manager'); ?>
                </button>
            </div>
        </div>
    </div>

    <!-- Settings Footer with GDPR Actions -->
    <div class="cm-settings-footer">
        <!-- Notices will be inserted here -->
    </div>
</div>

<!-- Enhanced Styling -->
<style>
    .cm-group-row {
        background-color: #f9f9f9;
    }

    .cm-group-row:hover {
        background-color: #f0f0f0;
    }

    .cm-expand-btn {
        background: none;
        border: none;
        cursor: pointer;
        padding: 4px;
        border-radius: 2px;
    }

    .cm-expand-btn:hover {
        background-color: #ddd;
    }

    .cm-expand-btn .dashicons {
        font-size: 16px;
        width: 16px;
        height: 16px;
        transition: transform 0.2s ease;
    }

    .cm-expand-btn.expanded .dashicons {
        transform: rotate(90deg);
    }

    .cm-group-details {
        background-color: #fafafa;
    }

    .cm-group-details-content {
        padding: 15px;
        border-left: 3px solid #0073aa;
    }

    .cm-count-badge {
        background-color: #0073aa;
        color: white;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: normal;
    }

    .cm-consent-badges {
        margin-top: 5px;
    }

    .cm-consent-badge {
        display: inline-block;
        padding: 2px 6px;
        margin-right: 4px;
        margin-bottom: 2px;
        border-radius: 3px;
        font-size: 11px;
        font-weight: 500;
    }

    .cm-consent-badge.cm-consent-necessary {
        background-color: #dc3232;
        color: white;
    }

    .cm-consent-badge.cm-consent-functional {
        background-color: #46b450;
        color: white;
    }

    .cm-consent-badge.cm-consent-analytics {
        background-color: #0073aa;
        color: white;
    }

    .cm-consent-badge.cm-consent-marketing {
        background-color: #f56e28;
        color: white;
    }

    .cm-ip-list {
        color: #666;
        word-break: break-all;
    }

    .cm-date-range small {
        color: #666;
    }

    .cm-loading {
        text-align: center;
        padding: 20px;
        color: #666;
    }

    .cm-individual-record {
        margin-bottom: 10px;
        padding: 10px;
        background-color: white;
        border: 1px solid #ddd;
        border-radius: 4px;
    }

    .cm-individual-record:last-child {
        margin-bottom: 0;
    }

    .cm-ip-badge.cm-ip-private {
        background-color: #666;
        color: white;
        padding: 1px 5px;
        border-radius: 3px;
        font-size: 10px;
        margin-left: 5px;
    }

    .check-column {
        width: 2.2em;
        padding: 6px 0 25px;
        vertical-align: top;
    }

    .cm-stats-container {
        margin: 20px 0;
    }

    .cm-stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 20px;
        margin: 20px 0;
    }

    .cm-stat-card {
        background: white;
        border: 1px solid #ccd0d4;
        border-radius: 4px;
        padding: 20px;
        text-align: center;
        box-shadow: 0 1px 1px rgba(0, 0, 0, .04);
    }

    .cm-stat-icon {
        font-size: 24px;
        margin-bottom: 10px;
    }

    .cm-stat-number {
        font-size: 32px;
        font-weight: bold;
        color: #0073aa;
        margin-bottom: 5px;
    }

    .cm-stat-label {
        color: #666;
        font-size: 14px;
    }

    .cm-filters-container {
        background: white;
        border: 1px solid #ccd0d4;
        border-radius: 4px;
        padding: 20px;
        margin: 20px 0;
        box-shadow: 0 1px 1px rgba(0, 0, 0, .04);
    }

    .cm-filter-row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 20px;
        margin-bottom: 20px;
    }

    .cm-filter-group label {
        display: block;
        font-weight: 600;
        margin-bottom: 5px;
    }

    .cm-filter-group input,
    .cm-filter-group select {
        width: 100%;
    }

    .cm-filter-actions {
        text-align: center;
    }

    .cm-empty-state {
        text-align: center;
        padding: 60px 20px;
        background: white;
        border: 1px solid #ccd0d4;
        border-radius: 4px;
        margin: 20px 0;
    }

    .cm-empty-icon {
        font-size: 48px;
        margin-bottom: 20px;
        opacity: 0.5;
    }

    .cm-bulk-actions {
        background: white;
        border: 1px solid #ccd0d4;
        border-radius: 4px;
        padding: 20px;
        margin: 20px 0;
        box-shadow: 0 1px 1px rgba(0, 0, 0, .04);
    }

    .cm-bulk-buttons {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
    }

    .cm-settings-footer {
        margin-top: 20px;
    }
</style>

<script>
    // Initialize settings for JavaScript modules
    window.cmAdminConsent = {
        ajaxUrl: '<?php echo admin_url('admin-ajax.php'); ?>',
        nonce: '<?php echo wp_create_nonce('cm_consent_nonce'); ?>',
        strings: {
            confirmDelete: '<?php _e('Are you sure you want to delete this consent record?', 'cookie-manager'); ?>',
            confirmBulkDelete: '<?php _e('Are you sure you want to delete the selected consent records?', 'cookie-manager'); ?>',
            selectRecords: '<?php _e('Please select records first.', 'cookie-manager'); ?>',
            exportSuccess: '<?php _e('Export completed successfully.', 'cookie-manager'); ?>',
            exportFailed: '<?php _e('Export failed. Please try again.', 'cookie-manager'); ?>',
            deleteSuccess: '<?php _e('Records deleted successfully.', 'cookie-manager'); ?>',
            deleteFailed: '<?php _e('Delete operation failed.', 'cookie-manager'); ?>',
            loading: '<?php _e('Loading...', 'cookie-manager'); ?>',
            processing: '<?php _e('Processing...', 'cookie-manager'); ?>'
        }
    };

    jQuery(document).ready(function($) {
        // Enhanced group expansion functionality
        $('.cm-expand-btn').on('click', function(e) {
            e.preventDefault();
            var groupId = $(this).data('group-id');
            var detailsRow = $('#' + groupId + '-details');
            var button = $(this);
            var icon = button.find('.dashicons');

            if (detailsRow.is(':visible')) {
                // Collapse
                detailsRow.hide();
                button.removeClass('expanded');
            } else {
                // Expand
                detailsRow.show();
                button.addClass('expanded');

                // Load individual records if not already loaded
                if (detailsRow.find('.cm-loading').length > 0) {
                    loadGroupDetails(groupId, detailsRow);
                }
            }
        });

        // Enhanced checkbox functionality
        $('#cb-select-all').on('change', function() {
            var isChecked = $(this).is(':checked');
            $('.wp-list-table tbody input[type="checkbox"]').prop('checked', isChecked);
            updateBulkActionButtons();
        });

        $(document).on('change', '.wp-list-table tbody input[type="checkbox"]', function() {
            updateBulkActionButtons();

            // Update select all checkbox
            var totalCheckboxes = $('.wp-list-table tbody input[type="checkbox"]').length;
            var checkedCheckboxes = $('.wp-list-table tbody input[type="checkbox"]:checked').length;

            $('#cb-select-all').prop('indeterminate', checkedCheckboxes > 0 && checkedCheckboxes < totalCheckboxes);
            $('#cb-select-all').prop('checked', checkedCheckboxes === totalCheckboxes && totalCheckboxes > 0);
        });

        // Data management tools button
        $('#data-management-tools').on('click', function(e) {
            e.preventDefault();
            if (window.CookieManagerAdminConsent && window.CookieManagerAdminConsent.modals) {
                window.CookieManagerAdminConsent.modals.showDataManagementModal();
            }
        });

        // Function to update bulk action button states
        function updateBulkActionButtons() {
            var selectedCount = $('.wp-list-table tbody input[type="checkbox"]:checked').length;
            var hasSelection = selectedCount > 0;

            $('#delete-selected-logs, #export-selected-logs, #anonymize-selected-logs').prop('disabled', !hasSelection);

            if (hasSelection) {
                $('#delete-selected-logs').text('Delete Selected (' + selectedCount + ')');
                $('#export-selected-logs').text('Export Selected (' + selectedCount + ')');
                $('#anonymize-selected-logs').text('Anonymize Selected (' + selectedCount + ')');
            } else {
                $('#delete-selected-logs').text('Delete Selected');
                $('#export-selected-logs').text('Export Selected');
                $('#anonymize-selected-logs').text('Anonymize Selected');
            }
        }

        // Function to load individual records for a group
        function loadGroupDetails(groupId, detailsRow) {
            var consentDataElement = $('.cm-group-row[data-group-id="' + groupId + '"]');
            var consentData = consentDataElement.attr('data-consent-data');

            $.ajax({
                url: window.cmAdminConsent.ajaxUrl,
                type: 'POST',
                data: {
                    action: 'cm_get_group_individual_records',
                    consent_data: consentData,
                    nonce: window.cmAdminConsent.nonce
                },
                success: function(response) {
                    if (response.success) {
                        var html = '';
                        if (response.data.length > 0) {
                            response.data.forEach(function(record) {
                                html += '<div class="cm-individual-record">';
                                html += '<div class="cm-record-header">';
                                html += '<strong>' + record.consent_date + '</strong> - ';
                                html += '<span class="cm-ip-address">' + record.user_ip + '</span>';
                                if (record.is_private_ip) {
                                    html += ' <span class="cm-ip-badge cm-ip-private">Private</span>';
                                }
                                if (record.browser_info) {
                                    html += ' - ' + record.browser_info;
                                }
                                html += '<div class="row-actions">';
                                html += '<span class="view"><button class="button view-details" data-log-id="' + record.id + '">View Details</button> | </span>';
                                html += '<span class="delete"><button class="button delete-log submitdelete" data-log-id="' + record.id + '">Delete</button></span>';
                                html += '</div>';
                                html += '</div>';
                                html += '</div>';
                            });
                        } else {
                            html = '<p>No individual records found.</p>';
                        }
                        detailsRow.find('.cm-group-details-content').html(html);
                    } else {
                        detailsRow.find('.cm-group-details-content').html('<p>Error loading records: ' + (response.data || 'Unknown error') + '</p>');
                    }
                },
                error: function(xhr, status, error) {
                    console.log('AJAX Error:', xhr.responseText);
                    detailsRow.find('.cm-group-details-content').html('<p>Error loading records: ' + error + '</p>');
                }
            });
        }

        // Enhanced anonymization functionality for selected logs
        $('#anonymize-selected-logs').on('click', function() {
            if (!window.CookieManagerAdminConsent || !window.CookieManagerAdminConsent.actions) return;

            var selectedIds = [];
            $('.wp-list-table tbody input[type="checkbox"]:checked').each(function() {
                var logId = $(this).val();
                if (logId) {
                    selectedIds.push(logId);
                }
            });

            if (selectedIds.length === 0) {
                alert(window.cmAdminConsent.strings.selectRecords);
                return;
            }

            if (confirm('Anonymize ' + selectedIds.length + ' selected records? This will remove personal identifiers but keep consent choices.')) {
                window.CookieManagerAdminConsent.actions.anonymizeSelectedRecords(selectedIds);
            }
        });

        // Initialize on page load
        updateBulkActionButtons();
    });

    // Global function for modal closing (backward compatibility)
    function cmCloseModal() {
        if (window.CookieManagerAdminConsent && window.CookieManagerAdminConsent.modals) {
            window.CookieManagerAdminConsent.modals.closeAll();
        } else {
            $('#consent-details-modal').hide();
        }
    }
</script>