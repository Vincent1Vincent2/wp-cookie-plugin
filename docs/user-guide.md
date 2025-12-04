#  Cookie Plugin - User Guide

Complete step-by-step guide for using the  Cookie Plugin to manage cookies and ensure GDPR compliance on your WordPress website.

## Table of Contents

1. [Getting Started](#getting-started)
2. [First-Time Setup](#first-time-setup)
3. [Cookie Scanner](#cookie-scanner)
4. [Settings Configuration](#settings-configuration)
5. [Policy Management](#policy-management)
6. [Consent Management](#consent-management)
7. [Frontend Integration](#frontend-integration)
8. [Maintenance](#maintenance)
9. [Troubleshooting](#troubleshooting)

---

## Getting Started

### What You'll Learn

By the end of this guide, you'll be able to:
- Automatically detect cookies on your website
- Create and customize cookie policies
- Manage user consent preferences
- Display cookie information to visitors
- Ensure GDPR compliance
- Monitor consent analytics

### Prerequisites

- WordPress 5.0 or higher
- Administrator access to your WordPress site
- Basic understanding of WordPress admin interface

---

## First-Time Setup

### Step 1: Plugin Activation

1. **Navigate to Plugins**
   - Go to your WordPress admin dashboard
   - Click **Plugins** in the left sidebar
   - Find " Cookie Plugin" in the list
   - Click **Activate**

2. **Access Cookie Manager**
   - After activation, you'll see a new menu item: **Cookie Manager**
   - Click on it to access the main plugin interface

### Step 2: Initial Configuration

1. **Welcome Screen**
   - The plugin will show a welcome screen with setup options
   - Click **Get Started** to begin configuration

2. **Basic Settings**
   - **Website Name**: Enter your website's name
   - **Contact Email**: Provide an email for privacy inquiries
   - **Country**: Select your country for compliance requirements
   - Click **Save and Continue**

### Step 3: Run First Cookie Scan

1. **Navigate to Scanner**
   - Click **Scanner** in the Cookie Manager menu
   - Click **Start Scan** button

2. **Scan Configuration**
   - **Scan Depth**: Choose how many pages to scan (recommended: 20-50)
   - **Include External Links**: Enable if you want to scan linked pages
   - Click **Start Scanning**

3. **Monitor Progress**
   - The scanner will show real-time progress
   - Wait for completion (typically 2-5 minutes)

---

## Cookie Scanner

### Understanding the Scanner

The Cookie Scanner automatically detects cookies on your website by:
- Analyzing your homepage and key pages
- Identifying browser-stored cookies
- Detecting third-party scripts and services
- Categorizing cookies by purpose

### Scanner Interface

#### Main Scanner Page
- **Scan Status**: Shows current scan state
- **Last Scan**: Displays when the last scan was completed
- **Cookies Found**: Total number of cookies detected
- **Start New Scan**: Button to initiate a new scan

#### Scan Configuration Options

1. **Scan Depth**
   - **Shallow (10-20 pages)**: Quick scan for basic sites
   - **Medium (20-50 pages)**: Balanced coverage and speed
   - **Deep (50+ pages)**: Comprehensive analysis

2. **Scan Types**
   - **Current Page**: Analyze the current page only
   - **Site Pages**: Scan multiple pages on your site
   - **External Services**: Check for third-party cookies

3. **Advanced Options**
   - **Timeout**: Maximum time per page (default: 30 seconds)
   - **Concurrent Requests**: Number of simultaneous scans (default: 3)

### Running a Scan

1. **Prepare Your Site**
   - Ensure your site is accessible
   - Close any maintenance mode
   - Have sample content ready

2. **Start the Scan**
   - Click **Start Scan**
   - Choose your scan configuration
   - Click **Begin Scanning**

3. **Monitor Progress**
   - Watch the progress bar
   - Check the status messages
   - Don't navigate away during scanning

4. **Review Results**
   - View detected cookies
   - Check categorization accuracy
   - Review third-party services identified

### Understanding Scan Results

#### Cookie Categories
- **Necessary**: Essential for website functionality
- **Analytics**: Performance and usage tracking
- **Marketing**: Advertising and targeting
- **Functional**: Enhanced user experience
- **Uncategorized**: Requires manual classification

#### Third-Party Services
Common services the scanner identifies:
- Google Analytics
- Facebook Pixel
- YouTube embeds
- Hotjar tracking
- WordPress core cookies

---

## Settings Configuration

### General Settings

#### Basic Configuration
1. **Cookie Banner**
   - **Enable Banner**: Show/hide consent banner
   - **Banner Position**: Top, bottom, or overlay
   - **Banner Style**: Choose from predefined themes

2. **Consent Management**
   - **Require Consent**: Force users to make a choice
   - **Remember Preferences**: Save user choices
   - **Auto-accept**: Accept necessary cookies automatically

3. **Language Settings**
   - **Default Language**: Set primary language
   - **Translation Files**: Upload custom translations
   - **RTL Support**: Enable for right-to-left languages

#### Cookie Categories

1. **Category Management**
   - **Add Categories**: Create custom cookie categories
   - **Edit Existing**: Modify default categories
   - **Color Coding**: Assign colors to categories

2. **Category Settings**
   - **Name**: Display name for the category
   - **Description**: Explain the category purpose
   - **Required**: Whether consent is mandatory
   - **Default State**: Pre-checked or unchecked

#### Advanced Settings

1. **Performance Options**
   - **Cache Policies**: Enable policy caching
   - **Asset Optimization**: Minify CSS and JavaScript
   - **Database Cleanup**: Automatic old data removal

2. **Security Settings**
   - **Nonce Verification**: Security token validation
   - **IP Logging**: Track user IP addresses
   - **Session Management**: Handle user sessions

3. **Compliance Options**
   - **GDPR Mode**: European Union compliance
   - **CCPA Mode**: California compliance
   - **Cookie Age**: Maximum cookie lifetime

### Saving and Testing

1. **Save Settings**
   - Click **Save Changes** after modifications
   - Wait for confirmation message
   - Check for any error messages

2. **Test Configuration**
   - Visit your frontend pages
   - Check if consent banner appears
   - Test consent functionality
   - Verify cookie blocking works

---

## Policy Management

### Creating Your Cookie Policy

#### Policy Templates

1. **Choose a Template**
   - **Basic**: Simple, general-purpose policy
   - **GDPR**: European Union compliance focused
   - **E-commerce**: Online store specific
   - **Blog**: Content-focused website
   - **Custom**: Start from scratch

2. **Template Customization**
   - **Header**: Add your company logo and name
   - **Introduction**: Explain your cookie usage
   - **Categories**: Describe each cookie category
   - **Contact Information**: Provide privacy contact details

#### Policy Content

1. **Essential Sections**
   - **What are cookies?**: Basic explanation
   - **How we use cookies**: Your specific usage
   - **Cookie categories**: Detailed breakdown
   - **Managing preferences**: How users can control cookies
   - **Contact us**: Privacy inquiry information

2. **Legal Requirements**
   - **Consent mechanism**: How you obtain consent
   - **Withdrawal rights**: How users can change preferences
   - **Data retention**: How long you keep data
   - **Third-party sharing**: Information about external services

### Policy Editor

#### Text Editor Features
1. **Rich Text Formatting**
   - Bold, italic, underline
   - Headings and subheadings
   - Lists and bullet points
   - Links and images

2. **Shortcode Integration**
   - `[cm_cookie_list]`: Display cookie table
   - `[cm_consent_button]`: Show consent management
   - `[cm_last_updated]`: Show update date
   - `[cm_consent_status]`: Display user status

#### Policy Organization

1. **Section Structure**
   - **Introduction**: Overview and purpose
   - **Cookie Types**: Detailed category explanations
   - **Third-Party Services**: External service information
   - **User Rights**: Privacy and control options
   - **Contact Information**: How to reach you

2. **Content Guidelines**
   - Use clear, simple language
   - Avoid technical jargon
   - Provide specific examples
   - Include practical instructions

### Policy Publishing

#### Preview and Review
1. **Preview Mode**
   - Click **Preview Policy** to see how it looks
   - Check formatting and layout
   - Verify all links work correctly
   - Test shortcode functionality

2. **Content Review**
   - Check for spelling and grammar
   - Ensure legal accuracy
   - Verify contact information
   - Test consent mechanisms

#### Publishing Options

1. **Page Integration**
   - **Create New Page**: Generate a dedicated policy page
   - **Add to Existing**: Insert into an existing page
   - **Menu Integration**: Add to your site navigation

2. **Public Access**
   - **Public Page**: Accessible to all visitors
   - **Protected Page**: Requires user registration
   - **Hidden Page**: Only accessible via direct link

---

## Consent Management

### Understanding Consent

#### What is Consent?
Consent is the user's explicit permission to:
- Store cookies on their device
- Process their personal data
- Use tracking technologies
- Share data with third parties

#### Legal Requirements

1. **GDPR (European Union)**
   - Consent must be freely given
   - Users must be able to withdraw consent
   - Consent must be specific and informed
   - No pre-ticked boxes allowed

2. **CCPA (California)**
   - Users have the right to opt-out
   - Clear notice of data collection
   - Easy opt-out mechanism
   - No discrimination for exercising rights

### Consent Banner Configuration

#### Banner Appearance

1. **Visual Design**
   - **Colors**: Choose brand-appropriate colors
   - **Typography**: Select readable fonts
   - **Layout**: Position and size options
   - **Animations**: Entrance and exit effects

2. **Content Customization**
   - **Title**: Main banner heading
   - **Description**: Explain what you're asking
   - **Accept Button**: Text for accepting all cookies
   - **Reject Button**: Text for rejecting non-essential cookies
   - **Settings Button**: Link to detailed preferences

#### Banner Behavior

1. **Display Rules**
   - **Show on**: First visit, every visit, or specific conditions
   - **Hide after**: When to stop showing the banner
   - **Mobile behavior**: Responsive design options
   - **Language detection**: Automatic language switching

2. **User Interaction**
   - **Accept all**: One-click acceptance
   - **Reject all**: One-click rejection
   - **Customize**: Detailed preference selection
   - **Learn more**: Link to full policy

### Consent Preferences

#### Granular Control

1. **Category Selection**
   - **Necessary**: Always enabled (no choice)
   - **Analytics**: User can enable/disable
   - **Marketing**: User can enable/disable
   - **Functional**: User can enable/disable

2. **Service Level**
   - **All services**: Accept/reject entire category
   - **Individual services**: Choose specific services
   - **Third-party control**: Manage external services

#### Preference Storage

1. **Storage Methods**
   - **Local Storage**: Browser-based storage
   - **Session Storage**: Temporary storage
   - **Cookies**: Traditional cookie storage
   - **Database**: Server-side storage

2. **Data Retention**
   - **Consent duration**: How long to remember choices
   - **Update mechanism**: How to handle changes
   - **Withdrawal process**: How users can change preferences

### Consent Analytics

#### Tracking and Reporting

1. **Consent Data**
   - **Acceptance rates**: How many users accept cookies
   - **Category preferences**: Which categories are most accepted
   - **Geographic data**: Consent patterns by location
   - **Device information**: Mobile vs. desktop patterns

2. **Compliance Monitoring**
   - **Consent rate**: Percentage of users who give consent
   - **Withdrawal rate**: How many users change preferences
   - **Policy views**: How many users read your policy
   - **Contact requests**: Privacy-related inquiries

---

## Frontend Integration

### Shortcode Usage

#### Basic Implementation

1. **Cookie List Display**
   ```php
   [cm_cookie_list]
   ```
   - Shows all cookies in a table format
   - Automatically categorizes cookies
   - Includes descriptions and purposes

2. **Consent Management**
   ```php
   [cm_consent_button]
   ```
   - Displays consent management interface
   - Allows users to change preferences
   - Shows current consent status

#### Advanced Shortcodes

1. **Filtered Cookie Lists**
   ```php
   [cm_cookie_list category="analytics" style="cards"]
   ```
   - Show only analytics cookies
   - Use card-based layout
   - Customize display options

2. **Policy Information**
   ```php
   [cm_last_updated]
   [cm_consent_status]
   ```
   - Display last policy update date
   - Show user's current consent status

### Page Integration

#### Dedicated Policy Page

1. **Create Policy Page**
   - Go to **Pages** → **Add New**
   - Title: "Cookie Policy" or "Privacy Policy"
   - Content: Add your policy content
   - Include shortcodes as needed

2. **Page Settings**
   - **Visibility**: Public or password-protected
   - **Template**: Choose appropriate page template
   - **Menu**: Add to navigation menu
   - **SEO**: Optimize for search engines

#### Existing Page Integration

1. **Add to About Page**
   - Edit your existing about page
   - Add cookie policy section
   - Include relevant shortcodes
   - Link to full policy page

2. **Footer Integration**
   - Edit your theme's footer
   - Add policy links
   - Include consent management
   - Ensure mobile compatibility

### Theme Customization

#### CSS Styling

1. **Custom Styles**
   ```css
   .cm-cookie-list {
       background: #f9f9f9;
       border: 1px solid #ddd;
       padding: 20px;
       border-radius: 5px;
   }
   
   .cm-consent-button {
       background: #007cba;
       color: white;
       padding: 10px 20px;
       border: none;
       border-radius: 3px;
   }
   ```

2. **Responsive Design**
   - Mobile-first approach
   - Flexible layouts
   - Touch-friendly buttons
   - Readable text sizes

#### JavaScript Customization

1. **Event Handling**
   ```javascript
   document.addEventListener('cm_consent_changed', function(event) {
       console.log('Consent changed:', event.detail);
       // Your custom logic here
   });
   ```

2. **Custom Functions**
   - Consent validation
   - Preference synchronization
   - Analytics integration
   - Third-party service management

---

## Maintenance

### Regular Tasks

#### Weekly Maintenance

1. **Check Consent Analytics**
   - Review consent rates
   - Monitor withdrawal requests
   - Check for unusual patterns
   - Update consent strategies

2. **Review New Cookies**
   - Check for new cookies detected
   - Verify categorization accuracy
   - Update cookie descriptions
   - Review third-party services

#### Monthly Maintenance

1. **Policy Updates**
   - Review policy content
   - Update contact information
   - Check legal compliance
   - Test all links and forms

2. **Performance Review**
   - Check scan performance
   - Review database size
   - Optimize settings
   - Update plugin version

### Database Management

#### Cleanup Operations

1. **Old Consent Data**
   - Remove expired consent records
   - Archive old scan results
   - Clean up temporary data
   - Optimize database tables

2. **Cookie Data**
   - Remove unused cookie records
   - Update cookie information
   - Merge duplicate entries
   - Validate cookie categories

#### Backup and Recovery

1. **Regular Backups**
   - Export cookie data
   - Backup consent records
   - Save policy content
   - Document settings

2. **Recovery Procedures**
   - Restore from backup
   - Rebuild cookie database
   - Restore user preferences
   - Verify functionality

### Performance Optimization

#### Scan Optimization

1. **Scan Scheduling**
   - Run scans during low-traffic periods
   - Use incremental scanning
   - Limit concurrent requests
   - Set appropriate timeouts

2. **Resource Management**
   - Monitor memory usage
   - Check CPU utilization
   - Optimize database queries
   - Cache frequently accessed data

#### Frontend Performance

1. **Asset Optimization**
   - Minify CSS and JavaScript
   - Compress images
   - Use CDN for assets
   - Implement lazy loading

2. **User Experience**
   - Fast page loading
   - Smooth animations
   - Responsive design
   - Accessible interface

---

## Troubleshooting

### Common Issues

#### Scanner Problems

1. **Scan Won't Start**
   - Check WordPress permissions
   - Verify database connectivity
   - Clear plugin cache
   - Check error logs

2. **Scan Stuck or Slow**
   - Reduce scan depth
   - Increase timeout values
   - Check server resources
   - Disable conflicting plugins

#### Consent Issues

1. **Banner Not Showing**
   - Check banner settings
   - Verify page visibility
   - Clear browser cache
   - Check JavaScript errors

2. **Preferences Not Saving**
   - Check storage permissions
   - Verify database access
   - Test AJAX functionality
   - Review error logs

### Error Messages

#### Common Error Codes

1. **Database Errors**
   - `Table doesn't exist`: Run plugin activation
   - `Connection failed`: Check database settings
   - `Permission denied`: Verify user permissions

2. **AJAX Errors**
   - `Nonce verification failed`: Refresh the page
   - `Permission denied`: Check user capabilities
   - `Invalid request`: Verify form data

#### Debug Information

1. **Enable Debug Mode**
   - Add to wp-config.php:
   ```php
   define('WP_DEBUG', true);
   define('WP_DEBUG_LOG', true);
   ```

2. **Check Error Logs**
   - WordPress debug log
   - Server error logs
   - Plugin-specific logs
   - Browser console errors

### Getting Help

#### Self-Help Resources

1. **Documentation**
   - Read this user guide thoroughly
   - Check the FAQ section
   - Review troubleshooting tips
   - Search knowledge base

2. **Community Support**
   - WordPress.org forums
   - Plugin support groups
   - Developer communities
   - Online tutorials

#### Professional Support

1. **When to Contact Support**
   - Critical functionality broken
   - Security concerns
   - Legal compliance issues
   - Complex customization needs

2. **Support Information to Provide**
   - WordPress version
   - Plugin version
   - Error messages
   - Steps to reproduce
   - Screenshots or videos

---

## Conclusion

Congratulations! You've successfully learned how to use the  Cookie Plugin to manage cookies and ensure GDPR compliance on your WordPress website.

### Key Takeaways

- **Automated scanning** saves time and ensures accuracy
- **Policy management** helps with legal compliance
- **Consent tracking** provides valuable user insights
- **Regular maintenance** keeps your site compliant and performing well

### Next Steps

1. **Run your first cookie scan**
2. **Create and customize your cookie policy**
3. **Configure consent management**
4. **Integrate shortcodes into your pages**
5. **Set up regular maintenance schedule**

### Additional Resources

- [Developer Documentation](developer-api.md)
- [FAQ](faq.md)

Remember, cookie management is an ongoing process. Stay updated with privacy regulations, regularly review your policies, and continuously improve your user experience while maintaining compliance.

