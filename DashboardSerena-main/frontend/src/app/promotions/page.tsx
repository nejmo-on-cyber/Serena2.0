"use client";

import { useState, useEffect } from "react";
import { Star, Tag, Percent, Gift } from "lucide-react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { useTheme } from "@/contexts/ThemeContext";

export default function PromotionsPage() {
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);


  const promotions = [
    {
      code: "SPRING20",
      discount: "20%",
      description: "Spring Special - 20% off all services",
      uses: 45,
      status: "active",
    },
    {
      code: "NEWCLIENT",
      discount: "15%",
      description: "First-time client discount",
      uses: 23,
      status: "active",
    },
    {
      code: "WEDDING50",
      discount: "$50",
      description: "Wedding package discount",
      uses: 8,
      status: "active",
    },
  ];

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDarkMode
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' 
        : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'
    }`}>
      <Sidebar
        darkMode={isDarkMode}
        isCollapsed={sidebarCollapsed}
        setIsCollapsed={setSidebarCollapsed}
      />
      
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Header */}
        <header className={`h-16 border-b backdrop-blur-sm transition-all duration-300 ${
          isDarkMode
            ? 'bg-gray-800/90 border-gray-700'
            : 'bg-white/80 border-gray-200/50'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
            <div className="flex justify-between items-center h-full">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <div className="flex items-center space-x-3">
                  <div>
                    <h1 className={`text-xl font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      Promotions & Discounts
                    </h1>
                    <p className={`text-xs hidden sm:block ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      Manage promotional codes, discounts, and special offers for your services
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {promotions.map((promo, index) => (
              <div
                key={index}
                className={`rounded-2xl shadow-sm border p-6 transition-all duration-300 hover:shadow-lg ${
                  isDarkMode
                    ? 'bg-gray-700/50 border-gray-600 hover:bg-gray-700/70'
                    : 'bg-white border-gray-200/50 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <Tag className="w-5 h-5 text-purple-600" />
                    <span className="font-bold text-lg text-purple-600">
                      {promo.code}
                    </span>
                  </div>
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                    promo.status === 'active'
                      ? isDarkMode
                        ? 'bg-green-900/30 text-green-400'
                        : 'bg-green-100 text-green-800'
                      : isDarkMode
                        ? 'bg-gray-600/30 text-gray-400'
                        : 'bg-gray-100 text-gray-600'
                  }`}>
                    {promo.status}
                  </span>
                </div>

                <div className="mb-4">
                  <div className={`text-2xl font-bold mb-1 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {promo.discount}
                  </div>
                  <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {promo.description}
                  </p>
                </div>

                <div className={`flex items-center justify-between text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  <span>Used {promo.uses} times</span>
                  <Star className="w-4 h-4 text-yellow-500" />
                </div>
              </div>
            ))}
          </div>

          <div className={`mt-12 text-center p-8 rounded-2xl backdrop-blur-sm ${
            isDarkMode
              ? 'bg-gray-700/30 border border-gray-600'
              : 'bg-white/50 border border-gray-200/50'
          }`}>
            <Gift className="w-16 h-16 mx-auto mb-4 text-purple-600" />
            <h2 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Promotion Management
            </h2>
            <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Create and manage discount codes and special offers for your business.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
