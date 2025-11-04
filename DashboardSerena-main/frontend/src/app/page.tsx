"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  MessageCircle,
  Calendar,
  Users,
  TrendingUp,
  Search,
  Filter,
  Phone,
  Star,
  Clock,
  DollarSign,
  UserCheck,
  AlertTriangle,
  Plus,
  Settings,
  Moon,
  Sun,
  ArrowRight,
  ExternalLink,
  Loader2,
  AlertCircle,
} from "lucide-react";

import Sidebar from "@/components/Sidebar";
import KPICard from "@/components/KPICard";
import ConversationCard from "@/components/ConversationCard";
import { cachedFetch, CACHE_KEYS, dataCache } from "@/lib/cache";
import AvailabilitySlot from "@/components/AvailabilitySlot";
import VoiceCallCard from "@/components/VoiceCallCard";
import { useTheme } from "@/contexts/ThemeContext";

// Interfaces for WhatsApp data
interface WassengerChat {
  id: string;
  contact: {
    name?: string;
    number: string;
  };
  lastMessage?: {
    body?: string;
    fromMe: boolean;
    timestamp: number;
  };
  unreadCount: number;
}

// Must match the interface expected by ConversationCard component
interface Conversation {
  id: number;
  client: string;
  lastMessage: string;
  time: string;
  status: 'new' | 'pending' | 'replied';
  unread: number;
  tag: string;
}

// Interface for employee availability
interface Employee {
  name: string;
  is_busy: boolean;
  free_at: string | null;
  next_appointment: string | null;
}

interface EmployeeAvailability {
  employees: Employee[];
  current_time: string;
  business_hours: {
    start: string;
    end: string;
  };
}

export default function Dashboard() {
  const router = useRouter();
  const { isDarkMode, appearance } = useTheme();
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // States for WhatsApp conversations
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // State for dashboard statistics
  const [dashboardStats, setDashboardStats] = useState({
    appointments_this_week: 0,
    appointments_this_month: 0,
    revenue_this_month: 0,
    no_show_rate: 0
  });
  
  // State for employee availability
  const [employeeAvailability, setEmployeeAvailability] = useState<EmployeeAvailability>({
    employees: [],
    current_time: '',
    business_hours: { start: '9:30 AM', end: '5:30 PM' }
  });
  
  // State for voice calls
  const [voiceCalls, setVoiceCalls] = useState<any[]>([]);
  
  // State for client insights
  const [clientInsights, setClientInsights] = useState<any[]>([]);
  
  // State for sidebar collapse
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Theme is now managed globally - no individual theme management needed

  // Fetch WhatsApp conversations from Wassenger API
  useEffect(() => {
    async function fetchWhatsAppChats() {
      setIsLoading(true);
      setError(null);
      
      try {
        // Use the Next.js proxy instead of direct backend call
        console.log('[DEBUG] Fetching conversations from: /api/conversations');
        
        const data = await cachedFetch(
          CACHE_KEYS.CONVERSATIONS,
          async () => {
            const response = await fetch('/api/conversations', {
              method: "GET",
              headers: {
                "Content-Type": "application/json"
              }
            });
            
            console.log('[DEBUG] Response status:', response.status);
            console.log('[DEBUG] Response headers:', response.headers);
            
            if (!response.ok) {
              const errorText = await response.text();
              console.error("Wassenger API error response:", errorText);
              throw new Error(`Failed to fetch chats: ${response.status} - ${errorText}`);
            }
            
            return response.json();
          },
          2 * 60 * 1000 // 2 minutes cache
        );
        
        console.log("Backend API response:", data);
        
        // The backend already returns data in the correct format
        // Just need to ensure IDs are numbers for the ConversationCard component
        const conversationsWithNumericIds: Conversation[] = data.map((conv: any, index: number) => ({
          ...conv,
          id: typeof conv.id === 'number' ? conv.id : index + 1,
          actualId: conv.id // Store the actual ID for navigation
        }));
        
        setConversations(conversationsWithNumericIds);
      } catch (err) {
        console.error("Error fetching WhatsApp chats:", err);
        
        // For development/testing, fallback to mock data if API call fails
        if (process.env.NODE_ENV !== 'production') {
          console.log("Using mock WhatsApp conversation data for development");
          
          // Mock conversations for development/testing
          const mockConversations: Conversation[] = [
            {
              id: 1,
              client: "Sarah Johnson",
              lastMessage: "Hi, I need to reschedule my appointment for tomorrow. Can we move it to Friday afternoon?",
              time: "2 min ago",
              status: "new",
              unread: 2,
              tag: "VIP",
            },
            {
              id: 2,
              client: "Mike Chen",
              lastMessage: "Thank you for the reminder! See you at 3pm. Should I bring anything specific?",
              time: "15 min ago",
              status: "replied",
              unread: 0,
              tag: "Regular",
            },
            {
              id: 3,
              client: "Emma Davis",
              lastMessage: "What services do you offer for hair coloring? I'm looking for highlights.",
              time: "1 hour ago",
              status: "pending",
              unread: 1,
              tag: "New Client",
            },
            {
              id: 4,
              client: "Nej",
              lastMessage: "Is there any availability this weekend for a full facial treatment?",
              time: "18 hours ago",
              status: "pending",
              unread: 0,
              tag: "Regular",
            },
            {
              id: 5,
              client: "Elaine Tabeer-AUH",
              lastMessage: "Thanks for the appointment confirmation. Looking forward to it!",
              time: "49 min ago",
              status: "replied",
              unread: 0,
              tag: "Regular",
            },
            {
              id: 6,
              client: "Aisha Omar",
              lastMessage: "Do you have any special promotions for bridal packages this month?",
              time: "3 hours ago",
              status: "new",
              unread: 1,
              tag: "New Client",
            },
            {
              id: 7,
              client: "Fatima Al-Farsi",
              lastMessage: "I've sent the reference photos for my hairstyle. Please let me know if you need anything else.",
              time: "5 hours ago",
              status: "replied",
              unread: 0,
              tag: "Regular",
            }
          ];
          
          setConversations(mockConversations);
          setError("Using mock data - API connection failed: " + (err instanceof Error ? err.message : String(err)));
        } else {
          setError("Failed to load conversations. Please try again later.");
        }
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchWhatsAppChats();
    
    // Set up polling every 30 seconds for new messages
    const interval = setInterval(fetchWhatsAppChats, 30000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Fetch dashboard statistics
  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        const stats = await cachedFetch(
          'dashboard_statistics',
          async () => {
            const response = await fetch('/api/dashboard/statistics');
            if (!response.ok) throw new Error('Failed to fetch dashboard statistics');
            return response.json();
          },
          2 * 60 * 1000 // 2 minutes cache
        );
        setDashboardStats(stats);
      } catch (error) {
        console.error('Error fetching dashboard statistics:', error);
      }
    }
    
    fetchDashboardStats();
    
    // Refresh statistics every 5 minutes
    const interval = setInterval(fetchDashboardStats, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Fetch employee availability
  useEffect(() => {
    async function fetchEmployeeAvailability() {
      try {
        const data = await cachedFetch(
          'employee_availability',
          async () => {
            const response = await fetch('/api/employees/availability');
            if (!response.ok) throw new Error('Failed to fetch employee availability');
            return response.json();
          },
          3 * 60 * 1000 // 3 minutes cache
        );
        setEmployeeAvailability(data);
      } catch (error) {
        console.error('Error fetching employee availability:', error);
      }
    }
    
    fetchEmployeeAvailability();
    
    // Refresh availability every minute
    const interval = setInterval(fetchEmployeeAvailability, 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Fetch voice calls from Vapi API
  useEffect(() => {
    async function fetchVoiceCalls() {
      try {
        const data = await cachedFetch(
          CACHE_KEYS.VOICE_CALLS,
          async () => {
            const response = await fetch('/api/voice-calls');
            if (!response.ok) {
              throw new Error('Failed to fetch voice calls');
            }
            return response.json();
          },
          3 * 60 * 1000 // 3 minutes cache
        );
        console.log('[DEBUG] Fetched voice calls:', data);
        setVoiceCalls(data);
      } catch (error) {
        console.error('Error fetching voice calls:', error);
        // Use mock data as fallback
        setVoiceCalls([
          {
            id: '1',
            client: "Anna Wilson",
            duration: "3:45",
            time: "1 hour ago",
            summary: "Booking inquiry for wedding package. Interested in full bridal party services.",
            sentiment: "positive",
            highlights: [
              "Wedding package interest",
              "Booking made for March 15",
              "Bridal party of 6",
            ],
          },
          {
            id: '2',
            client: "Robert Kim",
            duration: "2:12",
            time: "3 hours ago",
            summary: "Complaint about service quality during last visit. Requesting refund.",
            sentiment: "negative",
            highlights: [
              "Service complaint",
              "Refund requested",
              "Follow-up scheduled",
            ],
          },
        ]);
      }
    }
    
    fetchVoiceCalls();
    // Refresh voice calls every 60 seconds
    const interval = setInterval(fetchVoiceCalls, 60000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Fetch client insights from Airtable
  useEffect(() => {
    async function fetchClientInsights() {
      try {
        const data = await cachedFetch(
          CACHE_KEYS.CLIENTS,
          async () => {
            const response = await fetch('/api/client-insights');
            if (!response.ok) {
              throw new Error('Failed to fetch client insights');
            }
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        );
        console.log('[DEBUG] Fetched client insights:', data);
        setClientInsights(data);
      } catch (error) {
        console.error('Error fetching client insights:', error);
        // Use mock data as fallback
        setClientInsights([
          {
            name: "Sarah Johnson",
            lastVisit: "2024-01-15",
            daysSinceVisit: "2 weeks ago",
            totalSpent: 1250,
            contact: "+1 (555) 123-4567",
            tags: ["VIP", "Regular"],
            preferredStylist: "Emma Wilson"
          },
          {
            name: "Mike Chen",
            lastVisit: "2024-01-10",
            daysSinceVisit: "3 weeks ago",
            totalSpent: 850,
            contact: "+1 (555) 987-6543",
            tags: ["Regular"],
            preferredStylist: null
          },
          {
            name: "Emma Davis",
            lastVisit: "2024-01-08",
            daysSinceVisit: "3 weeks ago",
            totalSpent: 450,
            contact: "+1 (555) 456-7890",
            tags: ["New Client"],
            preferredStylist: null
          }
        ]);
      }
    }
    
    fetchClientInsights();
    // Refresh client insights every 5 minutes (cache TTL)
    const interval = setInterval(fetchClientInsights, 300000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Helper function to format timestamp to relative time
  function formatTimeAgo(date: Date): string {
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return `${seconds} sec ago`;
    
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    
    const days = Math.floor(hours / 24);
    return `${days} day${days !== 1 ? 's' : ''} ago`;
  }
  
  // Helper function to determine client tag based on business logic
  function determineClientTag(chat: WassengerChat): string | undefined {
    // This is placeholder logic - in a real app, you would determine 
    // tags based on client data from your database
    if (chat.contact.name?.includes('VIP')) return 'VIP';
    if (chat.unreadCount > 5) return 'Priority';
    if (chat.contact.name?.includes('New')) return 'New Client';
    return undefined;
  }

  const kpis = [
    {
      title: "This Week",
      value: dashboardStats.appointments_this_week,
      icon: Calendar,
      color: "text-purple-400",
      onClick: () => router.push("/booking-admin"),
    },
    {
      title: "This Month",
      value: dashboardStats.appointments_this_month,
      icon: TrendingUp,
      color: "text-green-400",
      onClick: () => router.push("/analytics"),
    },
    {
      title: "Revenue",
      value: `د.إ ${dashboardStats.revenue_this_month?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}`,
      icon: DollarSign,
      color: "text-green-400",
      onClick: () => router.push("/revenue"),
    },
    {
      title: "No-show Rate",
      value: `${dashboardStats.no_show_rate.toFixed(1)}%`,
      icon: AlertTriangle,
      color: "text-orange-400",
      onClick: () => router.push("/analytics"),
    },
    // Removed Rebooking % KPI card as requested
    // {
    //   title: "Rebooking %",
    //   value: "73%",
    //   icon: UserCheck,
    //   color: "text-blue-400",
    //   onClick: () => router.push("/clients"),
    // },
    {
      title: "Top Promo",
      value: "SPRING20",
      icon: Star,
      color: "text-yellow-400",
      onClick: () => router.push("/promotions"),
    },
  ];

  // Generate availability slots based on employee data
  const generateAvailabilitySlots = () => {
    const slots = [];
    
    // If we have employee data, show their current status
    if (employeeAvailability.employees && employeeAvailability.employees.length > 0) {
      employeeAvailability.employees.forEach((employee) => {
        if (employee.is_busy) {
          // Employee is currently busy
          slots.push({
            time: `Free at ${employee.free_at}`,
            staff: employee.name,
            type: "booked" as const
          });
        } else if (employee.next_appointment) {
          // Employee is free but has upcoming appointment
          slots.push({
            time: `Next: ${employee.next_appointment}`,
            staff: employee.name,
            type: "open" as const
          });
        } else {
          // Employee is free until closing
          slots.push({
            time: `Free until ${employeeAvailability.business_hours.end}`,
            staff: employee.name,
            type: "open" as const
          });
        }
      });
    } else {
      // No employees scheduled today - show default message
      slots.push({
        time: "No appointments today",
        staff: "All staff available",
        type: "open" as const
      });
    }
    
    return slots;
  };

  const availableSlots = generateAvailabilitySlots();

  const filteredConversations = conversations.filter((conv) => {
    const matchesFilter =
      activeFilter === "all" || conv.status === activeFilter;
    const matchesSearch =
      conv.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleConversationClick = (conversationId: string | number) => {
    // Find the conversation to get its actual ID
    const conversation = conversations.find(c => c.id === conversationId);
    const actualId = (conversation as any)?.actualId || conversationId;
    router.push(`/conversations?id=${actualId}`);
  };

  const handleVoiceCallClick = (callId: string | number) => {
    router.push(`/voice-calls?id=${callId}`);
  };

  const handleAvailabilitySlotClick = (time: string) => {
    router.push(`/booking-admin?time=${encodeURIComponent(time)}`);
  };

  const handleClientRebookingClick = (clientName: string) => {
    router.push(`/clients?client=${encodeURIComponent(clientName)}`);
  };

  return (
    <div
      className={`min-h-screen transition-all duration-300 ${
        isDarkMode
          ? "bg-gradient-serena-dark"
          : "bg-gradient-to-br from-purple-50 via-white to-pink-50"
      }`}
      data-oid="ib0unw7"
    >
      {/* Sidebar */}
      <Sidebar
        darkMode={isDarkMode}
        isCollapsed={sidebarCollapsed}
        setIsCollapsed={setSidebarCollapsed}
        data-oid="zs9u3uk"
      />

      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`} data-oid="v.qdjgn">
        {/* Header */}
        <header
          className={`border-b transition-all duration-300 backdrop-blur-sm ${
            isDarkMode
              ? "bg-gray-800/90 border-gray-700"
              : "bg-white/80 border-purple-100"
          }`}
          data-oid="sem2d03"
        >
          <div
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
            data-oid="as4jxwu"
          >
            <div
              className="flex justify-between items-center h-16"
              data-oid="fkfyxaz"
            >
              <div
                className="flex items-center space-x-4 lg:ml-0 ml-12"
                data-oid="3u2zb0w"
              >
                <div className="flex items-center space-x-3" data-oid="5k8e3h5">
                  <div data-oid="petsixp">
                    <h1
                      className={`text-xl font-bold gradient-text`}
                      data-oid="9lhbbg."
                    >
                      Dashboard Overview
                    </h1>
                    <p
                      className={`text-xs hidden sm:block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}
                      data-oid="jfw9awy"
                    >
                      Welcome back! Here's what's happening today.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-4" data-oid="-swg_u9">
                <div className="flex items-center space-x-2" data-oid="44vxe-_">
                  <div
                    className="w-2 h-2 bg-green-400 rounded-full animate-pulse status-online"
                    data-oid="qelw1so"
                  ></div>
                  <span
                    className={`text-sm font-medium ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}
                    data-oid="h6u.v_i"
                  >
                    Online
                  </span>
                </div>

                <button
                  onClick={() => router.push('/settings')}
                  className={`p-2 rounded-lg transition-all duration-200 hover:scale-105 focus-ring ${
                    isDarkMode
                      ? "bg-gray-700 text-yellow-400 hover:bg-gray-600"
                      : "bg-purple-100 text-purple-600 hover:bg-purple-200"
                  }`}
                  data-oid="s641g.0"
                  title="Go to Settings to change theme"
                >
                  {isDarkMode ? (
                    <Sun className="w-5 h-5" data-oid="nmwzy4t" />
                  ) : (
                    <Moon className="w-5 h-5" data-oid="80j8bu4" />
                  )}
                </button>

                <div
                  className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-400 to-pink-400 shadow-lg cursor-pointer hover:scale-105 transition-transform"
                  data-oid="1slila0"
                ></div>
              </div>
            </div>
          </div>
        </header>

        <div
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
          data-oid="fx8a.l-"
        >
          {/* KPI Cards */}
          <div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4 md:gap-6 mb-8"
            data-oid="0qwv1v1"
          >
            {kpis.map((kpi, index) => (
              <div
                key={index}
                onClick={kpi.onClick}
                className="cursor-pointer"
                data-oid="qa46.g6"
              >
                <KPICard
                  title={kpi.title}
                  value={kpi.value}
                  icon={kpi.icon}
                  iconColor={kpi.color}
                  darkMode={isDarkMode}
                  data-oid="gt8e6ug"
                />
              </div>
            ))}
          </div>

          {/* Main Content Grid */}
          <div
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            data-oid="565c_:9"
          >
            {/* Live WhatsApp Conversations */}
            <div className="lg:col-span-2 flex flex-col" data-oid="w5juq:o">
              <div
                className={`rounded-xl shadow-sm border transition-all duration-300 flex-1 flex flex-col ${
                  isDarkMode
                    ? "bg-gray-800 border-gray-700"
                    : "bg-white border-purple-100"
                }`}
                data-oid="z08oxq1"
              >
                <div
                  className="p-6 border-b border-gray-200 dark:border-gray-700"
                  data-oid="qml:axp"
                >
                  <div
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 space-y-2 sm:space-y-0"
                    data-oid="5jqqiks"
                  >
                    <div
                      className="flex items-center space-x-3"
                      data-oid="mw67c6."
                    >
                      <h2
                        className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="8_squsd"
                      >
                        Live WhatsApp Conversations
                      </h2>
                      <button
                        onClick={() => router.push("/conversations")}
                        className={`p-1 rounded-lg transition-colors hover:scale-105 ${
                          isDarkMode
                            ? "text-gray-400 hover:text-gray-300"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        title="View all conversations"
                        data-oid="-p3h9_1"
                      >
                        <ExternalLink className="w-4 h-4" data-oid="chy.aww" />
                      </button>
                    </div>
                    <div
                      className="flex items-center space-x-2"
                      data-oid="ksxxh2p"
                    >
                      <div
                        className="w-2 h-2 bg-green-400 rounded-full animate-pulse status-online"
                        data-oid="-tz_xyc"
                      ></div>
                      <span
                        className={`text-sm font-medium ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}
                        data-oid="kasji8h"
                      >
                        {filteredConversations.length} active
                      </span>
                    </div>
                  </div>

                  {/* Search and Filter */}
                  <div
                    className="flex flex-col sm:flex-row gap-4"
                    data-oid=":mtywad"
                  >
                    <div className="relative flex-1" data-oid="519htd7">
                      <Search
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                        data-oid=":h8vof_"
                      />
                      <input
                        type="text"
                        placeholder="Search conversations..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`w-full pl-10 pr-4 py-2 rounded-lg border transition-all duration-200 focus-ring ${
                          isDarkMode
                            ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                            : "bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500"
                        }`}
                        data-oid="gxak6um"
                      />
                    </div>

                    <div className="flex space-x-2" data-oid="wog:a5c">
                      {["all", "new", "pending", "replied"].map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setActiveFilter(filter)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105 ${
                            activeFilter === filter
                              ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300 shadow-sm"
                              : isDarkMode
                                ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                          data-oid="_u.lcy6"
                        >
                          {filter.charAt(0).toUpperCase() + filter.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className="divide-y divide-gray-200 dark:divide-gray-700 flex-1 overflow-y-auto max-h-[480px] sm:max-h-[520px] md:max-h-[600px]"
                  data-oid="v6wdh8c"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center p-8">
                      <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                      <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                        Loading conversations...
                      </span>
                    </div>
                  ) : error ? (
                    <div className="flex items-center justify-center p-8 text-red-500">
                      <AlertCircle className="w-6 h-6" />
                      <span className="ml-2 text-sm">{error}</span>
                    </div>
                  ) : filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-8 text-gray-500 dark:text-gray-400">
                      <MessageCircle className="w-8 h-8 mb-2" />
                      <span className="text-sm">No conversations found</span>
                    </div>
                  ) : (
                    filteredConversations.map((conversation) => (
                      <ConversationCard
                        key={conversation.id}
                        conversation={conversation}
                        darkMode={isDarkMode}
                        onClick={() => handleConversationClick(conversation.id)}
                        data-oid=":j.m8my"
                      />
                    ))
                  )}
                </div>

                {!isLoading && !error && (
                  <div
                    className="p-4 border-t border-gray-200 dark:border-gray-700 sticky bottom-0 bg-white dark:bg-gray-800"
                    data-oid="4gp3ost"
                  >
                    <button
                      onClick={() => router.push("/conversations")}
                      className={`w-full flex items-center justify-center space-x-2 py-2 rounded-lg transition-colors ${
                        isDarkMode
                          ? "text-purple-400 hover:bg-gray-700"
                          : "text-purple-600 hover:bg-purple-50"
                      }`}
                      data-oid="7pfnn8r"
                    >
                      <span data-oid="392ig:z">View All Conversations</span>
                      <ArrowRight className="w-4 h-4" data-oid="8ngqd1g" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="flex flex-col space-y-6 h-full" data-oid="z.ol9v7">
              {/* Availability Management */}
              <div
                className={`rounded-xl shadow-sm border transition-all duration-300 flex flex-col ${
                  isDarkMode
                    ? "bg-gray-800 border-gray-700"
                    : "bg-white border-purple-100"
                }`}
                data-oid="qeownkq"
              >
                <div
                  className="p-6 border-b border-gray-200 dark:border-gray-700"
                  data-oid="xhtnvub"
                >
                  <div
                    className="flex items-center justify-between"
                    data-oid="pjoh8cx"
                  >
                    <div
                      className="flex items-center space-x-3"
                      data-oid="u-gn7h_"
                    >
                      <h2
                        className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="-jilfpk"
                      >
                        Today's Availability
                      </h2>
                      <button
                        onClick={() => router.push("/booking-admin")}
                        className={`p-1 rounded-lg transition-colors hover:scale-105 ${
                          isDarkMode
                            ? "text-gray-400 hover:text-gray-300"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        title="View availability settings"
                        data-oid="6:rl1ma"
                      >
                        <ExternalLink className="w-4 h-4" data-oid="k_d71wt" />
                      </button>
                    </div>
                    <button
                      onClick={() => router.push("/booking-admin")}
                      className="p-2 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900 rounded-lg transition-all duration-200 hover:scale-105 focus-ring"
                      title="Add new availability slot"
                      data-oid="nzxd9l4"
                    >
                      <Plus className="w-4 h-4" data-oid="cf82j8g" />
                    </button>
                  </div>
                </div>

                <div
                  className="p-4 space-y-3 flex-1 overflow-y-auto"
                  data-oid="5cy4nty"
                >
                  {availableSlots.slice(0, 5).map((slot, index) => (
                    <AvailabilitySlot
                      key={index}
                      time={slot.time}
                      staff={slot.staff}
                      type={slot.type}
                      darkMode={isDarkMode}
                      onEdit={() => handleAvailabilitySlotClick(slot.time)}
                      data-oid="fnxugz:"
                    />
                  ))}
                </div>

                <div
                  className="p-4 border-t border-gray-200 dark:border-gray-700"
                  data-oid="ukazzyy"
                >
                  <button
                    onClick={() => router.push("/booking-admin")}
                    className={`w-full flex items-center justify-center space-x-2 py-2 rounded-lg transition-colors ${
                      isDarkMode
                        ? "text-purple-400 hover:bg-gray-700"
                        : "text-purple-600 hover:bg-purple-50"
                    }`}
                    data-oid="kd9v569"
                  >
                    <span data-oid="iwfb-9-">Manage All Slots</span>
                    <ArrowRight className="w-4 h-4" data-oid="vm9i4js" />
                  </button>
                </div>
              </div>

              {/* Voice Call Summaries */}
              <div
                className={`rounded-xl shadow-sm border transition-all duration-300 flex flex-col ${
                  isDarkMode
                    ? "bg-gray-800 border-gray-700"
                    : "bg-white border-purple-100"
                }`}
                data-oid="gxl.z_3"
              >
                <div
                  className="p-6 border-b border-gray-200 dark:border-gray-700"
                  data-oid="hpq5jql"
                >
                  <div
                    className="flex items-center space-x-3"
                    data-oid="r4nqiqn"
                  >
                    <h2
                      className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}
                      data-oid="-t4wge0"
                    >
                      Recent Voice Calls
                    </h2>
                    <button
                      onClick={() => router.push("/voice-calls")}
                      className={`p-1 rounded-lg transition-colors hover:scale-105 ${
                        isDarkMode
                          ? "text-gray-400 hover:text-gray-300"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                      title="View all voice calls"
                      data-oid=".c-zrbf"
                    >
                      <ExternalLink className="w-4 h-4" data-oid="u3r-che" />
                    </button>
                  </div>
                </div>

                <div
                  className="divide-y divide-gray-200 dark:divide-gray-700 flex-1 overflow-y-auto"
                  data-oid="9n-28l-"
                >
                  {voiceCalls.slice(0, 3).map((call) => (
                    <VoiceCallCard
                      key={call.id}
                      call={call}
                      darkMode={isDarkMode}
                      onClick={() => handleVoiceCallClick(call.id)}
                      data-oid="-g6irw9"
                    />
                  ))}
                </div>

                <div
                  className="p-4 border-t border-gray-200 dark:border-gray-700"
                  data-oid="pac_gv9"
                >
                  <button
                    onClick={() => router.push("/voice-calls")}
                    className={`w-full flex items-center justify-center space-x-2 py-2 rounded-lg transition-colors ${
                      isDarkMode
                        ? "text-purple-400 hover:bg-gray-700"
                        : "text-purple-600 hover:bg-purple-50"
                    }`}
                    data-oid="fqe52tx"
                  >
                    <span data-oid="j326dbi">View All Calls</span>
                    <ArrowRight className="w-4 h-4" data-oid="96tavm8" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Client Insights Table */}
          <div
            className={`mt-8 rounded-xl shadow-sm border transition-all duration-300 ${
              isDarkMode
                ? "bg-gray-800 border-gray-700"
                : "bg-white border-purple-100"
            }`}
            data-oid="yl.tz87"
          >
            <div
              className="p-6 border-b border-gray-200 dark:border-gray-700"
              data-oid="upbzj1s"
            >
              <div
                className="flex items-center justify-between"
                data-oid="tckzehd"
              >
                <div className="flex items-center space-x-3" data-oid="7w4t0i2">
                  <h2
                    className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}
                    data-oid="dj2p5qx"
                  >
                    Client Insights
                  </h2>
                  <button
                    onClick={() => router.push("/clients")}
                    className={`p-1 rounded-lg transition-colors hover:scale-105 ${
                      isDarkMode
                        ? "text-gray-400 hover:text-gray-300"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                    title="View all clients"
                    data-oid="259-f62"
                  >
                    <ExternalLink className="w-4 h-4" data-oid="16zngs-" />
                  </button>
                </div>
                <button
                  onClick={() => router.push("/clients")}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 hover:scale-105 focus-ring ${
                    isDarkMode
                      ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                  data-oid="ahtfug1"
                >
                  View All Clients
                </button>
              </div>
            </div>

            <div className="overflow-x-auto" data-oid="qrn1bxt">
              <table className="w-full" data-oid="on.nxf1">
                <thead
                  className={`${isDarkMode ? "bg-gray-700" : "bg-gray-50"}`}
                  data-oid="evaanln"
                >
                  <tr data-oid="gnxxl4f">
                    <th
                      className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}
                      data-oid="kckfwsw"
                    >
                      Client
                    </th>
                    <th
                      className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}
                      data-oid=":3f8v-e"
                    >
                      Last Visit
                    </th>
                    <th
                      className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}
                      data-oid="szv1b3h"
                    >
                      Preferred Stylist
                    </th>
                    <th
                      className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}
                      data-oid="e71cge7"
                    >
                      Tags
                    </th>
                    <th
                      className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}
                      data-oid="q5hly3x"
                    >
                      Total Spent
                    </th>
                  </tr>
                </thead>
                <tbody
                  className="divide-y divide-gray-200 dark:divide-gray-700"
                  data-oid=":p2q6.o"
                >
                  {clientInsights.map((client, index) => (
                    <tr
                      key={index}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                      onClick={() =>
                        router.push(
                          `/clients?client=${encodeURIComponent(client.name)}`,
                        )
                      }
                      data-oid="n2mhdus"
                    >
                      <td
                        className="px-6 py-4 whitespace-nowrap"
                        data-oid="flxi8bo"
                      >
                        <div className="flex items-center" data-oid="t8mr9_y">
                          <div
                            className="w-8 h-8 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white text-sm font-medium shadow-sm"
                            data-oid="viken00"
                          >
                            {client.name.charAt(0)}
                          </div>
                          <div className="ml-3" data-oid="50ql6ju">
                            <div
                              className={`text-sm font-medium ${isDarkMode ? "text-white" : "text-gray-900"}`}
                              data-oid="3t9z_x."
                            >
                              {client.name}
                            </div>
                            <div
                              className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}
                              data-oid="i6kjcf:"
                            >
                              {client.contact}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td
                        className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? "text-gray-300" : "text-gray-900"}`}
                        data-oid="1-le8q6"
                      >
                        {client.lastVisit}
                      </td>
                      <td
                        className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? "text-gray-300" : "text-gray-900"}`}
                        data-oid="o_k-w-0"
                      >
                        {client.preferredStylist || 'None'}
                      </td>
                      <td
                        className="px-6 py-4 whitespace-nowrap"
                        data-oid="f1t6j1b"
                      >
                        <div className="flex space-x-1" data-oid="0-sdpyi">
                          {(client.tags || []).map((tag: string, tagIndex: number) => (
                            <span
                              key={tagIndex}
                              className={`px-2 py-1 text-xs rounded-full transition-all duration-200 hover:scale-105 ${
                                tag === "VIP"
                                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                                  : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                              }`}
                              data-oid="d24hqnt"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td
                        className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? "text-gray-300" : "text-gray-900"}`}
                        data-oid=":jun4n6"
                      >
                        <span data-oid="hwzng5p">
                          د.إ {client.totalSpent?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
