"use client";

import { useState, useEffect } from "react";
import { cachedFetch } from "../../lib/cache";
import Sidebar from "@/components/Sidebar";
import { useTheme } from "@/contexts/ThemeContext";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Calendar,
  Users,
  DollarSign,
  Clock,
  Star,
  Target,
  Activity,
  Zap,
  RefreshCw,
  X,
} from "lucide-react";


interface AnalyticsData {
  revenue: {
    total: number;
    growth: number;
    avg_appointment_value: number;
  };
  appointments: {
    total: number;
    completed: number;
    cancelled: number;
    scheduled: number;
    completion_rate: number;
    cancellation_rate: number;
  };
  clients: {
    total: number;
    new_in_period: number;
    returning: number;
    retention_rate: number;
  };
  services: {
    name: string;
    bookings: number;
    revenue: number;
    growth: number;
  }[];
  employees: {
    name: string;
    appointments: number;
    revenue: number;
    utilization: number;
  }[];
  trends: {
    date: string;
    revenue: number;
    appointments: number;
  }[];
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'this_month' | 'last_month' | 'quarter' | 'half_year' | 'year'>('this_month');
  const { isDarkMode } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await cachedFetch(
        `analytics_${timeRange}`,
        async () => {
          const response = await fetch(`/api/analytics?range=${timeRange}`);
          if (!response.ok) throw new Error('Failed to fetch analytics');
          return response.json();
        },
        3 * 60 * 1000 // 3 minutes cache
      );
      setAnalytics(data);
    } catch (err) {
      setError('Failed to load analytics data');
      console.error('Analytics error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
        <Sidebar
          darkMode={isDarkMode}
          isCollapsed={sidebarCollapsed}
          setIsCollapsed={setSidebarCollapsed}
        />
        <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'} flex items-center justify-center min-h-screen`}>
          <div className="text-center">
            <RefreshCw className={`w-8 h-8 animate-spin mx-auto mb-4 ${isDarkMode ? 'accent-text-400' : 'text-blue-500'}`} />
            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Loading analytics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
        <Sidebar
          darkMode={isDarkMode}
          isCollapsed={sidebarCollapsed}
          setIsCollapsed={setSidebarCollapsed}
        />
        <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'} flex items-center justify-center min-h-screen`}>
          <div className="text-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-red-900' : 'bg-red-100'}`}>
              <Activity className="w-8 h-8 text-red-500" />
            </div>
            <h2 className={`text-xl font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Failed to Load Analytics</h2>
            <p className={`mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{error}</p>
            <button
              onClick={fetchAnalytics}
              className="px-4 py-2 rounded-lg transition-colors accent-bg-600 text-white hover:accent-bg-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
        <Sidebar
          darkMode={isDarkMode}
          isCollapsed={sidebarCollapsed}
          setIsCollapsed={setSidebarCollapsed}
        />
        <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'} flex items-center justify-center min-h-screen`}>
          <div className="text-center">
            <BarChart3 className={`w-16 h-16 mx-auto mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
            <h2 className={`text-xl font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>No Analytics Data</h2>
            <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>No data available for the selected time range.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
      <Sidebar
        darkMode={isDarkMode}
        isCollapsed={sidebarCollapsed}
        setIsCollapsed={setSidebarCollapsed}
      />
      
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Header */}
        <header className={`border-b transition-all duration-300 backdrop-blur-sm ${
          isDarkMode
            ? 'bg-gray-800/80 border-gray-700'
            : 'bg-white/80 border-gray-200'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <div className="flex items-center space-x-3">
                  <div>
                    <h1 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      Analytics Dashboard
                    </h1>
                    <p className={`text-xs hidden sm:block ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      Track your business performance and insights
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Time Range Selector */}
              <div className="flex items-center space-x-2">
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value as 'today' | 'week' | 'this_month' | 'last_month' | 'quarter' | 'half_year' | 'year')}
                  className={`px-3 py-2 text-sm border rounded-lg focus:ring-2 accent-ring-500 transition-colors ${
                    isDarkMode
                      ? 'bg-gray-700 border-gray-600 text-white focus:border-gray-500'
                      : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
                  }`}
                  aria-label="Select Time Range"
                >
                  <option value="today">Today</option>
                  <option value="week">Last 7 Days</option>
                  <option value="this_month">This Month</option>
                  <option value="last_month">Last Month</option>
                  <option value="quarter">Last 3 Months</option>
                  <option value="half_year">Last 6 Months</option>
                  <option value="year">Yearly</option>
                </select>
                <button
                  onClick={fetchAnalytics}
                  className={`p-2 rounded-lg transition-colors ${
                    isDarkMode
                      ? 'text-gray-400 hover:text-white hover:accent-bg-700'
                      : 'text-gray-500 hover:text-white hover:accent-bg-600'
                  }`}
                  title="Refresh Analytics"
                  aria-label="Refresh Analytics"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* Key Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-6">
            {/* Total Revenue Card */}
            <div className={`rounded-lg shadow-sm border p-3 sm:p-4 lg:p-5 ${
              isDarkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Revenue</p>
                  <p className={`text-sm sm:text-lg lg:text-xl font-bold mb-1 truncate ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{formatCurrency(analytics.revenue.total)}</p>
                  <div className="flex items-center">
                    {analytics.revenue.growth >= 0 ? (
                      <TrendingUp className="w-3 h-3 text-green-500 mr-1 flex-shrink-0" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-red-500 mr-1 flex-shrink-0" />
                    )}
                    <span className={`text-xs font-medium ${analytics.revenue.growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatPercentage(analytics.revenue.growth)}
                    </span>
                  </div>
                </div>
                <div className={`w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center flex-shrink-0 ml-2 ${
                  isDarkMode ? 'bg-green-900' : 'bg-green-100'
                }`}>
                  <DollarSign className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-green-600" />
                </div>
              </div>
            </div>

            {/* Appointments Card */}
            <div className={`rounded-lg shadow-sm border p-3 sm:p-4 lg:p-5 ${
              isDarkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Appointments</p>
                  <p className={`text-sm sm:text-lg lg:text-xl font-bold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{analytics.appointments.total}</p>
                  <div className="flex items-center">
                    <Calendar className="w-3 h-3 text-blue-500 mr-1 flex-shrink-0" />
                    <span className={`text-xs font-medium truncate ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {analytics.appointments.completion_rate.toFixed(1)}% completion rate
                    </span>
                  </div>
                </div>
                <div className={`w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center flex-shrink-0 ml-2 ${
                  isDarkMode ? 'bg-blue-900' : 'bg-blue-100'
                }`}>
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Clients Card */}
            <div className={`rounded-lg shadow-sm border p-3 sm:p-4 lg:p-5 ${
              isDarkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Clients</p>
                  <p className={`text-sm sm:text-lg lg:text-xl font-bold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{analytics.clients.total}</p>
                  <div className="flex items-center">
                    <Users className={`w-3 h-3 mr-1 flex-shrink-0 ${isDarkMode ? 'accent-text-400' : 'accent-text-500'}`} />
                    <span className={`text-xs font-medium truncate ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {analytics.clients.new_in_period} new in period
                    </span>
                  </div>
                </div>
                <div className={`w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center flex-shrink-0 ml-2 ${
                  isDarkMode ? 'accent-bg-900' : 'accent-bg-100'
                }`}>
                  <Users className={`w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 ${isDarkMode ? 'accent-text-400' : 'accent-text-600'}`} />
                </div>
              </div>
            </div>

            {/* Average Value Card */}
            <div className={`rounded-lg shadow-sm border p-3 sm:p-4 lg:p-5 ${
              isDarkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Avg per Appointment</p>
                  <p className={`text-sm sm:text-lg lg:text-xl font-bold mb-1 truncate ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{formatCurrency(analytics.revenue.avg_appointment_value)}</p>
                  <div className="flex items-center">
                    <Target className="w-3 h-3 text-orange-500 mr-1 flex-shrink-0" />
                    <span className={`text-xs font-medium truncate ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {analytics.clients.retention_rate.toFixed(1)}% retention
                    </span>
                  </div>
                </div>
                <div className={`w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center flex-shrink-0 ml-2 ${
                  isDarkMode ? 'bg-orange-900' : 'bg-orange-100'
                }`}>
                  <Target className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-orange-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Top Services */}
            <div className={`rounded-lg shadow-sm border p-6 ${
              isDarkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}>
              <h2 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Top Services</h2>
              <div className="space-y-4">
                {analytics.services.slice(0, 5).map((service, index) => (
                  <div key={service.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isDarkMode ? 'bg-blue-900' : 'bg-blue-100'
                      }`}>
                        <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                      </div>
                      <div>
                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{service.name}</p>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{service.bookings} bookings</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{formatCurrency(service.revenue)}</p>
                      <div className="flex items-center">
                        {service.growth >= 0 ? (
                          <TrendingUp className="w-3 h-3 text-green-500 mr-1" />
                        ) : (
                          <TrendingDown className="w-3 h-3 text-red-500 mr-1" />
                        )}
                        <span className={`text-xs ${service.growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatPercentage(service.growth)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Employees */}
            <div className={`rounded-lg shadow-sm border p-6 ${
              isDarkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}>
              <h2 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Top Performers</h2>
              <div className="space-y-4">
                {analytics.employees.slice(0, 5).map((employee, index) => (
                  <div key={employee.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isDarkMode ? 'accent-bg-900' : 'accent-bg-100'
                      }`}>
                        <span className={`text-sm font-medium ${isDarkMode ? 'accent-text-400' : 'accent-text-600'}`}>{index + 1}</span>
                      </div>
                      <div>
                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{employee.name}</p>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{employee.appointments} appointments</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{formatCurrency(employee.revenue)}</p>
                      <div className="flex items-center">
                        <Star className="w-3 h-3 text-yellow-500 mr-1" />
                        <span className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{employee.utilization.toFixed(1)}% utilization</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Appointment Status Distribution */}
          <div className={`rounded-lg shadow-sm border p-6 ${
            isDarkMode
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}>
            <h2 className={`text-xl font-semibold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Appointment Status Distribution</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${
                  isDarkMode ? 'bg-green-900' : 'bg-green-100'
                }`}>
                  <Clock className="w-8 h-8 text-green-600" />
                </div>
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{analytics.appointments.completed}</p>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Completed</p>
                <p className="text-xs text-green-600 mt-1">
                  {analytics.appointments.completion_rate.toFixed(1)}%
                </p>
              </div>
              
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${
                  isDarkMode ? 'bg-blue-900' : 'bg-blue-100'
                }`}>
                  <Calendar className="w-8 h-8 text-blue-600" />
                </div>
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{analytics.appointments.scheduled}</p>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Scheduled</p>
                <p className="text-xs text-blue-600 mt-1">
                  {((analytics.appointments.scheduled / analytics.appointments.total) * 100).toFixed(1)}%
                </p>
              </div>
              
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${
                  isDarkMode ? 'bg-red-900' : 'bg-red-100'
                }`}>
                  <X className="w-8 h-8 text-red-600" />
                </div>
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{analytics.appointments.cancelled}</p>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Cancelled</p>
                <p className="text-xs text-red-600 mt-1">
                  {analytics.appointments.cancellation_rate.toFixed(1)}%
                </p>
              </div>
              
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${
                  isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
                }`}>
                  <BarChart3 className={`w-8 h-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                </div>
                <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{analytics.appointments.total}</p>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total</p>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-600'}`}>
                  All appointments
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}