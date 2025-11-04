"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  MessageCircle,
  Users,
  Phone,
  BarChart3,
  DollarSign,
  Tag,
  Settings,
  Menu,
  X,
  Home,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  UserPlus,
} from "lucide-react";

interface SidebarProps {
  darkMode: boolean;
  isCollapsed?: boolean;
  setIsCollapsed?: (collapsed: boolean) => void;
}

// Helper function to get accent color classes
const getAccentColorClass = (color: string, type: 'bg-dark' | 'bg-light' | 'text-dark' | 'text-light') => {
  const colorMap: Record<string, Record<string, string>> = {
    purple: {
      'bg-dark': 'bg-purple-900',
      'bg-light': 'bg-purple-100',
      'text-dark': 'text-purple-300',
      'text-light': 'text-purple-600'
    },
    blue: {
      'bg-dark': 'bg-blue-900',
      'bg-light': 'bg-blue-100',
      'text-dark': 'text-blue-300',
      'text-light': 'text-blue-600'
    },
    indigo: {
      'bg-dark': 'bg-indigo-900',
      'bg-light': 'bg-indigo-100',
      'text-dark': 'text-indigo-300',
      'text-light': 'text-indigo-600'
    },
    pink: {
      'bg-dark': 'bg-pink-900',
      'bg-light': 'bg-pink-100',
      'text-dark': 'text-pink-300',
      'text-light': 'text-pink-600'
    },
    rose: {
      'bg-dark': 'bg-rose-900',
      'bg-light': 'bg-rose-100',
      'text-dark': 'text-rose-300',
      'text-light': 'text-rose-600'
    },
    green: {
      'bg-dark': 'bg-green-900',
      'bg-light': 'bg-green-100',
      'text-dark': 'text-green-300',
      'text-light': 'text-green-600'
    },
    emerald: {
      'bg-dark': 'bg-emerald-900',
      'bg-light': 'bg-emerald-100',
      'text-dark': 'text-emerald-300',
      'text-light': 'text-emerald-600'
    },
    teal: {
      'bg-dark': 'bg-teal-900',
      'bg-light': 'bg-teal-100',
      'text-dark': 'text-teal-300',
      'text-light': 'text-teal-600'
    },
    cyan: {
      'bg-dark': 'bg-cyan-900',
      'bg-light': 'bg-cyan-100',
      'text-dark': 'text-cyan-300',
      'text-light': 'text-cyan-600'
    },
    orange: {
      'bg-dark': 'bg-orange-900',
      'bg-light': 'bg-orange-100',
      'text-dark': 'text-orange-300',
      'text-light': 'text-orange-600'
    },
    amber: {
      'bg-dark': 'bg-amber-900',
      'bg-light': 'bg-amber-100',
      'text-dark': 'text-amber-300',
      'text-light': 'text-amber-600'
    },
    red: {
      'bg-dark': 'bg-red-900',
      'bg-light': 'bg-red-100',
      'text-dark': 'text-red-300',
      'text-light': 'text-red-600'
    }
  };
  
  return colorMap[color]?.[type] || colorMap.purple[type];
};

export default function Sidebar({ darkMode, isCollapsed: externalIsCollapsed, setIsCollapsed: externalSetIsCollapsed }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [internalIsCollapsed, setInternalIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [brandingData, setBrandingData] = useState({
    title: "Serena",
    logoUrl: "",
    enabled: false
  });
  const [accentColor, setAccentColor] = useState('purple');

  // Use external state if provided, otherwise use internal state
  const isCollapsed = externalIsCollapsed !== undefined ? externalIsCollapsed : internalIsCollapsed;
  const setIsCollapsed = externalSetIsCollapsed || setInternalIsCollapsed;

  // Load branding data and accent color from localStorage
  useEffect(() => {
    const loadBrandingData = () => {
      try {
        // Load whitelabel settings
        const savedWhitelabel = localStorage.getItem('serena_whitelabel');
        const savedProfile = localStorage.getItem('serena_profile');
        
        // Load accent color
        const savedAppearance = localStorage.getItem('serena_appearance');
        if (savedAppearance) {
          const appearanceData = JSON.parse(savedAppearance);
          if (appearanceData.accentColor) {
            setAccentColor(appearanceData.accentColor);
          }
        }
        
        let title = "Serena";
        let logoUrl = "";
        let enabled = false;

        if (savedWhitelabel) {
          const whitelabel = JSON.parse(savedWhitelabel);
          enabled = whitelabel.enabled || false;
          
          if (enabled) {
            title = whitelabel.dashboardTitle || "Dashboard";
            logoUrl = whitelabel.logoUrl || "";
          }
        }

        // If whitelabel is not enabled, try to use business name from profile
        if (!enabled && savedProfile) {
          const profile = JSON.parse(savedProfile);
          const businessName = profile.businessName || "Serena";
          // Extract first word or keep short name for sidebar
          title = businessName.split(' ')[0] || "Serena";
        }

        setBrandingData({ title, logoUrl, enabled });
      } catch (error) {
        console.warn('Failed to load branding data:', error);
        setBrandingData({ title: "Serena", logoUrl: "", enabled: false });
      }
    };

    loadBrandingData();

    // Listen for storage changes and custom events to update branding in real-time
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'serena_whitelabel' || e.key === 'serena_profile') {
        loadBrandingData();
      }
      if (e.key === 'serena_appearance') {
        try {
          const appearanceData = JSON.parse(e.newValue || '{}');
          if (appearanceData.accentColor) {
            setAccentColor(appearanceData.accentColor);
          }
        } catch (error) {
          console.warn('Failed to parse appearance data:', error);
        }
      }
    };

    const handleBrandingUpdate = () => {
      loadBrandingData();
    };

    const handleAppearanceUpdate = () => {
      try {
        const savedAppearance = localStorage.getItem('serena_appearance');
        if (savedAppearance) {
          const appearanceData = JSON.parse(savedAppearance);
          if (appearanceData.accentColor) {
            setAccentColor(appearanceData.accentColor);
          }
        }
      } catch (error) {
        console.warn('Failed to load appearance data:', error);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('brandingUpdated', handleBrandingUpdate);
    window.addEventListener('appearanceUpdated', handleAppearanceUpdate);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('brandingUpdated', handleBrandingUpdate);
      window.removeEventListener('appearanceUpdated', handleAppearanceUpdate);
    };
  }, []);

  const navigation = [
    { name: "Dashboard", href: "/", icon: Home },
    { name: "Conversations", href: "/conversations", icon: MessageCircle },
    { name: "Clients", href: "/clients", icon: Users },
    { name: "Calendar", href: "/calendar", icon: CalendarDays },
    { name: "Booking Admin", href: "/booking-admin", icon: Clock },
    { name: "Employees", href: "/employees", icon: UserPlus },
    { name: "Voice Calls", href: "/voice-calls", icon: Phone },
    { name: "Analytics", href: "/analytics", icon: BarChart3 },
    { name: "Promotions", href: "/promotions", icon: Tag },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-40 transition-all duration-300 ${
          darkMode
            ? "bg-gray-800 border-r border-gray-700"
            : "bg-white border-r border-gray-200"
        } ${
          isCollapsed ? "w-16" : "w-64"
        } ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4">
            {!isCollapsed && (
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 ${getAccentColorClass(accentColor, 'text-light').replace('text-', 'bg-')} rounded-lg flex items-center justify-center overflow-hidden`}>
                  {brandingData.enabled && brandingData.logoUrl ? (
                    <img
                      src={brandingData.logoUrl}
                      alt={`${brandingData.title} logo`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-white font-bold text-sm">
                      {brandingData.title.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{brandingData.title}</span>
              </div>
            )}
            <button
              onClick={() => setIsCollapsed?.(!isCollapsed)}
              className={`hidden lg:flex p-1 rounded-lg transition-colors ${
                darkMode
                  ? "hover:bg-gray-700 text-gray-400 hover:text-gray-300"
                  : "hover:bg-gray-100 text-gray-500"
              }`}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? (
                <ChevronRight className="w-5 h-5" />
              ) : (
                <ChevronLeft className="w-5 h-5" />
              )}
            </button>
            <button
              onClick={() => setIsMobileOpen(false)}
              className={`lg:hidden p-1 rounded-lg transition-colors ${
                darkMode
                  ? "hover:bg-gray-700 text-gray-400 hover:text-gray-300"
                  : "hover:bg-gray-100 text-gray-500"
              }`}
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    router.push(item.href);
                    setIsMobileOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                    isActive(item.href)
                      ? darkMode
                        ? getAccentColorClass(accentColor, 'bg-dark') + ' ' + getAccentColorClass(accentColor, 'text-dark')
                        : getAccentColorClass(accentColor, 'bg-light') + ' ' + getAccentColorClass(accentColor, 'text-light')
                      : darkMode
                        ? "text-gray-300 hover:bg-gray-700 hover:text-white"
                        : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!isCollapsed && <span className="text-sm">{item.name}</span>}
                </button>
              );
            })}
          </nav>

          {/* Footer */}
          <div className={`p-4 border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className={`flex items-center text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
              {!isCollapsed && <span>Online</span>}
            </div>
            {!isCollapsed && (
              <div className={`text-xs mt-1 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>Version 1.0.0</div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className={`fixed top-4 left-4 z-50 lg:hidden p-2 rounded-lg shadow-lg border transition-colors ${
          darkMode
            ? "bg-gray-800 border-gray-700 text-white hover:bg-gray-700"
            : "bg-white border-gray-200 text-gray-900 hover:bg-gray-50"
        }`}
        title="Open menu"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>
    </>
  );
}
