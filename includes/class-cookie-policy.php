<?php

/**
 * Cookie Policy Class
 * File: includes/class-cookie-policy.php
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class Cookie_Policy
{
    private static $instance = null;

    /**
     * Get singleton instance
     */
    public static function getInstance()
    {
        if (self::$instance == null) {
            self::$instance = new Cookie_Policy();
        }
        return self::$instance;
    }

    /**
     * Constructor
     */
    private function __construct()
    {
        $this->init();
    }

    /**
     * Initialize the cookie policy functionality
     */
    public function init()
    {
        /*        // Initialize cookie list display
        if (class_exists('Cookie_Policy_List_Display')) {
            Cookie_Policy_List_Display::init();
        } else {
            // If the class doesn't exist, include it
            if (file_exists(CM_PLUGIN_PATH . 'includes/class-cookie-list-display.php')) {
                require_once CM_PLUGIN_PATH . 'includes/class-cookie-list-display.php';
                Cookie_Policy_List_Display::init();
            }
        } */
    }

    /**
     * Get available policy templates
     * 
     * @return array Array of template content
     */
    public function getPolicyTemplates()
    {
        return array(
            'basic' => $this->getBasicTemplate(),
            'gdpr' => $this->getGdprTemplate(),
            'ecommerce' => $this->getEcommerceTemplate(),
            'blog' => $this->getBlogTemplate()
        );
    }

    /**
     * Basic template content
     */
    private function getBasicTemplate()
    {
        return '<h2>Cookie Policy</h2>

<p>This website uses cookies to enhance your browsing experience and provide personalized content. By continuing to use our website, you consent to our use of cookies.</p>

<h3>What are cookies?</h3>
<p>Cookies are small text files that are stored on your device when you visit a website. They help us remember your preferences and improve your experience on our site.</p>

<h3>How we use cookies</h3>
<p>We use cookies for the following purposes:</p>
<ul>
<li><strong>Essential cookies:</strong> These are necessary for the website to function properly</li>
<li><strong>Performance cookies:</strong> These help us understand how visitors interact with our website</li>
<li><strong>Functional cookies:</strong> These enable enhanced functionality and personalization</li>
</ul>

<h3>Cookie List</h3>
<p>Below you can find detailed information about the cookies we use:</p>

[cm_cookie_list]

<h3>Managing your preferences</h3>
<p>You can change your cookie preferences at any time by clicking the button below:</p>

[cm_consent_button]

<p><em>This policy was last updated: [cm_last_updated]</em></p>';
    }

    /**
     * GDPR compliant template
     */
    private function getGdprTemplate()
    {
        return '<h2>Cookie Policy</h2>

<p>In accordance with the General Data Protection Regulation (GDPR), this policy explains how we use cookies and similar technologies on our website.</p>

<h3>Legal basis for processing</h3>
<p>We process your personal data on the following legal grounds:</p>
<ul>
<li><strong>Consent:</strong> For non-essential cookies, we rely on your explicit consent</li>
<li><strong>Legitimate interest:</strong> For essential website functionality</li>
<li><strong>Contract:</strong> For cookies necessary to provide services you have requested</li>
</ul>

<h3>Types of cookies we use</h3>
<p>We categorize cookies as follows:</p>

<h4>Strictly Necessary Cookies</h4>
<p>These cookies are essential for the website to function and cannot be switched off. They are usually set in response to actions made by you which amount to a request for services.</p>

<h4>Performance Cookies</h4>
<p>These cookies allow us to count visits and traffic sources so we can measure and improve the performance of our site. They help us to know which pages are the most and least popular.</p>

<h4>Functional Cookies</h4>
<p>These cookies enable the website to provide enhanced functionality and personalization. They may be set by us or by third party providers.</p>

<h4>Targeting Cookies</h4>
<p>These cookies may be set through our site by our advertising partners to build a profile of your interests and show you relevant adverts on other sites.</p>

<h3>Detailed Cookie Information</h3>
[cm_cookie_list]

<h3>Your rights under GDPR</h3>
<p>You have the following rights:</p>
<ul>
<li>Right to withdraw consent at any time</li>
<li>Right to access your personal data</li>
<li>Right to rectification of inaccurate data</li>
<li>Right to erasure ("right to be forgotten")</li>
<li>Right to data portability</li>
<li>Right to object to processing</li>
</ul>

<h3>Manage your preferences</h3>
<p>You can manage your cookie preferences at any time:</p>
[cm_consent_button]

<h3>Contact us</h3>
<p>If you have any questions about this cookie policy, please contact us at: [your-email@example.com]</p>

<p><em>This policy was last updated: [cm_last_updated]</em></p>';
    }

    /**
     * E-commerce template
     */
    private function getEcommerceTemplate()
    {
        return '<h2>Cookie Policy</h2>

<p>Our online store uses cookies to provide you with the best shopping experience possible. This policy explains what cookies we use and why.</p>

<h3>Essential Shopping Cookies</h3>
<p>These cookies are necessary for our online store to function:</p>
<ul>
<li><strong>Shopping cart:</strong> Remember items you have added to your cart</li>
<li><strong>Checkout process:</strong> Enable secure payment processing</li>
<li><strong>Account login:</strong> Keep you logged in to your account</li>
<li><strong>Security:</strong> Protect against fraud and unauthorized access</li>
</ul>

<h3>Analytics and Performance</h3>
<p>We use analytics cookies to understand how customers use our store:</p>
<ul>
<li>Most popular products and categories</li>
<li>Shopping behavior and preferences</li>
<li>Website performance and speed</li>
<li>Error tracking and bug fixes</li>
</ul>

<h3>Marketing and Advertising</h3>
<p>With your consent, we use cookies for:</p>
<ul>
<li>Personalized product recommendations</li>
<li>Targeted advertising campaigns</li>
<li>Social media integration</li>
<li>Email marketing optimization</li>
<li>Abandoned cart recovery</li>
</ul>

<h3>Third-party Services</h3>
<p>Our store integrates with various third-party services that may set their own cookies:</p>
<ul>
<li>Payment processors (PayPal, Stripe, etc.)</li>
<li>Shipping calculators</li>
<li>Customer support chat</li>
<li>Product review systems</li>
<li>Social media plugins</li>
</ul>

<h3>Cookie Details</h3>
[cm_cookie_list]

<h3>Managing Your Preferences</h3>
<p>You can control your cookie settings at any time. Note that disabling certain cookies may affect your shopping experience.</p>

[cm_consent_button]

<p><em>This policy was last updated: [cm_last_updated]</em></p>';
    }

    /**
     * Blog/Content site template
     */
    private function getBlogTemplate()
    {
        return '<h2>Cookie Policy</h2>

<p>Our blog uses cookies to enhance your reading experience and provide personalized content recommendations.</p>

<h3>Content Enhancement Cookies</h3>
<p>We use cookies to improve your content experience:</p>
<ul>
<li><strong>Reading preferences:</strong> Remember your font size and theme preferences</li>
<li><strong>Content recommendations:</strong> Suggest articles based on your interests</li>
<li><strong>Comment system:</strong> Remember your details when leaving comments</li>
<li><strong>Social sharing:</strong> Enable easy sharing on social media platforms</li>
</ul>

<h3>Analytics and Insights</h3>
<p>We track website usage to improve our content:</p>
<ul>
<li>Most popular articles and topics</li>
<li>Reading time and engagement metrics</li>
<li>Search queries and results</li>
<li>User navigation patterns</li>
</ul>

<h3>Advertising and Monetization</h3>
<p>With your consent, we may use cookies for:</p>
<ul>
<li>Display advertising relevant to your interests</li>
<li>Affiliate marketing links</li>
<li>Newsletter subscription optimization</li>
<li>Content monetization tracking</li>
</ul>

<h3>Social Media Integration</h3>
<p>Our blog integrates with social media platforms:</p>
<ul>
<li>Social login options</li>
<li>Content sharing buttons</li>
<li>Embedded social media content</li>
<li>Social media analytics</li>
</ul>

<h3>Newsletter and Communication</h3>
<p>For our email subscribers, we use cookies to:</p>
<ul>
<li>Track email campaign effectiveness</li>
<li>Personalize email content</li>
<li>Manage subscription preferences</li>
<li>Prevent spam and abuse</li>
</ul>

<h3>Cookie Information</h3>
[cm_cookie_list]

<h3>Your Choices</h3>
<p>You can manage your cookie preferences and opt-out of non-essential cookies:</p>

[cm_consent_button]

<p><em>This policy was last updated: [cm_last_updated]</em></p>';
    }

    /**
     * Update policy timestamp
     */
    public function updatePolicyTimestamp()
    {
        $settings = get_option('cm_settings', array());
        $settings['policy_last_updated'] = current_time('timestamp');
        update_option('cm_settings', $settings);
    }

    /**
     * Generate cookie list HTML - method needed by AJAX handler
     */
    public function generateCookieListHtml($category = '', $group_by_category = true)
    {
        // Check if Cookie_Policy_List_Display class exists and use it
        /*    if (class_exists('Cookie_Policy_List_Display')) {
            return Cookie_Policy_List_Display::generate_cookie_list_html($category, $group_by_category);
        } */

        // Fallback: Generate basic HTML if the class doesn't exist
        return $this->generateBasicCookieListHtml($category, $group_by_category);
    }

    /**
     * Fallback method to generate basic cookie list HTML
     */
    private function generateBasicCookieListHtml($category = '', $group_by_category = true)
    {
        $settings = get_option('cm_settings', array());
        $cookies = $settings['cookies'] ?? array();

        if (empty($cookies)) {
            return '<div class="cm-cookie-list-empty"><p>' . __('No cookies have been configured yet.', 'cookie-manager') . '</p></div>';
        }

        // Filter by category if specified
        if (!empty($category)) {
            $cookies = array_filter($cookies, function ($cookie) use ($category) {
                return isset($cookie['category']) && $cookie['category'] === $category;
            });
        }

        if (empty($cookies)) {
            return '<div class="cm-cookie-list-empty"><p>' . sprintf(__('No cookies found in category: %s', 'cookie-manager'), esc_html($category)) . '</p></div>';
        }

        $html = '<div class="cm-cookie-list-container">';
        $html .= '<h3 class="cm-cookie-list-title">' . __('Cookies Used on This Website', 'cookie-manager') . '</h3>';
        $html .= '<table class="cm-cookie-table">';
        $html .= '<thead><tr>';
        $html .= '<th>' . __('Cookie Name', 'cookie-manager') . '</th>';
        $html .= '<th>' . __('Purpose', 'cookie-manager') . '</th>';
        $html .= '<th>' . __('Duration', 'cookie-manager') . '</th>';
        $html .= '<th>' . __('Type', 'cookie-manager') . '</th>';
        $html .= '</tr></thead>';
        $html .= '<tbody>';

        foreach ($cookies as $cookie) {
            $html .= '<tr>';
            $html .= '<td>' . esc_html($cookie['name'] ?? 'Unknown') . '</td>';
            $html .= '<td>' . esc_html($cookie['description'] ?? $cookie['purpose'] ?? 'Not specified') . '</td>';
            $html .= '<td>' . esc_html($cookie['duration'] ?? 'Not specified') . '</td>';
            $html .= '<td>' . esc_html($cookie['type'] ?? 'HTTP Cookie') . '</td>';
            $html .= '</tr>';
        }

        $html .= '</tbody></table>';
        $html .= '</div>';

        return $html;
    }

    /**
     * Get cookies data for export
     */
    public function getCookiesData()
    {
        $settings = get_option('cm_settings', array());
        return $settings['cookies'] ?? array();
    }

    /**
     * Get policy content
     */
    public function getPolicyContent()
    {
        $settings = get_option('cm_settings', array());
        return $settings['cookie_policy'] ?? '';
    }

    /**
     * Save policy content
     */
    public function savePolicyContent($content)
    {
        $settings = get_option('cm_settings', array());
        $settings['cookie_policy'] = wp_kses_post($content);
        $this->updatePolicyTimestamp();
        return update_option('cm_settings', $settings);
    }

    /**
     * Get policy settings
     */
    public function getPolicySettings()
    {
        $settings = get_option('cm_settings', array());
        return array(
            'show_cookie_list' => $settings['show_cookie_list'] ?? true,
            'cookie_list_position' => $settings['cookie_list_position'] ?? 'bottom',
            'group_by_category' => $settings['group_by_category'] ?? true,
            'policy_page_template' => $settings['policy_page_template'] ?? 'default'
        );
    }

    /**
     * Save policy settings
     */
    public function savePolicySettings($policy_settings)
    {
        $settings = get_option('cm_settings', array());

        $allowed_settings = array(
            'show_cookie_list',
            'cookie_list_position',
            'group_by_category',
            'policy_page_template'
        );

        foreach ($allowed_settings as $setting) {
            if (isset($policy_settings[$setting])) {
                $settings[$setting] = $policy_settings[$setting];
            }
        }

        $this->updatePolicyTimestamp();
        return update_option('cm_settings', $settings);
    }

    /**
     * Create policy page
     */
    public function createPolicyPage($content = '', $template = 'default')
    {
        // Check if policy page already exists
        $settings = get_option('cm_settings', array());
        $existing_page_id = $settings['cookie_policy_page'] ?? 0;

        if ($existing_page_id && get_post($existing_page_id)) {
            return new WP_Error('page_exists', __('Policy page already exists.', 'cookie-manager'), array(
                'page_id' => $existing_page_id,
                'edit_url' => admin_url('post.php?action=edit&post=' . $existing_page_id)
            ));
        }

        // Use current policy content if no content provided
        if (empty($content)) {
            $content = $this->getPolicyContent();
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
            return $page_id;
        }

        // Save page ID to settings
        $settings['cookie_policy_page'] = $page_id;
        update_option('cm_settings', $settings);

        return array(
            'page_id' => $page_id,
            'edit_url' => admin_url('post.php?action=edit&post=' . $page_id),
            'view_url' => get_permalink($page_id)
        );
    }

    /**
     * Process page content with shortcodes and dynamic elements
     */
    private function processPageContent($content)
    {
        $settings = get_option('cm_settings', array());

        // Add cookie list if enabled and not manually placed
        if (($settings['show_cookie_list'] ?? true) && strpos($content, '[cm_cookie_list]') === false) {
            $position = $settings['cookie_list_position'] ?? 'bottom';

            if ($position === 'top') {
                $content = '[cm_cookie_list]' . "\n\n" . $content;
            } elseif ($position === 'bottom') {
                $content = $content . "\n\n" . '[cm_cookie_list]';
            }
        }

        // Add last updated shortcode if not present
        if (strpos($content, '[cm_last_updated]') === false) {
            $content = $content . "\n\n" . '<p><em>' . __('Last updated:', 'cookie-manager') . ' [cm_last_updated]</em></p>';
        }

        return $content;
    }

    /**
     * Export policy data
     */
    public function exportPolicyData()
    {
        $settings = get_option('cm_settings', array());

        return array(
            'content' => $this->getPolicyContent(),
            'settings' => $this->getPolicySettings(),
            'cookies' => $this->getCookiesData(),
            'exported_at' => current_time('mysql'),
            'plugin_version' => defined('CM_VERSION') ? CM_VERSION : '1.0.0',
            'site_url' => get_site_url()
        );
    }

    /**
     * Import policy data
     */
    public function importPolicyData($import_data)
    {
        if (!is_array($import_data)) {
            return new WP_Error('invalid_data', __('Invalid import data format.', 'cookie-manager'));
        }

        $updated_count = 0;
        $settings = get_option('cm_settings', array());

        // Import content
        if (isset($import_data['content'])) {
            $settings['cookie_policy'] = wp_kses_post($import_data['content']);
            $updated_count++;
        }

        // Import settings
        if (isset($import_data['settings']) && is_array($import_data['settings'])) {
            $policy_settings = $import_data['settings'];
            $allowed_settings = array('show_cookie_list', 'cookie_list_position', 'group_by_category', 'policy_page_template');

            foreach ($allowed_settings as $setting) {
                if (isset($policy_settings[$setting])) {
                    $settings[$setting] = $policy_settings[$setting];
                }
            }
            $updated_count++;
        }

        // Import cookies (if provided)
        if (isset($import_data['cookies']) && is_array($import_data['cookies'])) {
            $settings['cookies'] = $import_data['cookies'];
            $updated_count++;
        }

        // Update settings
        $result = update_option('cm_settings', $settings);

        if ($result !== false) {
            $this->updatePolicyTimestamp();
            return array('updated_count' => $updated_count);
        }

        return new WP_Error('save_failed', __('Failed to save imported data.', 'cookie-manager'));
    }


    /**
     * Public API methods
     */
    public function renderAdminPage()
    {
        include CM_PLUGIN_PATH . '/includes/admin-pages/policy.php';
    }
}
