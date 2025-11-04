"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Settings,
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Smartphone,
  Save,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Home
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { useTheme } from "../../contexts/ThemeContext";

interface ApiKeys {
  wassenger: string;
  airtable: string;
  airtableBaseId: string;
  pusherAppId: string;
  pusherKey: string;
  pusherSecret: string;
  pusherCluster: string;
}

interface ProfileData {
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  address: string;
}

interface WhitelabelSettings {
  enabled: boolean;
  dashboardTitle: string;
  logoUrl: string;
}

interface NotificationSettings {
  newBookings: boolean;
  reminders: boolean;
  payments: boolean;
  marketing: boolean;
}

interface AppearanceSettings {
  theme: 'light' | 'dark' | 'auto';
  accentColor: string;
  sidebarMode: 'expanded' | 'auto' | 'collapsed';
}

interface IntegrationStatus {
  wassenger: { status: 'active' | 'inactive' | 'error'; lastSync: string };
  airtable: { status: 'active' | 'inactive' | 'error'; lastSync: string };
  pusher: { status: 'active' | 'inactive' | 'error'; lastSync: string };
}

export default function SettingsPage() {
  const router = useRouter();
  const { isDarkMode, appearance, updateAppearance } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [showApiKey, setShowApiKey] = useState<{[key: string]: boolean}>({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  
  // API Keys
  const [apiKeys, setApiKeys] = useState<ApiKeys>({
    wassenger: "a64cc82bfcccda9a2c807331b832eac17d0439c7f54b4498951a1285897cbffff08c1aeb5f4f9df2",
    airtable: "patq4U27UtH6G8wLx.d1c8f2e5b6a4d3c2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0",
    airtableBaseId: "appZCFiQSCoohxssV",
    pusherAppId: "2017288",
    pusherKey: "f1f929da8fd632930b80",
    pusherSecret: "6f33f8791db91b6568df",
    pusherCluster: "ap2"
  });
  
  // Profile data
  const [profileData, setProfileData] = useState<ProfileData>({
    businessName: "Serena Spa & Wellness",
    ownerName: "Feras",
    phone: "+971502810801",
    email: "admin@serena.spa",
    address: "Dubai, United Arab Emirates"
  });

  // Notifications
  const [notifications, setNotifications] = useState<NotificationSettings>({
    newBookings: true,
    reminders: true,
    payments: false,
    marketing: true
  });

  // Appearance is now managed globally through useTheme hook

  // Whitelabel settings
  const [whitelabel, setWhitelabel] = useState<WhitelabelSettings>({
    enabled: false,
    dashboardTitle: 'Serena Dashboard',
    logoUrl: ''
  });

  // Integration status
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus>({
    wassenger: { status: 'active', lastSync: new Date().toISOString() },
    airtable: { status: 'active', lastSync: new Date().toISOString() },
    pusher: { status: 'active', lastSync: new Date().toISOString() }
  });

  // Load saved settings on component mount
  useEffect(() => {
    loadSettings();
    checkIntegrationStatus();
  }, []);

  const loadSettings = async () => {
    try {
      // Load all settings from backend (prioritizes user settings over ENV)
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';
        const configResponse = await fetch(`${backendUrl}/api/current-config`);
        if (configResponse.ok) {
          const currentConfig = await configResponse.json();
          console.log('[Settings] Loaded complete config from backend:', currentConfig);
          
          // DO NOT load API keys from backend - they are masked for security
          // API keys should only come from localStorage or user input
          console.log('[Settings] Skipping API keys from backend (they are masked for security)');
          
          // Set appearance settings from backend
          if (currentConfig.appearance) {
            let accentColorValue = '#9333ea'; // default purple hex
            
            // Handle both hex values and color names from backend
            if (currentConfig.appearance.accentColor) {
              if (currentConfig.appearance.accentColor.startsWith('#')) {
                // Backend sent hex value, use it directly
                accentColorValue = currentConfig.appearance.accentColor;
              } else {
                // Backend sent color name, convert to hex
                accentColorValue = getAccentColorHex(currentConfig.appearance.accentColor);
              }
            }
            
            const backendAppearance: AppearanceSettings = {
              theme: currentConfig.appearance.darkMode ? 'dark' : 'light' as 'dark' | 'light',
              accentColor: accentColorValue,
              sidebarMode: 'expanded'
            };
            // Filter out 'auto' sidebarMode since ThemeContext only supports 'expanded' | 'collapsed'
            const filteredAppearance = {
              ...backendAppearance,
              sidebarMode: backendAppearance.sidebarMode === 'auto' ? 'expanded' : backendAppearance.sidebarMode
            };
            updateAppearance(filteredAppearance);
            // Theme is automatically applied by ThemeContext
            console.log('[Settings] Applied appearance from backend:', backendAppearance);
          } else {
            console.log('[Settings] No appearance data from backend, loading from localStorage');
            // Load from localStorage if backend doesn't have appearance data
            const savedAppearance = localStorage.getItem('serena_appearance');
            if (savedAppearance) {
              const appearance = JSON.parse(savedAppearance);
              updateAppearance(appearance);
              // Theme is automatically applied by ThemeContext
              console.log('[Settings] Applied appearance from localStorage:', appearance);
            }
          }
          
          // Set branding settings from backend
          if (currentConfig.branding) {
            setWhitelabel({
              enabled: true,
              dashboardTitle: currentConfig.branding.dashboardTitle || 'Serena Dashboard',
              logoUrl: currentConfig.branding.logoUrl || ''
            });
          }
          
          // Set profile settings from backend
          if (currentConfig.profile) {
            setProfileData(currentConfig.profile);
          }
          
          // Set notification settings from backend
          if (currentConfig.notifications) {
            setNotifications(currentConfig.notifications);
          }
          
        }
      } catch (configError) {
        console.warn('Failed to load current config from backend:', configError);
        // Fallback to localStorage
        const savedApiKeys = localStorage.getItem('serena_api_keys');
        const savedProfile = localStorage.getItem('serena_profile');
        const savedNotifications = localStorage.getItem('serena_notifications');
        const savedAppearance = localStorage.getItem('serena_appearance');
        const savedWhitelabel = localStorage.getItem('serena_whitelabel');

        if (savedApiKeys) {
          setApiKeys(JSON.parse(savedApiKeys));
        }
        if (savedProfile) {
          setProfileData(JSON.parse(savedProfile));
        }
        if (savedNotifications) {
          setNotifications(JSON.parse(savedNotifications));
        }
        if (savedAppearance) {
          const appearance = JSON.parse(savedAppearance);
          updateAppearance(appearance);
          // Theme is automatically applied by ThemeContext
        }
        if (savedWhitelabel) {
          setWhitelabel(JSON.parse(savedWhitelabel));
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const checkIntegrationStatus = async () => {
    try {
      // Check backend health status (includes Airtable)
      const healthResponse = await fetch('/api/health');
      const isBackendActive = healthResponse.ok;
      
      let airtableStatus: 'active' | 'inactive' | 'error' = 'error';
      if (isBackendActive) {
        try {
          const healthData = await healthResponse.json();
          airtableStatus = (healthData.airtable === 'connected' && healthData.api_key_configured) ? 'active' : 'error';
        } catch (e) {
          airtableStatus = 'error';
        }
      }

      // Check Wassenger integration
      let wassengerStatus: 'active' | 'inactive' | 'error' = 'error';
      try {
        const wassengerResponse = await fetch('/api/conversations');
        wassengerStatus = wassengerResponse.ok ? 'active' : 'error';
      } catch (error) {
        wassengerStatus = 'error';
      }
      
      setIntegrationStatus(prev => ({
        ...prev,
        wassenger: {
          status: wassengerStatus,
          lastSync: new Date().toISOString()
        },
        airtable: {
          status: airtableStatus,
          lastSync: new Date().toISOString()
        },
        pusher: {
          status: isBackendActive ? 'active' : 'error',
          lastSync: new Date().toISOString()
        }
      }));
    } catch (error) {
      console.error('Error checking integration status:', error);
      // Set all to error if we can't check
      setIntegrationStatus(prev => ({
        wassenger: { status: 'error', lastSync: prev.wassenger.lastSync },
        airtable: { status: 'error', lastSync: prev.airtable.lastSync },
        pusher: { status: 'error', lastSync: prev.pusher.lastSync }
      }));
    }
  };


  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);

    try {
      // Get the current appearance from theme context with fallback to ensure we don't send null
      const currentAppearance = appearance || {
        theme: 'light' as 'light' | 'dark' | 'auto',
        accentColor: '#9333ea',
        sidebarMode: 'expanded' as 'expanded' | 'auto' | 'collapsed'
      };

      // Save to localStorage (but DON'T overwrite appearance - ThemeContext manages that)
      localStorage.setItem('serena_profile', JSON.stringify(profileData));
      localStorage.setItem('serena_notifications', JSON.stringify(notifications));
      localStorage.setItem('serena_api_keys', JSON.stringify(apiKeys));
      localStorage.setItem('serena_whitelabel', JSON.stringify(whitelabel));
      // Note: serena_appearance is managed by ThemeContext, don't overwrite it here

      // Dispatch custom event to update sidebar branding in real-time
      window.dispatchEvent(new CustomEvent('brandingUpdated'));

      // Update backend with new API keys and profile
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8001';
        const response = await fetch(`${backendUrl}/api/update-config`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            apiKeys,
            profile: profileData,
            notifications,
            whitelabel,
            appearance: currentAppearance
          }),
        });

        if (response.ok) {
          setSaveMessage({ type: 'success', text: 'Settings saved successfully! Integrations updated.' });
          // Recheck integration status after saving new keys
          setTimeout(() => checkIntegrationStatus(), 1000);
        } else {
          setSaveMessage({ type: 'success', text: 'Settings saved locally. Some integrations may need restart to apply new keys.' });
        }
      } catch (backendError) {
        console.warn('Backend update failed, but settings saved locally:', backendError);
        setSaveMessage({ type: 'success', text: 'Settings saved locally. Restart the application to apply new API keys.' });
      }
      
      // Clear message after 5 seconds
      setTimeout(() => setSaveMessage(null), 5000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveMessage({ type: 'error', text: 'Failed to save settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleNotificationChange = (key: keyof NotificationSettings) => {
    setNotifications(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleProfileChange = (field: keyof ProfileData, value: string) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleApiKeyChange = (key: keyof ApiKeys, value: string) => {
    setApiKeys(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const toggleApiKeyVisibility = (keyName: string) => {
    setShowApiKey(prev => ({
      ...prev,
      [keyName]: !prev[keyName]
    }));
  };

  const validateApiKey = async (integration: string, key: string) => {
    // Basic validation - check if key is not empty and has reasonable length
    if (!key || key.trim().length < 10) {
      return { valid: false, message: 'API key appears to be invalid (too short)' };
    }

    // Try to test the key with a real API call
    try {
      let testResult = false;
      
      switch (integration) {
        case 'wassenger':
          // Test Wassenger key by trying to get device info
          const wassengerResponse = await fetch(`https://api.wassenger.com/v1/devices`, {
            headers: { 'Token': key }
          });
          testResult = wassengerResponse.ok;
          break;
          
        case 'airtable':
          // Test Airtable key by trying to connect to the base
          const airtableResponse = await fetch(`https://api.airtable.com/v0/${apiKeys.airtableBaseId}/Appointments?maxRecords=1`, {
            headers: { 'Authorization': `Bearer ${key}` }
          });
          testResult = airtableResponse.ok;
          break;
          
        default:
          testResult = true; // For pusher, we'll assume it's valid if format is correct
      }

      return { 
        valid: testResult, 
        message: testResult ? 'API key validated successfully!' : 'API key validation failed - please check the key' 
      };
    } catch (error) {
      return { valid: false, message: 'Could not validate API key - network error' };
    }
  };
  const handleAppearanceChange = (field: keyof AppearanceSettings, value: any) => {
    console.log(`[Settings] handleAppearanceChange: ${field} = ${value}`);
    console.log('[Settings] Current appearance before change:', appearance);
    
    // Ensure we have a valid base appearance
    const currentAppearance = appearance || {
      theme: 'light' as 'light' | 'dark' | 'auto',
      accentColor: '#9333ea',
      sidebarMode: 'expanded' as 'expanded' | 'auto' | 'collapsed'
    };
    
    // Create the updated appearance object
    const updatedAppearance = { ...currentAppearance, [field]: value };
    
    // Use updateAppearance with the complete updated object
    updateAppearance(updatedAppearance);
    
    console.log('[Settings] updateAppearance called with:', updatedAppearance);
  };

  const handleWhitelabelChange = (field: keyof WhitelabelSettings, value: any) => {
    setWhitelabel(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        setSaveMessage({ type: 'error', text: 'Please select a valid image file.' });
        return;
      }

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setSaveMessage({ type: 'error', text: 'Image file size must be less than 5MB.' });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setWhitelabel(prev => ({
          ...prev,
          logoUrl: result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const testIntegration = async (integration: string) => {
    setSaving(true);
    
    try {
      let response;
      let apiKey;
      
      switch (integration) {
        case 'wassenger':
          apiKey = apiKeys.wassenger;
          // Test with the current API key
          const validation = await validateApiKey('wassenger', apiKey);
          response = { ok: validation.valid };
          break;
        case 'airtable':
          apiKey = apiKeys.airtable;
          const airtableValidation = await validateApiKey('airtable', apiKey);
          response = { ok: airtableValidation.valid };
          break;
        case 'pusher':
          // For pusher, just check if all required fields are filled
          const pusherValid = apiKeys.pusherAppId && apiKeys.pusherKey && apiKeys.pusherSecret && apiKeys.pusherCluster;
          response = { ok: !!pusherValid };
          break;
        default:
          response = { ok: false };
      }

      const status = response.ok ? 'active' : 'error';
      setIntegrationStatus(prev => ({
        ...prev,
        [integration]: {
          status,
          lastSync: new Date().toISOString()
        }
      }));

      setSaveMessage({ 
        type: response.ok ? 'success' : 'error', 
        text: response.ok ? `${integration} connection successful!` : `${integration} connection failed - check API key`
      });
    } catch (error) {
      setIntegrationStatus(prev => ({
        ...prev,
        [integration]: {
          status: 'error',
          lastSync: prev[integration as keyof IntegrationStatus].lastSync
        }
      }));
      setSaveMessage({ type: 'error', text: `Failed to test ${integration} connection.` });
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMessage(null), 3000);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusDot = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const tabs = [
    { id: "profile", name: "Profile", icon: User },
    { id: "branding", name: "Branding", icon: Palette },
    { id: "notifications", name: "Notifications", icon: Bell },
    { id: "integrations", name: "Integrations", icon: Smartphone },
    { id: "appearance", name: "Appearance", icon: Settings },
    { id: "security", name: "Security", icon: Shield },
  ];

  const accentColors = [
    { name: 'Purple', value: '#9333ea' },
    { name: 'Blue', value: '#2563eb' },
    { name: 'Indigo', value: '#4f46e5' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Rose', value: '#f43f5e' },
    { name: 'Green', value: '#16a34a' },
    { name: 'Emerald', value: '#059669' },
    { name: 'Teal', value: '#0d9488' },
    { name: 'Cyan', value: '#0891b2' },
    { name: 'Orange', value: '#ea580c' },
    { name: 'Amber', value: '#d97706' },
    { name: 'Red', value: '#dc2626' },
  ];

  // Helper function to get accent color hex from color name
  const getAccentColorHex = (colorName: string): string => {
    const color = accentColors.find(c => c.name.toLowerCase() === colorName.toLowerCase());
    return color ? color.value : '#9333ea'; // Default to purple
  };

  // Helper function to get color name from hex value (reverse lookup)
  const getColorNameFromHex = (hexValue: string): string => {
    const color = accentColors.find(c => c.value.toLowerCase() === hexValue.toLowerCase());
    return color ? color.name : 'Purple'; // Default to Purple
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
      <style jsx>{`
        [data-color="#9333ea"] { background-color: #9333ea; }
        [data-color="#2563eb"] { background-color: #2563eb; }
        [data-color="#4f46e5"] { background-color: #4f46e5; }
        [data-color="#ec4899"] { background-color: #ec4899; }
        [data-color="#f43f5e"] { background-color: #f43f5e; }
        [data-color="#16a34a"] { background-color: #16a34a; }
        [data-color="#059669"] { background-color: #059669; }
        [data-color="#0d9488"] { background-color: #0d9488; }
        [data-color="#0891b2"] { background-color: #0891b2; }
        [data-color="#ea580c"] { background-color: #ea580c; }
        [data-color="#d97706"] { background-color: #d97706; }
        [data-color="#dc2626"] { background-color: #dc2626; }
        [data-color="#10B981"] { background-color: #10B981; }
        [data-color="#F59E0B"] { background-color: #F59E0B; }
        [data-color="#EF4444"] { background-color: #EF4444; }
        [data-color="#EC4899"] { background-color: #EC4899; }
        [data-color="#6366F1"] { background-color: #6366F1; }
        [data-color="#14B8A6"] { background-color: #14B8A6; }
      `}</style>
      {/* Sidebar */}
      <Sidebar
        darkMode={isDarkMode}
        isCollapsed={sidebarCollapsed}
        setIsCollapsed={setSidebarCollapsed}
      />
      
      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Header */}
        <header
          className={`border-b transition-all duration-300 backdrop-blur-sm ${
            isDarkMode
              ? "bg-gray-800/90 border-gray-700"
              : "bg-white/80 border-purple-100"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <div className="flex items-center space-x-3">
                  <div>
                    <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      Settings
                    </h1>
                    <p className={`text-sm hidden sm:block ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      Manage your account and application preferences
                    </p>
                  </div>
                </div>
              </div>
              
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </header>

        {/* Settings Content */}
        <div className={`p-4 sm:p-6 max-w-6xl mx-auto ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>

      {/* Save Message */}
      {saveMessage && (
        <div className={`mb-6 p-4 rounded-lg flex items-center space-x-2 ${
          saveMessage.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {saveMessage.type === 'success' ? (
            <Check className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span>{saveMessage.text}</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
        {/* Mobile Tab Navigation */}
        <div className="lg:hidden">
          <div className={`flex overflow-x-auto space-x-1 p-1 rounded-lg ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-colors whitespace-nowrap text-sm ${
                    activeTab === tab.id
                      ? `${isDarkMode ? 'bg-gray-700 text-purple-400' : 'bg-white text-purple-600'} shadow-sm`
                      : `${isDarkMode ? 'text-gray-400 hover:text-gray-200' : 'text-gray-600 hover:text-gray-900'}`
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="font-medium">{tab.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Sidebar */}
        <div className="hidden lg:block lg:w-64 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeTab === tab.id
                    ? `${isDarkMode ? 'bg-purple-900 text-purple-300 border-l-4 border-purple-400' : 'bg-purple-100 text-purple-600 border-l-4 border-purple-600'}`
                    : `${isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className={`flex-1 rounded-lg shadow-sm border p-4 sm:p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          {activeTab === "profile" && (
            <div className="space-y-6">
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Profile Settings</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="businessName" className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Business Name *
                  </label>
                  <input
                    id="businessName"
                    type="text"
                    value={profileData.businessName}
                    onChange={(e) => handleProfileChange('businessName', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="ownerName" className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Owner Name *
                  </label>
                  <input
                    id="ownerName"
                    type="text"
                    value={profileData.ownerName}
                    onChange={(e) => handleProfileChange('ownerName', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="phoneNumber" className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Phone Number *
                  </label>
                  <input
                    id="phoneNumber"
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => handleProfileChange('phone', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="emailAddress" className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Email
                  </label>
                  <input
                    id="emailAddress"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => handleProfileChange('email', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label htmlFor="businessAddress" className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Business Address
                  </label>
                  <textarea
                    id="businessAddress"
                    rows={3}
                    value={profileData.address}
                    onChange={(e) => handleProfileChange('address', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "branding" && (
            <div className="space-y-6">
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Branding & Whitelabel</h2>
              <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Customize the dashboard appearance with your own branding.</p>
              
              <div className="space-y-6">
                {/* Whitelabel Toggle */}
                <div className={`flex items-center justify-between p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div>
                    <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Enable Whitelabel</h3>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Use custom branding instead of default Serena branding</p>
                  </div>
                  <label htmlFor="whitelabelEnabled" className="relative inline-flex items-center cursor-pointer">
                    <input
                      id="whitelabelEnabled"
                      type="checkbox"
                      checked={whitelabel.enabled}
                      onChange={(e) => handleWhitelabelChange('enabled', e.target.checked)}
                      className="sr-only peer"
                      aria-label="Enable whitelabel branding"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                {/* Dashboard Title */}
                <div className={`transition-opacity duration-300 ${whitelabel.enabled ? 'opacity-100' : 'opacity-50'}`}>
                  <label htmlFor="dashboardTitle" className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Dashboard Title
                  </label>
                  <input
                    id="dashboardTitle"
                    type="text"
                    value={whitelabel.dashboardTitle}
                    onChange={(e) => handleWhitelabelChange('dashboardTitle', e.target.value)}
                    disabled={!whitelabel.enabled}
                    placeholder="Enter your dashboard title"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-purple-500 focus:border-purple-500 disabled:cursor-not-allowed ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400 disabled:bg-gray-700 disabled:text-gray-400' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-100 disabled:text-gray-500'}`}
                  />
                  <p className="text-xs text-gray-500 mt-1">This will appear in the sidebar and page titles</p>
                </div>

                {/* Logo Upload */}
                <div className={`transition-opacity duration-300 ${whitelabel.enabled ? 'opacity-100' : 'opacity-50'}`}>
                  <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Logo Image
                  </label>
                  <div className="flex items-start space-x-4">
                    {/* Logo Preview */}
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                        {whitelabel.logoUrl ? (
                          <img
                            src={whitelabel.logoUrl}
                            alt="Logo preview"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="text-center">
                            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center mx-auto mb-1">
                              <span className="text-white font-bold text-sm">
                                {whitelabel.dashboardTitle.charAt(0).toUpperCase() || 'L'}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Upload Controls */}
                    <div className="flex-1">
                      <input
                        type="file"
                        id="logoUpload"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        disabled={!whitelabel.enabled}
                        className="hidden"
                      />
                      <label
                        htmlFor="logoUpload"
                        className={`inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                          whitelabel.enabled
                            ? 'text-gray-700 bg-white hover:bg-gray-50'
                            : 'text-gray-400 bg-gray-100 cursor-not-allowed'
                        }`}
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        Upload Logo
                      </label>
                      {whitelabel.logoUrl && whitelabel.enabled && (
                        <button
                          onClick={() => handleWhitelabelChange('logoUrl', '')}
                          className="ml-2 px-3 py-2 text-sm text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      )}
                      <p className="text-xs text-gray-500 mt-2">
                        Recommended: Square image, max 5MB. Supports PNG, JPG, SVG formats.
                        <br />
                        Image will be automatically resized to fit the sidebar.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Preview Section */}
                {whitelabel.enabled && (
                  <div className="border-t pt-6">
                    <h3 className={`text-lg font-medium mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Preview</h3>
                    <div className={`rounded-lg p-4 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                      <div className={`flex items-center space-x-3 p-3 rounded-lg shadow-sm ${isDarkMode ? 'bg-gray-600' : 'bg-white'}`}>
                        <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center overflow-hidden">
                          {whitelabel.logoUrl ? (
                            <img
                              src={whitelabel.logoUrl}
                              alt="Logo preview"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-white font-bold text-sm">
                              {whitelabel.dashboardTitle.charAt(0).toUpperCase() || 'L'}
                            </span>
                          )}
                        </div>
                        <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                          {whitelabel.dashboardTitle || 'Dashboard Title'}
                        </span>
                      </div>
                      <p className={`text-xs mt-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>This is how your branding will appear in the sidebar</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6">
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Notification Preferences</h2>
              
              <div className="space-y-4">
                <div className={`flex items-center justify-between p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div>
                    <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>New Bookings</h3>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Get notified when new appointments are scheduled</p>
                  </div>
                  <label htmlFor="newBookings" className="relative inline-flex items-center cursor-pointer">
                    <input
                      id="newBookings"
                      type="checkbox"
                      checked={notifications.newBookings}
                      onChange={() => handleNotificationChange('newBookings')}
                      className="sr-only peer"
                      aria-label="Enable new bookings notifications"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className={`flex items-center justify-between p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div>
                    <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Appointment Reminders</h3>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Send reminders to clients before appointments</p>
                  </div>
                  <label htmlFor="reminders" className="relative inline-flex items-center cursor-pointer">
                    <input
                      id="reminders"
                      type="checkbox"
                      checked={notifications.reminders}
                      onChange={() => handleNotificationChange('reminders')}
                      className="sr-only peer"
                      aria-label="Enable appointment reminders"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className={`flex items-center justify-between p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div>
                    <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Payment Notifications</h3>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Get notified about payment confirmations and failures</p>
                  </div>
                  <label htmlFor="payments" className="relative inline-flex items-center cursor-pointer">
                    <input
                      id="payments"
                      type="checkbox"
                      checked={notifications.payments}
                      onChange={() => handleNotificationChange('payments')}
                      className="sr-only peer"
                      aria-label="Enable payment notifications"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className={`flex items-center justify-between p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div>
                    <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Marketing Updates</h3>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Receive updates about new features and promotions</p>
                  </div>
                  <label htmlFor="marketing" className="relative inline-flex items-center cursor-pointer">
                    <input
                      id="marketing"
                      type="checkbox"
                      checked={notifications.marketing}
                      onChange={() => handleNotificationChange('marketing')}
                      className="sr-only peer"
                      aria-label="Enable marketing notifications"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === "integrations" && (
            <div className="space-y-6">
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>API Integrations</h2>
              <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Configure your API keys for third-party integrations. Changes are saved locally and can be applied by restarting the application.</p>
              
              <div className="space-y-6">
                {/* Wassenger Integration */}
                <div className="p-6 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <Smartphone className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">WhatsApp Business (Wassenger)</h3>
                        <p className="text-sm text-gray-600">WhatsApp API for business messaging</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusDot(integrationStatus.wassenger.status)}`}></div>
                        <span className={`text-sm ${getStatusColor(integrationStatus.wassenger.status)}`}>
                          {integrationStatus.wassenger.status === 'active' ? 'Active' : 'Error'}
                        </span>
                      </div>
                      <button
                        onClick={() => testIntegration('wassenger')}
                        disabled={saving}
                        className="px-3 py-1 text-sm bg-purple-100 text-purple-600 rounded hover:bg-purple-200 disabled:opacity-50"
                      >
                        {saving ? 'Testing...' : 'Test'}
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Wassenger API Key *
                      </label>
                      <div className="flex">
                        <input
                          type={showApiKey.wassenger ? "text" : "password"}
                          value={apiKeys.wassenger}
                          onChange={(e) => handleApiKeyChange('wassenger', e.target.value)}
                          className={`flex-1 px-3 py-2 border rounded-l-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                          placeholder="Enter your Wassenger API key"
                        />
                        <button
                          onClick={() => toggleApiKeyVisibility('wassenger')}
                          className={`px-3 py-2 border border-l-0 rounded-r-lg ${isDarkMode ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-gray-300' : 'border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                        >
                          {showApiKey.wassenger ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Get your API key from <a href="https://app.wassenger.com" target="_blank" rel="noopener" className="text-purple-600 hover:underline">Wassenger Dashboard</a></p>
                    </div>
                    
                    <div className={`grid grid-cols-2 gap-4 text-sm p-3 rounded-lg ${isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-50 text-gray-900'}`}>
                      <div><span className="font-medium">Open Chats:</span> 674</div>
                      <div><span className="font-medium">Contacts:</span> 2,756</div>
                      <div><span className="font-medium">Group Chats:</span> 130</div>
                      <div><span className="font-medium">Plan:</span> IO Professional</div>
                    </div>
                    
                    <div className="text-xs text-gray-500">
                      Last sync: {new Date(integrationStatus.wassenger.lastSync).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Airtable Integration */}
                <div className="p-6 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Globe className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">Airtable</h3>
                        <p className="text-sm text-gray-600">Database integration for appointments and clients</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusDot(integrationStatus.airtable.status)}`}></div>
                        <span className={`text-sm ${getStatusColor(integrationStatus.airtable.status)}`}>
                          {integrationStatus.airtable.status === 'active' ? 'Connected' : 'Error'}
                        </span>
                      </div>
                      <button
                        onClick={() => testIntegration('airtable')}
                        disabled={saving}
                        className="px-3 py-1 text-sm bg-purple-100 text-purple-600 rounded hover:bg-purple-200 disabled:opacity-50"
                      >
                        {saving ? 'Testing...' : 'Test'}
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Airtable API Key *
                      </label>
                      <div className="flex">
                        <input
                          type={showApiKey.airtable ? "text" : "password"}
                          value={apiKeys.airtable}
                          onChange={(e) => handleApiKeyChange('airtable', e.target.value)}
                          className={`flex-1 px-3 py-2 border rounded-l-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                          placeholder="Enter your Airtable API key (starts with 'pat')"
                        />
                        <button
                          onClick={() => toggleApiKeyVisibility('airtable')}
                          className={`px-3 py-2 border border-l-0 rounded-r-lg ${isDarkMode ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-gray-300' : 'border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                        >
                          {showApiKey.airtable ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Create a personal access token in <a href="https://airtable.com/create/tokens" target="_blank" rel="noopener" className="text-purple-600 hover:underline">Airtable</a></p>
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Base ID *
                      </label>
                      <input
                        type="text"
                        value={apiKeys.airtableBaseId}
                        onChange={(e) => handleApiKeyChange('airtableBaseId', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500"
                        placeholder="Enter your Airtable Base ID (starts with 'app')"
                      />
                      <p className="text-xs text-gray-500 mt-1">Find your Base ID in the <a href="https://airtable.com/api" target="_blank" rel="noopener" className="text-purple-600 hover:underline">Airtable API documentation</a></p>
                    </div>
                    
                    <div className="text-xs text-gray-500">
                      Last sync: {new Date(integrationStatus.airtable.lastSync).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Pusher Integration */}
                <div className="p-6 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Bell className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">Pusher (Real-time)</h3>
                        <p className="text-sm text-gray-600">Live notifications and real-time updates</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusDot(integrationStatus.pusher.status)}`}></div>
                        <span className={`text-sm ${getStatusColor(integrationStatus.pusher.status)}`}>
                          {integrationStatus.pusher.status === 'active' ? 'Active' : 'Error'}
                        </span>
                      </div>
                      <button
                        onClick={() => testIntegration('pusher')}
                        disabled={saving}
                        className="px-3 py-1 text-sm bg-purple-100 text-purple-600 rounded hover:bg-purple-200 disabled:opacity-50"
                      >
                        {saving ? 'Testing...' : 'Test'}
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                          App ID *
                        </label>
                        <input
                          type="text"
                          value={apiKeys.pusherAppId}
                          onChange={(e) => handleApiKeyChange('pusherAppId', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500"
                          placeholder="Enter Pusher App ID"
                        />
                      </div>
                      
                      <div>
                        <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                          Cluster *
                        </label>
                        <input
                          type="text"
                          value={apiKeys.pusherCluster}
                          onChange={(e) => handleApiKeyChange('pusherCluster', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500"
                          placeholder="e.g., us2, eu, ap2"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Key *
                      </label>
                      <div className="flex">
                        <input
                          type={showApiKey.pusherKey ? "text" : "password"}
                          value={apiKeys.pusherKey}
                          onChange={(e) => handleApiKeyChange('pusherKey', e.target.value)}
                          className={`flex-1 px-3 py-2 border rounded-l-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                          placeholder="Enter Pusher Key"
                        />
                        <button
                          onClick={() => toggleApiKeyVisibility('pusherKey')}
                          className={`px-3 py-2 border border-l-0 rounded-r-lg ${isDarkMode ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-gray-300' : 'border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                        >
                          {showApiKey.pusherKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Secret *
                      </label>
                      <div className="flex">
                        <input
                          type={showApiKey.pusherSecret ? "text" : "password"}
                          value={apiKeys.pusherSecret}
                          onChange={(e) => handleApiKeyChange('pusherSecret', e.target.value)}
                          className={`flex-1 px-3 py-2 border rounded-l-lg text-sm font-mono focus:ring-purple-500 focus:border-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`}
                          placeholder="Enter Pusher Secret"
                        />
                        <button
                          onClick={() => toggleApiKeyVisibility('pusherSecret')}
                          className={`px-3 py-2 border border-l-0 rounded-r-lg ${isDarkMode ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-gray-300' : 'border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                        >
                          {showApiKey.pusherSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    
                    <p className="text-xs text-gray-500">Get your Pusher credentials from <a href="https://dashboard.pusher.com" target="_blank" rel="noopener" className="text-purple-600 hover:underline">Pusher Dashboard</a></p>
                    
                    <div className="text-xs text-gray-500">
                      Last sync: {new Date(integrationStatus.pusher.lastSync).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Instructions */}
                <div className={`p-4 border rounded-lg ${isDarkMode ? 'bg-blue-900/20 border-blue-700' : 'bg-blue-50 border-blue-200'}`}>
                  <div className="flex items-start space-x-2">
                    <AlertCircle className={`w-5 h-5 mt-0.5 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                    <div>
                      <h4 className={`font-medium ${isDarkMode ? 'text-blue-300' : 'text-blue-800'}`}>Setup Instructions</h4>
                      <p className={`text-sm mt-1 ${isDarkMode ? 'text-blue-200' : 'text-blue-700'}`}>
                        1. Enter your API keys above<br/>
                        2. Click "Test" to validate each integration<br/>
                        3. Click "Save Changes" to store your configuration<br/>
                        4. Restart the application to apply new API keys to the backend
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-6">
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Appearance</h2>
              
              <div className="space-y-6">
                <div>
                  <h3 className={`font-medium mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Theme</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div 
                      onClick={() => handleAppearanceChange('theme', 'light')}
                      className={`p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                        (appearance?.theme || 'light') === 'light' ? 'border-purple-600' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-full h-16 bg-gradient-to-br from-white to-gray-100 rounded mb-2 border"></div>
                      <p className="text-sm font-medium text-center">Light</p>
                    </div>
                    <div 
                      onClick={() => handleAppearanceChange('theme', 'dark')}
                      className={`p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                        (appearance?.theme || 'light') === 'dark' ? 'border-purple-600' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-full h-16 bg-gradient-to-br from-gray-800 to-gray-900 rounded mb-2"></div>
                      <p className="text-sm font-medium text-center">Dark</p>
                    </div>
                    <div 
                      onClick={() => handleAppearanceChange('theme', 'auto')}
                      className={`p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                        (appearance?.theme || 'light') === 'auto' ? 'border-purple-600' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-full h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded mb-2"></div>
                      <p className="text-sm font-medium text-center">Auto</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className={`font-medium mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Accent Color</h3>
                  <div className="flex space-x-3">
                    {accentColors.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => handleAppearanceChange('accentColor', color.value)}
                        className={`w-8 h-8 rounded-full border-2 transition-colors ${
                          (appearance?.accentColor || '#9333ea') === color.value
                            ? 'border-gray-800 scale-110'
                            : 'border-gray-200 hover:border-gray-400'
                        }`}
                        style={{ backgroundColor: color.value }}
                        data-color={color.value}
                        title={color.name}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className={`font-medium mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Sidebar</h3>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="sidebar" 
                        checked={(appearance?.sidebarMode || 'expanded') === 'expanded'}
                        onChange={() => handleAppearanceChange('sidebarMode', 'expanded')}
                        className="mr-2 text-purple-600" 
                      />
                      <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>Always expanded</span>
                    </label>
                    <label className="flex items-center">
                      <input 
                        type="radio" 
                        name="sidebar" 
                        checked={(appearance?.sidebarMode || 'expanded') === 'collapsed'}
                        onChange={() => handleAppearanceChange('sidebarMode', 'collapsed')}
                        className="mr-2 text-purple-600" 
                      />
                      <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>Always collapsed</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6">
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Security</h2>
              
              <div className="space-y-4">
                <div className={`p-4 border rounded-lg ${isDarkMode ? 'bg-yellow-900/20 border-yellow-700' : 'bg-yellow-50 border-yellow-200'}`}>
                  <div className="flex items-center space-x-2 mb-2">
                    <Shield className="w-5 h-5 text-yellow-600" />
                    <h3 className={`font-medium ${isDarkMode ? 'text-yellow-300' : 'text-yellow-800'}`}>Security Status</h3>
                  </div>
                  <p className={`text-sm ${isDarkMode ? 'text-yellow-200' : 'text-yellow-700'}`}>Your account is secured with API key authentication. Consider enabling two-factor authentication for additional security.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className={`font-medium mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>API Access</h3>
                    <div className="space-y-2">
                      <div className={`flex items-center justify-between p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>Wassenger API Access</span>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusDot(integrationStatus.wassenger.status)}`}></div>
                          <span className={`text-sm ${getStatusColor(integrationStatus.wassenger.status)}`}>
                            {integrationStatus.wassenger.status === 'active' ? 'Active' : 'Error'}
                          </span>
                        </div>
                      </div>
                      <div className={`flex items-center justify-between p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>Airtable Integration</span>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusDot(integrationStatus.airtable.status)}`}></div>
                          <span className={`text-sm ${getStatusColor(integrationStatus.airtable.status)}`}>
                            {integrationStatus.airtable.status === 'active' ? 'Active' : 'Error'}
                          </span>
                        </div>
                      </div>
                      <div className={`flex items-center justify-between p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>Pusher Real-time</span>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusDot(integrationStatus.pusher.status)}`}></div>
                          <span className={`text-sm ${getStatusColor(integrationStatus.pusher.status)}`}>
                            {integrationStatus.pusher.status === 'active' ? 'Active' : 'Error'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className={`font-medium mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Session Management</h3>
                    <div className="space-y-2">
                      <div className={`flex items-center justify-between p-3 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                        <div>
                          <span className={`text-sm font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-900'}`}>Current Session</span>
                          <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Chrome on Windows • Dubai, UAE</p>
                        </div>
                        <span className="text-sm text-green-600">Active Now</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Save Button */}
          <div className="flex justify-end pt-6 border-t border-gray-200 mt-8">
            <button 
              onClick={handleSave}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
    </div>
  );
}