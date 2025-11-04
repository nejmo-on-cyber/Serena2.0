"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Edit, Trash2, Users, Grid3X3, List } from "lucide-react";
import { useRouter } from "next/navigation";
import { cachedFetch, CACHE_KEYS, dataCache } from "../../lib/cache";
import { useTheme } from "@/contexts/ThemeContext";
import Sidebar from "../../components/Sidebar";

interface Record {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  lastVisit?: string;
  nextAppointment?: string;
  preferredService?: string;
  preferredStylist?: string;
  totalVisits?: number;
  totalSpent?: number;
  tags?: string[];
  notes?: string;
  createdAt?: string;
}

export default function ClientsPage() {
  const router = useRouter();
  const [records, setRecords] = useState<Record[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Record | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isDarkMode } = useTheme();
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [formData, setFormData] = useState<Record>({
    name: "",
    email: "",
    phone: "",
    lastVisit: "",
    nextAppointment: "",
    preferredService: "",
    preferredStylist: "",
    totalVisits: 0,
    totalSpent: 0,
    tags: [],
    notes: "",
  });

  // Helper function to get tag colors
  const getTagColor = (tag: string) => {
    const tagLower = tag.toLowerCase();
    switch (tagLower) {
      case 'no show':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'vip':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'new client':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return isDarkMode
          ? 'bg-gray-700 text-gray-300 border-gray-600'
          : 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const API_BASE_URL = ""; // Use Next.js proxy

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      
      // Use cached fetch with 5 minute TTL
      const data = await cachedFetch(
        CACHE_KEYS.RECORDS,
        async () => {
          const response = await fetch(`${API_BASE_URL}/api/records`);
          if (!response.ok) throw new Error("Failed to fetch records");
          return response.json();
        },
        5 * 60 * 1000 // 5 minutes
      );
      
      setRecords(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingRecord 
        ? `${API_BASE_URL}/api/records/${editingRecord.id}`
        : `${API_BASE_URL}/api/records`;
      
      const method = editingRecord ? "PUT" : "POST";
      
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error("Failed to save record");
      
      // Invalidate cache and refetch after creating/updating
      dataCache.invalidate(CACHE_KEYS.RECORDS);
      await fetchRecords();
      setIsModalOpen(false);
      setEditingRecord(null);
      setFormData({
        name: "",
        email: "",
        phone: "",
        lastVisit: "",
        nextAppointment: "",
        preferredService: "",
        preferredStylist: "",
        totalVisits: 0,
        totalSpent: 0,
        tags: [],
        notes: "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleEdit = (record: Record) => {
    setEditingRecord(record);
    setFormData(record);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this record?")) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/records/${id}`, {
        method: "DELETE",
      });
      
      if (!response.ok) throw new Error("Failed to delete record");
      
      // Invalidate cache and refetch after deleting
      dataCache.invalidate(CACHE_KEYS.RECORDS);
      await fetchRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const filteredRecords = records.filter((record) =>
    record.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    record.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    record.phone?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === "totalVisits" || name === "totalSpent" ? Number(value) : value
    }));
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const tags = e.target.value.split(",").map(tag => tag.trim()).filter(tag => tag);
    setFormData(prev => ({ ...prev, tags }));
  };

  return (
    <div className={`min-h-screen transition-all duration-300 ${
      isDarkMode
        ? "bg-gradient-serena-dark"
        : "bg-gradient-to-br from-purple-50 via-white to-pink-50"
    }`}>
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
                    <h1 className={`text-xl font-bold ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                      Client Management
                    </h1>
                    <p className={`text-xs hidden sm:block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                      Manage your client records with Airtable integration
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                {/* View Toggle */}
                <div className={`flex items-center rounded-lg border ${
                  isDarkMode ? "border-gray-600 bg-gray-800" : "border-gray-300 bg-white"
                }`}>
                  <button
                    onClick={() => setViewMode('table')}
                    className={`p-2 rounded-l-lg transition-colors ${
                      viewMode === 'table'
                        ? isDarkMode
                          ? "bg-purple-600 text-white"
                          : "bg-purple-600 text-white"
                        : isDarkMode
                        ? "text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                        : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                    }`}
                    title="Table View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('cards')}
                    className={`p-2 rounded-r-lg transition-colors ${
                      viewMode === 'cards'
                        ? isDarkMode
                          ? "bg-purple-600 text-white"
                          : "bg-purple-600 text-white"
                        : isDarkMode
                        ? "text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                        : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                    }`}
                    title="Card View"
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Add Client Button */}
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center space-x-2 bg-purple-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Add Client</span>
                  <span className="sm:hidden">Add</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-all duration-300 ${
          isDarkMode ? "bg-gray-900/50" : ""
        }`}>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 ${
                isDarkMode
                  ? "bg-gray-800 border-gray-600 text-gray-100 placeholder-gray-400"
                  : "bg-white border-gray-300 text-gray-900"
              }`}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className={`rounded-xl shadow-sm p-6 border transition-all duration-300 ${
            isDarkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-purple-100"
          }`}>
            <div className="flex items-center">
              <Users className="w-8 h-8 text-purple-600" />
              <div className="ml-4">
                <h3 className={`text-lg font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Total Clients</h3>
                <p className="text-2xl font-bold text-purple-600">{records.length}</p>
              </div>
            </div>
          </div>
          <div className={`rounded-xl shadow-sm p-6 border transition-all duration-300 ${
            isDarkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-purple-100"
          }`}>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-green-600 font-semibold">$</span>
              </div>
              <div className="ml-4">
                <h3 className={`text-lg font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Total Revenue</h3>
                <p className="text-2xl font-bold text-green-600">
                  ${records.reduce((sum, r) => sum + (r.totalSpent || 0), 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
          <div className={`rounded-xl shadow-sm p-6 border transition-all duration-300 ${
            isDarkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-purple-100"
          }`}>
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-semibold">#</span>
              </div>
              <div className="ml-4">
                <h3 className={`text-lg font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Total Visits</h3>
                <p className="text-2xl font-bold text-blue-600">
                  {records.reduce((sum, r) => sum + (r.totalVisits || 0), 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Records Table */}
        <div className={`rounded-xl shadow-sm border transition-all duration-300 ${
          isDarkMode
            ? "bg-gray-800 border-gray-700"
            : "bg-white border-purple-100"
        }`}>
          <div className="p-6">
            <h2 className={`text-lg font-semibold mb-4 ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>Client Records</h2>
            
            {loading ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                <p className={`mt-2 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Loading...</p>
              </div>
            ) : viewMode === 'table' ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={isDarkMode ? "bg-gray-700" : "bg-gray-50"}>
                    <tr>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Client
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Contact
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Last Visit
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Preferred Service
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Preferred Stylist
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Stats
                      </th>
                      <th className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                        isDarkMode ? "text-gray-300" : "text-gray-500"
                      }`}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y transition-all duration-300 ${
                    isDarkMode
                      ? "bg-gray-800 divide-gray-700"
                      : "bg-white divide-gray-200"
                  }`}>
                    {filteredRecords.map((record) => (
                      <tr key={record.id} className={`transition-colors duration-200 ${
                        isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-50"
                      }`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-semibold">
                              {record.name.charAt(0)}
                            </div>
                            <div className="ml-4">
                              <div className={`text-sm font-medium ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>{record.name}</div>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {record.tags?.map((tag, index) => (
                                  <span
                                    key={index}
                                    className={`px-2 py-1 text-xs rounded-full border ${getTagColor(tag)}`}
                                  >
                                    {tag}
                                  </span>
                                )) || (
                                  <span className={`text-xs ${isDarkMode ? "text-gray-500" : "text-gray-400"}`}>
                                    No status
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {record.email ? (
                            <div className={`text-sm ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>{record.email}</div>
                          ) : record.phone ? (
                            <div className={`text-sm ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>{record.phone}</div>
                          ) : (
                            <div className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>No contact info</div>
                          )}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                          {record.lastVisit || "Never"}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                          {record.preferredService || "None"}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                          {record.preferredStylist || "None"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`text-sm ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                            {record.totalVisits || 0} visits
                          </div>
                          <div className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                            ${record.totalSpent || 0} spent
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEdit(record)}
                              className={`text-indigo-600 hover:text-indigo-900 p-1 rounded transition-colors ${
                                isDarkMode ? "hover:bg-indigo-900/20" : "hover:bg-indigo-50"
                              }`}
                              title={`Edit ${record.name}`}
                              aria-label={`Edit ${record.name}`}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => record.id && handleDelete(record.id)}
                              className={`text-red-600 hover:text-red-900 p-1 rounded transition-colors ${
                                isDarkMode ? "hover:bg-red-900/20" : "hover:bg-red-50"
                              }`}
                              title={`Delete ${record.name}`}
                              aria-label={`Delete ${record.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {filteredRecords.length === 0 && (
                  <div className="text-center py-8">
                    <p className={isDarkMode ? "text-gray-400" : "text-gray-500"}>No records found</p>
                  </div>
                )}
              </div>
            ) : (
              /* Card View */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredRecords.map((record) => (
                  <div
                    key={record.id}
                    onClick={() => handleEdit(record)}
                    className={`p-6 rounded-xl border cursor-pointer transition-all duration-200 hover:shadow-lg transform hover:-translate-y-1 ${
                      isDarkMode
                        ? "bg-gray-800 border-gray-700 hover:border-purple-500"
                        : "bg-white border-gray-200 hover:border-purple-300 hover:shadow-purple-100"
                    }`}
                  >
                    {/* Client Avatar and Name */}
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                        {record.name.charAt(0)}
                      </div>
                      <div className="ml-3">
                        <h3 className={`font-semibold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                          {record.name}
                        </h3>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {record.tags?.map((tag, index) => (
                            <span
                              key={index}
                              className={`px-2 py-1 text-xs rounded-full border ${getTagColor(tag)}`}
                            >
                              {tag}
                            </span>
                          )) || (
                            <span className={`text-xs ${isDarkMode ? "text-gray-500" : "text-gray-400"}`}>
                              No status
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Contact Info */}
                    <div className="mb-3">
                      <div className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>
                        {record.email ? (
                          <div className="flex items-center">
                            <span className="font-medium">Email:</span>
                            <span className="ml-2">{record.email}</span>
                          </div>
                        ) : record.phone ? (
                          <div className="flex items-center">
                            <span className="font-medium">Phone:</span>
                            <span className="ml-2">{record.phone}</span>
                          </div>
                        ) : (
                          <span className={isDarkMode ? "text-gray-500" : "text-gray-400"}>No contact info</span>
                        )}
                      </div>
                    </div>

                    {/* Service & Stylist Info */}
                    <div className="space-y-2 mb-4">
                      <div className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>
                        <span className="font-medium">Service:</span>
                        <span className="ml-2">{record.preferredService || "None"}</span>
                      </div>
                      <div className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>
                        <span className="font-medium">Stylist:</span>
                        <span className="ml-2">{record.preferredStylist || "None"}</span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
                      <div className="text-center">
                        <div className={`text-lg font-bold ${isDarkMode ? "text-gray-100" : "text-gray-900"}`}>
                          {record.totalVisits || 0}
                        </div>
                        <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                          Visits
                        </div>
                      </div>
                      <div className="text-center">
                        <div className={`text-lg font-bold text-green-600`}>
                          ${record.totalSpent || 0}
                        </div>
                        <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                          Spent
                        </div>
                      </div>
                      <div className="text-center">
                        <div className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>
                          {record.lastVisit ? new Date(record.lastVisit).toLocaleDateString() : "Never"}
                        </div>
                        <div className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                          Last Visit
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {filteredRecords.length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <div className={`text-6xl mb-4 ${isDarkMode ? "text-gray-600" : "text-gray-300"}`}>
                      👥
                    </div>
                    <p className={`text-lg ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>No clients found</p>
                    <p className={`text-sm ${isDarkMode ? "text-gray-500" : "text-gray-400"}`}>
                      Try adjusting your search or add a new client
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-lg max-w-md w-full mx-4 ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}>
            <div className="p-6">
              <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                {editingRecord ? "Edit Client" : "Add New Client"}
              </h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter client name"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter email address"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Phone
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Enter phone number"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Preferred Service
                  </label>
                  <input
                    type="text"
                    name="preferredService"
                    value={formData.preferredService}
                    onChange={handleInputChange}
                    placeholder="Enter preferred service"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Preferred Stylist
                  </label>
                  <input
                    type="text"
                    name="preferredStylist"
                    value={formData.preferredStylist}
                    onChange={handleInputChange}
                    placeholder="Enter preferred stylist"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                      Total Visits
                    </label>
                    <input
                      type="number"
                      name="totalVisits"
                      value={formData.totalVisits}
                      onChange={handleInputChange}
                      placeholder="0"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                        isDarkMode
                          ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                          : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                      Total Spent
                    </label>
                    <input
                      type="number"
                      name="totalSpent"
                      value={formData.totalSpent}
                      onChange={handleInputChange}
                      step="0.01"
                      placeholder="0.00"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                        isDarkMode
                          ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                          : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                      }`}
                    />
                  </div>
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.tags?.join(", ")}
                    onChange={handleTagsChange}
                    placeholder="VIP, Regular, New Client"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Enter any additional notes about the client"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors ${
                      isDarkMode
                        ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                        : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
                    }`}
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingRecord(null);
                      setFormData({
                        name: "",
                        email: "",
                        phone: "",
                        lastVisit: "",
                        nextAppointment: "",
                        preferredService: "",
                        preferredStylist: "",
                        totalVisits: 0,
                        totalSpent: 0,
                        tags: [],
                        notes: "",
                      });
                    }}
                    className={`px-4 py-2 text-sm font-medium border rounded-lg transition-colors ${
                      isDarkMode
                        ? "text-gray-300 bg-gray-700 border-gray-600 hover:bg-gray-600"
                        : "text-gray-700 bg-gray-100 border-gray-300 hover:bg-gray-200"
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-purple-600 border border-transparent rounded-lg hover:bg-purple-700 focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors"
                  >
                    {editingRecord ? "Update" : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}