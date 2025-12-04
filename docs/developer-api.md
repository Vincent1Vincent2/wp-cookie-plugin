#  Cookie Plugin - Developer API

Complete developer reference for extending and customizing the  Cookie Plugin.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Core Classes](#core-classes)
3. [Hooks and Filters](#hooks-and-filters)
4. [AJAX Endpoints](#ajax-endpoints)
5. [Database Schema](#database-schema)
6. [JavaScript API](#javascript-api)
7. [Customization Examples](#customization-examples)
8. [Performance & Security](#performance--security)

---

## Architecture Overview

### Plugin Structure

```
wp-cookie-plugin/
├── cookie-manager.php          # Main plugin file
├── includes/                   # Core classes
│   ├── class-cookie-scanner.php
│   ├── class-cookie-policy.php
│   ├── class-cookie-shortcodes.php
│   ├── class-printer.php
│   ├── ajax/                   # AJAX handlers
│   └── admin-pages/            # Admin interface
├── assets/                     # Frontend resources
│   ├── css/
│   └── js/
└── blocker.js                  # Cookie blocking functionality
```

### Design Patterns

- **Singleton Pattern**: Main plugin class
- **Factory Pattern**: Component initialization
- **Observer Pattern**: Event-driven architecture
- **MVC Pattern**: Admin interface organization

---

## Core Classes

### Cookie_Manager

Main plugin controller class.

```php
class Cookie_Manager {
    private static $instance = null;

    public static function getInstance();
    private function __construct();
    public function init();
    public function activate();
    public function deactivate();
}
```

**Key Methods:**

- `getInstance()`: Get singleton instance
- `init()`: Initialize plugin components
- `activate()`: Plugin activation hooks
- `deactivate()`: Plugin deactivation hooks

### Cookie_Scanner

Automated cookie detection and analysis.

```php
class Cookie_Scanner {
    private $scan_config = [
        'max_pages' => 50,
        'timeout' => 30,
        'concurrent_requests' => 3
    ];

    public function startScan($config = []);
    public function getScanProgress($scan_id);
    public function getScanResults($scan_id);
    public function stopScan($scan_id);
}
```

**Configuration Options:**

- `max_pages`: Maximum pages to scan
- `timeout`: Request timeout in seconds
- `concurrent_requests`: Simultaneous requests
- `user_agent`: Custom user agent string

### Cookie_Policy

Policy generation and management.

```php
class Cookie_Policy {
    public function getPolicyTemplates();
    public function savePolicy($content, $template);
    public function getPolicy($template = 'default');
    public function exportPolicy($format = 'html');
}
```

**Available Templates:**

- `basic`: General purpose
- `gdpr`: EU compliance focused
- `ecommerce`: Online store specific
- `blog`: Content-focused

### Cookie_Shortcodes

Frontend display and integration.

```php
class Cookie_Shortcodes {
    public static function init();
    public static function cookie_list_shortcode($atts);
    public static function consent_button_shortcode($atts);
    public static function last_updated_shortcode($atts);
    public static function consent_status_shortcode($atts);
}
```

---

## Hooks and Filters

### Actions

#### Plugin Lifecycle

```php
// Plugin activation/deactivation
do_action('cm_plugin_activated');
do_action('cm_plugin_deactivated');

// Component initialization
do_action('cm_scanner_initialized', $scanner);
do_action('cm_policy_initialized', $policy);
do_action('cm_shortcodes_initialized', $shortcodes);
```

#### Cookie Scanning

```php
// Before and after scanning
do_action('cm_before_scan', $scan_id, $config);
do_action('cm_after_scan', $scan_id, $results);
do_action('cm_scan_error', $scan_id, $error_message);

// Individual page scanning
do_action('cm_before_page_scan', $url, $scan_id);
do_action('cm_after_page_scan', $url, $scan_id, $cookies);
```

#### Consent Management

```php
// Consent logging and updates
do_action('cm_before_consent_log', $consent_data);
do_action('cm_after_consent_log', $consent_id, $consent_data);
do_action('cm_consent_updated', $user_id, $old_consent, $new_consent);
do_action('cm_consent_withdrawn', $user_id, $consent_data);
```

#### Policy Management

```php
// Policy creation and updates
do_action('cm_policy_created', $policy_id, $template);
do_action('cm_policy_updated', $policy_id, $changes);
do_action('cm_policy_exported', $policy_id, $format, $file_path);
do_action('cm_policy_deleted', $policy_id);
```

### Filters

#### Cookie Data

```php
// Modify cookie information
apply_filters('cm_cookie_data', $cookie_data, $context);
apply_filters('cm_cookie_categories', $categories);
apply_filters('cm_cookie_display', $display, $cookie_id);

// Customize cookie scanning
apply_filters('cm_scanner_config', $config);
apply_filters('cm_scan_results', $results, $scan_id);
apply_filters('cm_known_services', $services);
```

#### Policy Content

```php
// Customize policy templates
apply_filters('cm_policy_templates', $templates);
apply_filters('cm_policy_content', $content, $template);
apply_filters('cm_policy_export_formats', $formats);

// Modify shortcode output
apply_filters('cm_shortcode_output', $output, $shortcode, $atts);
apply_filters('cm_cookie_list_html', $html, $cookies, $atts);
```

#### Consent Management

```php
// Customize consent behavior
apply_filters('cm_consent_required', $required, $context);
apply_filters('cm_consent_storage', $storage_method, $consent_data);
apply_filters('cm_consent_duration', $duration, $consent_type);

// Modify consent banner
apply_filters('cm_banner_content', $content, $context);
apply_filters('cm_banner_styles', $styles, $theme);
```

---

## AJAX Endpoints

### Settings Management

#### Save Settings

```php
wp_ajax_cm_save_settings
// POST data: settings (JSON), nonce
// Response: success/error message
```

#### Get Settings

```php
wp_ajax_cm_get_settings
// GET request
// Response: current settings (JSON)
```

#### Reset Settings

```php
wp_ajax_cm_reset_settings
// POST data: nonce
// Response: confirmation message
```

### Cookie Management

#### Save Cookie

```php
wp_ajax_cm_save_cookie
// POST data: cookie_data, nonce
// Response: saved cookie object
```

#### Delete Cookie

```php
wp_ajax_cm_delete_cookie
// POST data: cookie_id, nonce
// Response: success/error message
```

#### Get Cookie

```php
wp_ajax_cm_get_cookie
// GET data: cookie_id
// Response: cookie object
```

### Scanner Operations

#### Start Scan

```php
wp_ajax_cm_start_scan
// POST data: scan_config, nonce
// Response: scan_id, initial_status
```

#### Get Scan Progress

```php
wp_ajax_cm_get_scan_progress
// GET data: scan_id
// Response: progress_percentage, current_step
```

#### Get Scan Results

```php
wp_ajax_cm_get_scan_results
// GET data: scan_id
// Response: cookies_found, scan_summary
```

#### Stop Scan

```php
wp_ajax_cm_stop_scan
// POST data: scan_id, nonce
// Response: confirmation message
```

### Policy Management

#### Save Policy

```php
wp_ajax_cm_save_policy
// POST data: content, template, nonce
// Response: policy_id, success_message
```

#### Get Policy

```php
wp_ajax_cm_get_policy
// GET data: template
// Response: policy_content, metadata
```

#### Export Policy

```php
wp_ajax_cm_export_policy
// POST data: template, format, nonce
// Response: download_link or file_content
```

### Consent Management

#### Save Consent

```php
wp_ajax_cm_save_consent
// POST data: consent_data, nonce
// Response: consent_id, success_message
```

#### Get Consent

```php
wp_ajax_cm_get_consent
// GET data: user_id (optional)
// Response: current_consent_data
```

#### Update Consent

```php
wp_ajax_cm_update_consent
// POST data: consent_id, new_data, nonce
// Response: updated_consent_object
```

---

## Database Schema

### Cookies Table (`wp_cm_cookies`)

```sql
CREATE TABLE wp_cm_cookies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    domain VARCHAR(255),
    duration VARCHAR(100),
    purpose TEXT,
    display BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_name (name),
    INDEX idx_category (category),
    INDEX idx_domain (domain),
    INDEX idx_display (display)
);
```

### Consent Table (`wp_cm_consent`)

```sql
CREATE TABLE wp_cm_consent (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    session_id VARCHAR(255),
    consent_data JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_user_id (user_id),
    INDEX idx_session_id (session_id),
    INDEX idx_created_at (created_at)
);
```

### Scans Table (`wp_cm_scans`)

```sql
CREATE TABLE wp_cm_scans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    scan_config JSON,
    status VARCHAR(50),
    progress INT DEFAULT 0,
    results JSON,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,

    INDEX idx_status (status),
    INDEX idx_started_at (started_at)
);
```

---

## JavaScript API

### Admin JavaScript Classes

#### Base Classes

```javascript
// Common functionality and utilities
class CMBase {
  constructor() {
    this.init();
  }

  init() {}
  showMessage(message, type = "info") {}
  hideMessage() {}
}
```

#### Action Classes

```javascript
// Handle user interactions
class CMActions extends CMBase {
  bindEvents() {
    // Bind click, submit, and other events
  }

  handleAction(action, data) {
    // Process user actions
  }
}
```

#### AJAX Classes

```javascript
// Manage server communication
class CMAjax extends CMBase {
  async request(endpoint, data = {}) {
    // Make AJAX requests
  }

  handleResponse(response) {
    // Process server responses
  }
}
```

### Frontend JavaScript

#### Cookie Blocker

```javascript
class CMCookieBlocker {
  constructor() {
    this.init();
  }

  init() {
    this.checkConsent();
    this.bindEvents();
  }

  checkConsent() {
    // Check user consent status
  }

  blockCookies() {
    // Block non-essential cookies
  }
}
```

#### Consent Manager

```javascript
class CMConsentManager {
  constructor() {
    this.init();
  }

  showBanner() {
    // Display consent banner
  }

  saveConsent(preferences) {
    // Save user preferences
  }

  updateConsent() {
    // Allow users to change preferences
  }
}
```

### Event System

#### Custom Events

```javascript
// Consent changes
document.addEventListener("cm_consent_changed", function (event) {
  console.log("Consent changed:", event.detail);
});

// Cookie scan completed
document.addEventListener("cm_scan_completed", function (event) {
  console.log("Scan results:", event.detail);
});

// Policy updated
document.addEventListener("cm_policy_updated", function (event) {
  console.log("Policy updated:", event.detail);
});
```

---

## Customization Examples

### Adding Custom Cookie Categories

```php
add_filter('cm_cookie_categories', function($categories) {
    $categories['custom_category'] = [
        'name' => 'Custom Category',
        'description' => 'Description of custom category',
        'color' => '#ff0000',
        'required' => false,
        'default_state' => false
    ];
    return $categories;
});
```

### Custom Policy Templates

```php
add_filter('cm_policy_templates', function($templates) {
    $templates['custom_template'] = [
        'name' => 'Custom Template',
        'description' => 'Custom policy template',
        'content' => 'Your custom policy content here...',
        'variables' => ['company_name', 'contact_email']
    ];
    return $templates;
});
```

### Custom Scanner Rules

```php
add_filter('cm_scanner_config', function($config) {
    $config['custom_rules'] = [
        'custom_service' => [
            'name' => 'Custom Service',
            'patterns' => ['custom_cookie', 'service_id'],
            'category' => 'custom_category',
            'description' => 'Custom service description'
        ]
    ];
    return $config;
});
```

### Custom Shortcode Output

```php
add_filter('cm_shortcode_output', function($output, $shortcode, $atts) {
    if ($shortcode === 'cm_cookie_list') {
        // Customize cookie list output
        $output = '<div class="custom-cookie-list">' . $output . '</div>';
    }
    return $output;
}, 10, 3);
```

### Custom Consent Validation

```php
add_filter('cm_consent_required', function($required, $context) {
    // Custom logic for when consent is required
    if ($context === 'analytics' && is_admin()) {
        return false; // No consent needed for admin analytics
    }
    return $required;
}, 10, 2);
```

---

## Performance & Security

### Performance Optimization

#### Database Optimization

```php
// Add indexes for frequently queried columns
$wpdb->query("CREATE INDEX idx_cookie_category ON {$wpdb->prefix}cm_cookies(category)");
$wpdb->query("CREATE INDEX idx_consent_user ON {$wpdb->prefix}cm_consent(user_id)");

// Use prepared statements
$cookies = $wpdb->get_results($wpdb->prepare(
    "SELECT * FROM {$wpdb->prefix}cm_cookies WHERE category = %s",
    $category
));
```

#### Caching Implementation

```php
// Cache policy content
$policy_cache_key = 'cm_policy_' . $template;
$policy_content = wp_cache_get($policy_cache_key);

if (false === $policy_content) {
    $policy_content = $this->generatePolicy($template);
    wp_cache_set($policy_cache_key, $policy_content, '', 3600);
}
```

#### Asset Optimization

```php
// Minify and combine assets
add_action('wp_enqueue_scripts', function() {
    wp_enqueue_script(
        'cm-frontend',
        CM_PLUGIN_URL . 'assets/js/frontend.min.js',
        ['jquery'],
        CM_VERSION,
        true
    );
});
```

### Security Features

#### Nonce Verification

```php
// Verify nonce in AJAX handlers
public function ajaxSaveCookie() {
    if (!wp_verify_nonce($_POST['nonce'], 'cm_save_cookie')) {
        wp_die('Security check failed');
    }

    // Process request
}
```

#### Capability Checks

```php
// Check user capabilities
public function adminPage() {
    if (!current_user_can('manage_options')) {
        wp_die('Insufficient permissions');
    }

    // Display admin page
}
```

#### Data Sanitization

```php
// Sanitize input data
$cookie_name = sanitize_text_field($_POST['cookie_name']);
$cookie_description = sanitize_textarea_field($_POST['cookie_description']);
$cookie_category = sanitize_key($_POST['cookie_category']);

// Validate data
if (empty($cookie_name) || !in_array($cookie_category, $valid_categories)) {
    wp_send_json_error('Invalid data provided');
}
```

#### SQL Injection Prevention

```php
// Use prepared statements
$wpdb->insert(
    $wpdb->prefix . 'cm_cookies',
    [
        'name' => $cookie_name,
        'description' => $cookie_description,
        'category' => $cookie_category
    ],
    ['%s', '%s', '%s']
);
```

---

## Testing

### Unit Testing

#### PHPUnit Setup

```php
class CookieScannerTest extends WP_UnitTestCase {
    public function setUp() {
        parent::setUp();
        $this->scanner = new Cookie_Scanner();
    }

    public function testScanConfiguration() {
        $config = $this->scanner->getScanConfig();
        $this->assertArrayHasKey('max_pages', $config);
        $this->assertEquals(50, $config['max_pages']);
    }
}
```

#### JavaScript Testing

```javascript
// Using Jest or similar testing framework
describe("CMConsentManager", () => {
  test("should save consent preferences", () => {
    const manager = new CMConsentManager();
    const preferences = { analytics: true, marketing: false };

    manager.saveConsent(preferences);
    expect(manager.getConsent()).toEqual(preferences);
  });
});
```

### Integration Testing

#### WordPress Integration

```php
class CookieManagerIntegrationTest extends WP_UnitTestCase {
    public function testPluginActivation() {
        // Test plugin activation
        $this->assertTrue(is_plugin_active('wp-cookie-plugin/cookie-manager.php'));

        // Test database tables created
        global $wpdb;
        $table_exists = $wpdb->get_var(
            "SHOW TABLES LIKE '{$wpdb->prefix}cm_cookies'"
        );
        $this->assertNotNull($table_exists);
    }
}
```

---

## Deployment

### Production Checklist

- [ ] Database optimization and indexing
- [ ] Asset minification and compression
- [ ] Error logging configuration
- [ ] Performance monitoring setup
- [ ] Security audit completed
- [ ] Backup procedures tested
- [ ] Rollback plan prepared

### Version Control

```bash
# Create release tag
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0

# Update version in plugin header
# Update changelog
# Test thoroughly before release
```

---

## Support & Resources

### Documentation

- [User Guide](user-guide.md)
- [FAQ](faq.md)
- [Changelog](changelog.md)

### Support Channels

- **GitHub Issues**: Report bugs and feature requests

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

