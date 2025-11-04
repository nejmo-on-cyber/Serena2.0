"use client";

import { useState, useEffect } from "react";
import { Calendar as CalendarIcon, Plus } from "lucide-react";
import { cachedFetch, CACHE_KEYS, dataCache } from "../../lib/cache";
import Sidebar from "@/components/Sidebar";
import { useTheme } from "@/contexts/ThemeContext";


interface AirtableRecord {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  lastVisit?: string;
  nextAppointment?: string;
  preferredService?: string;
  totalVisits?: number;
  totalSpent?: number;
  tags?: string[];
  notes?: string;
  createdAt?: string;
}

interface Appointment {
  id: string;
  title: string;
  client: string;
  service: string;
  date: string;
  status: string;
  color: string;
  therapist?: string;
  time?: string;
  price?: number;
  notes?: string;
}

export default function CalendarPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const { isDarkMode } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    client_id: '',
    service_id: '',
    employee_id: '',
    date: '',
    time: '10:00 AM',
    status: 'Scheduled',
    notes: ''
  });
  
  // Form data and options
  const [clients, setClients] = useState<{id: string, name: string}[]>([]);
  const [services, setServices] = useState<{id: string, name: string}[]>([]);
  const [employees, setEmployees] = useState<{id: string, name: string}[]>([]);
  const [formData, setFormData] = useState({
    client_id: '',
    service_id: '',
    employee_id: '',
    date: '',
    time: '10:00 AM',
    notes: ''
  });

  const API_BASE_URL = ""; // Use Next.js proxy



  useEffect(() => {
    console.log('🔍 Component mounted, using Next.js proxy for API calls');
    fetchAppointments();
    fetchFormOptions();
  }, []);

  const fetchFormOptions = async () => {
    try {
      // Fetch clients, services, and employees for dropdowns
      const [clients, services, employees] = await Promise.all([
        cachedFetch(
          CACHE_KEYS.CLIENTS,
          async () => {
            const response = await fetch('/api/clients');
            if (!response.ok) throw new Error('Failed to fetch clients');
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        ),
        cachedFetch(
          CACHE_KEYS.SERVICES,
          async () => {
            const response = await fetch('/api/services');
            if (!response.ok) throw new Error('Failed to fetch services');
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        ),
        cachedFetch(
          CACHE_KEYS.EMPLOYEES,
          async () => {
            const response = await fetch('/api/employees');
            if (!response.ok) throw new Error('Failed to fetch employees');
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        )
      ]);

      setClients(clients);
      setServices(services);
      setEmployees(employees);
    } catch (err) {
      console.error('Error fetching form options:', err);
    }
  };

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to create appointment');
      }

      const result = await response.json();
      console.log('✅ Appointment created:', result);
      
      // Reset form and close modal
      setFormData({
        client_id: '',
        service_id: '',
        employee_id: '',
        date: '',
        time: '10:00 AM',
        notes: ''
      });
      setShowAddForm(false);
      
      // Refresh appointments to show new one
      await fetchAppointments();
      
    } catch (err) {
      console.error('❌ Error creating appointment:', err);
      setError(err instanceof Error ? err.message : 'Failed to create appointment');
    }
  };

  const handleEditAppointment = async (action: 'update' | 'cancel') => {
    if (!selectedAppointment) return;
    
    // Show confirmation for cancellation since it will delete the appointment
    if (action === 'cancel') {
      const confirmed = window.confirm(
        `Are you sure you want to cancel this appointment?\n\n` +
        `Client: ${selectedAppointment.client}\n` +
        `Service: ${selectedAppointment.service}\n` +
        `Date: ${new Date(selectedAppointment.date).toLocaleDateString()}\n\n` +
        `This will permanently remove the appointment from your calendar and Airtable.`
      );
      
      if (!confirmed) {
        return; // User cancelled the cancellation
      }
    }
    
    try {
      const updateData = {
        ...editFormData,
        appointment_id: selectedAppointment.id,
        action: action
      };
      
      const response = await fetch(`/api/appointments/${selectedAppointment.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${action} appointment`);
      }

      const result = await response.json();
      console.log(`✅ Appointment ${action}ed:`, result);
      
      if (action === 'cancel') {
        // Show success message for cancellation
        alert(`Appointment cancelled successfully!\n\nThe appointment for ${selectedAppointment.client} has been removed from your calendar and Airtable.`);
      }
      
      // Close modals and refresh
      setShowEditModal(false);
      setShowDetailModal(false);
      setSelectedAppointment(null);
      
      // Refresh appointments to show changes (removed appointment will disappear)
      await fetchAppointments();
      
    } catch (err) {
      console.error(`❌ Error ${action}ing appointment:`, err);
      setError(err instanceof Error ? err.message : `Failed to ${action} appointment`);
    }
  };

  const openEditModal = () => {
    if (selectedAppointment) {
      // Pre-fill form with current appointment data
      setEditFormData({
        client_id: '', // We'll need to map this from the name
        service_id: '',
        employee_id: '',
        date: selectedAppointment.date,
        time: selectedAppointment.time || '10:00 AM',
        status: selectedAppointment.status,
        notes: selectedAppointment.notes || ''
      });
      setShowDetailModal(false);
      setShowEditModal(true);
    }
  };

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      
      console.log('🔍 Fetching appointments with caching');
      
      // Fetch appointments, employees, clients, and services data
      const [appointmentsData, employeesData, clientsData, servicesData] = await Promise.all([
        cachedFetch(
          'raw_appointments',
          async () => {
            console.log('🔍 Fetching appointments from /api/appointments');
            const response = await fetch('/api/appointments');
            if (!response.ok) {
              const errorText = await response.text();
              console.error('❌ Response error:', errorText);
              throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
          },
          2 * 60 * 1000 // 2 minutes cache
        ),
        cachedFetch(
          CACHE_KEYS.EMPLOYEES,
          async () => {
            console.log('🔍 Fetching employees from /api/employees');
            const response = await fetch('/api/employees');
            if (!response.ok) throw new Error('Failed to fetch employees');
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        ),
        cachedFetch(
          CACHE_KEYS.CLIENTS,
          async () => {
            console.log('🔍 Fetching clients from /api/clients');
            const response = await fetch('/api/clients');
            if (!response.ok) throw new Error('Failed to fetch clients');
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        ),
        cachedFetch(
          CACHE_KEYS.SERVICES,
          async () => {
            console.log('🔍 Fetching services from /api/services');
            const response = await fetch('/api/services');
            if (!response.ok) throw new Error('Failed to fetch services');
            return response.json();
          },
          5 * 60 * 1000 // 5 minutes cache
        )
      ]);
      
      console.log('🔍 Raw appointments data:', appointmentsData.length);
      console.log('🔍 Employees data:', employeesData.length);
      console.log('🔍 Clients data:', clientsData.length);
      console.log('🔍 Services data:', servicesData.length);
      
      // Create lookup maps
      const employeeMap = new Map();
      employeesData.forEach((employee: any) => {
        employeeMap.set(employee.id, employee.name);
      });
      
      const clientMap = new Map();
      clientsData.forEach((client: any) => {
        clientMap.set(client.id, client.name);
      });
      
      const serviceMap = new Map();
      servicesData.forEach((service: any) => {
        serviceMap.set(service.id, service.name);
      });
      
      const transformedAppointments: Appointment[] = appointmentsData.map((appointment: any) => {
        // Get stylist ID from appointment
        const stylistId = appointment.fields?.Stylist?.[0] ||
                         appointment.Stylist?.[0] ||
                         appointment.stylist_id;
        
        // Get client ID and resolve to name
        const clientId = appointment.fields?.['Client Name']?.[0] ||
                        appointment['Client Name']?.[0] ||
                        appointment.client_id;
        const clientName = clientMap.get(clientId) || 'Unknown Client';
        
        // Get service ID and resolve to name
        const serviceId = appointment.fields?.Services?.[0] ||
                         appointment.Services?.[0] ||
                         appointment.service_id;
        const serviceName = serviceMap.get(serviceId) || 'Unknown Service';
        
        // Get appointment date and time
        const appointmentDate = appointment.fields?.['Appointment Date'] ||
                               appointment['Appointment Date'] ||
                               appointment.appointment_date;
        
        const appointmentTime = appointment.fields?.['Appointment Time'] ||
                               appointment['Appointment Time'] ||
                               appointment.appointment_time ||
                               '10:00 AM';
        
        // Get appointment status
        const appointmentStatus = appointment.fields?.['Appointment Status'] ||
                                 appointment['Appointment Status'] ||
                                 appointment.status ||
                                 'Scheduled';
        
        // Get total price
        const totalPrice = appointment.fields?.['Total Price'] ||
                          appointment['Total Price'] ||
                          appointment.total_price ||
                          0;
        
        // Get notes (specific to this appointment only)
        const appointmentNotes = appointment.fields?.Notes ||
                                appointment.Notes ||
                                appointment.notes ||
                                '';
        
        // Get therapist name from employee map
        const therapistName = employeeMap.get(stylistId) || 'Unknown Therapist';
        
        return {
          id: appointment.id,
          title: `${clientName} - ${serviceName}`,
          client: clientName,
          service: serviceName,
          date: appointmentDate || '',
          status: appointmentStatus,
          color: getColorForStatus(appointmentStatus),
          therapist: therapistName,
          time: appointmentTime,
          price: totalPrice,
          notes: appointmentNotes
        };
      });
      
      console.log('🔍 Transformed appointments:', transformedAppointments.length);
      console.log('🔍 Sample transformed appointment:', transformedAppointments[0]);
      
      setAppointments(transformedAppointments);
      setError(null);
      console.log('✅ Successfully loaded appointments!');
      
    } catch (err) {
      console.error('❌ Failed to fetch appointments:', err);
      setError(`Failed to fetch appointments: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  const getColorForStatus = (status: string): string => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-green-500';
      case 'scheduled':
        return 'bg-blue-500';
      case 'cancelled':
        return 'bg-red-500';
      default:
        return 'bg-purple-500';
    }
  };

  const getAppointmentsForDate = (date: Date) => {
    // Use local date string to avoid timezone conversion issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;
    
    const dayAppointments = appointments.filter(apt => {
      // Ensure we're comparing just the date part, not time/timezone
      const aptDateOnly = apt.date.split('T')[0]; // Remove time if present
      return aptDateOnly === dateString;
    });
    
    if (dateString.includes("2025-07")) {
      console.log(`📅 ${dateString}: ${dayAppointments.length} appointments`);
      if (dayAppointments.length > 0) {
        console.log(`   - Appointments: ${dayAppointments.map(apt => apt.client).join(', ')}`);
      }
    }
    
    return dayAppointments;
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    return days;
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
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
              : 'bg-white/80 border-purple-100'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <div className="flex items-center space-x-3">
                  <div>
                    <h1 className={`text-xl font-bold ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                      Calendar
                    </h1>
                    <p className={`text-xs hidden sm:block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                      Manage your appointments from Airtable
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowAddForm(true)}
                className={`flex items-center space-x-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition-colors ${
                  isDarkMode
                    ? 'accent-bg-600 text-white hover:accent-bg-700'
                    : 'accent-bg-600 text-white hover:accent-bg-700'
                }`}
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Add Appointment</span>
              </button>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* Calendar Navigation */}
          <div className={`rounded-xl shadow-sm border p-6 mb-6 ${
            isDarkMode
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-purple-100'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode
                    ? 'hover:bg-gray-700 text-gray-300'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                ←
              </button>
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
              <button
                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode
                    ? 'hover:bg-gray-700 text-gray-300'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                →
              </button>
            </div>

            {/* Calendar Grid */}
            {loading ? (
              <div className="text-center py-8">
                <div className={`inline-block animate-spin rounded-full h-8 w-8 border-b-2 mb-4 ${
                  isDarkMode ? 'accent-border-400' : 'accent-border-600'
                }`}></div>
                <p className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>Loading appointments from Airtable...</p>
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-red-600 mb-2">Error: {error}</p>
                <button
                  onClick={fetchAppointments}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    isDarkMode
                      ? 'accent-bg-600 text-white hover:accent-bg-700'
                      : 'accent-bg-600 text-white hover:accent-bg-700'
                  }`}
                >
                  Retry
                </button>
              </div>
            ) : (
              <div>
                {/* Day Headers */}
                <div className="grid grid-cols-7 mb-2">
                  {dayNames.map((day) => (
                    <div key={day} className={`p-2 text-center text-sm font-medium ${
                      isDarkMode ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className={`grid grid-cols-7 gap-0 border rounded-lg overflow-hidden ${
                  isDarkMode ? 'border-gray-600' : 'border-gray-200'
                }`}>
                  {getDaysInMonth(currentDate).map((day, index) => {
                    const dayAppointments = day ? getAppointmentsForDate(day) : [];
                    const isToday = day && day.toDateString() === new Date().toDateString();

                    return (
                      <div
                        key={index}
                        className={`min-h-32 p-2 border-r border-b transition-colors ${
                          isDarkMode ? 'border-gray-600' : 'border-gray-200'
                        } ${
                          day
                            ? isDarkMode
                              ? "hover:bg-gray-700 cursor-pointer"
                              : "hover:bg-gray-50 cursor-pointer"
                            : isDarkMode
                              ? "bg-gray-700"
                              : "bg-gray-50"
                        } ${
                          isToday
                            ? isDarkMode
                              ? 'bg-purple-900/20'
                              : 'bg-purple-50'
                            : ""
                        }`}
                      >
                        {day && (
                          <>
                            <div className={`text-sm font-medium mb-1 ${
                              isToday
                                ? isDarkMode
                                  ? 'text-purple-300 font-bold'
                                  : 'text-purple-600 font-bold'
                                : isDarkMode
                                  ? "text-white"
                                  : "text-gray-900"
                            }`}>
                              {day.getDate()}
                            </div>
                            
                            {/* Appointments */}
                            <div className="space-y-1">
                              {dayAppointments.slice(0, 3).map((apt) => (
                                <div
                                  key={apt.id}
                                  className={`text-white text-xs p-1 rounded font-bold cursor-pointer hover:opacity-80 transition-opacity ${apt.color}`}
                                  title={`${apt.client} - ${apt.service}`}
                                  onClick={() => {
                                    setSelectedAppointment(apt);
                                    setShowDetailModal(true);
                                  }}
                                >
                                  {apt.client}
                                </div>
                              ))}
                              {dayAppointments.length > 3 && (
                                <div className={`text-xs font-bold ${
                                  isDarkMode ? 'text-purple-300' : 'text-purple-600'
                                }`}>
                                  +{dayAppointments.length - 3} more
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className={`rounded-xl shadow-sm border p-6 ${
            isDarkMode
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-purple-100'
          }`}>
            <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Appointment Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className={`text-2xl font-bold ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>{appointments.length}</div>
                <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Appointments</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {appointments.filter(apt => apt.date.includes('2025-07')).length}
                </div>
                <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>July Appointments</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {appointments.filter(apt => apt.status.toLowerCase() === 'completed').length}
                </div>
                <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Completed</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Appointment Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-lg max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto ${
            isDarkMode ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="p-6">
              <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                Add New Appointment
              </h3>
              
              <form onSubmit={handleAddAppointment} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Client *
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData(prev => ({...prev, client_id: e.target.value}))}
                    required
                    aria-label="Select Client"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                      isDarkMode
                        ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                        : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                    }`}
                  >
                    <option value="">Select Client</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Service *
                  </label>
                  <select
                    value={formData.service_id}
                    onChange={(e) => setFormData(prev => ({...prev, service_id: e.target.value}))}
                    required
                    aria-label="Select Service"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                      isDarkMode
                        ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                        : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                    }`}
                  >
                    <option value="">Select Service</option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Therapist *
                  </label>
                  <select
                    value={formData.employee_id}
                    onChange={(e) => setFormData(prev => ({...prev, employee_id: e.target.value}))}
                    required
                    aria-label="Select Therapist"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                      isDarkMode
                        ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                        : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                    }`}
                  >
                    <option value="">Select Therapist</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Appointment Date *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({...prev, date: e.target.value}))}
                    required
                    aria-label="Appointment Date"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                      isDarkMode
                        ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                        : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Time
                  </label>
                  <select
                    value={formData.time}
                    onChange={(e) => setFormData(prev => ({...prev, time: e.target.value}))}
                    aria-label="Select Time"
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                      isDarkMode
                        ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                        : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                    }`}
                  >
                    <option value="9:00 AM">9:00 AM</option>
                    <option value="9:30 AM">9:30 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="12:30 PM">12:30 PM</option>
                    <option value="1:00 PM">1:00 PM</option>
                    <option value="1:30 PM">1:30 PM</option>
                    <option value="2:00 PM">2:00 PM</option>
                    <option value="2:30 PM">2:30 PM</option>
                    <option value="3:00 PM">3:00 PM</option>
                    <option value="3:30 PM">3:30 PM</option>
                    <option value="4:00 PM">4:00 PM</option>
                    <option value="4:30 PM">4:30 PM</option>
                    <option value="5:00 PM">5:00 PM</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({...prev, notes: e.target.value}))}
                    rows={3}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                      isDarkMode
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 accent-ring-500'
                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 accent-ring-500'
                    }`}
                    placeholder="Additional notes for the appointment..."
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setFormData({
                        client_id: '',
                        service_id: '',
                        employee_id: '',
                        date: '',
                        time: '10:00 AM',
                        notes: ''
                      });
                    }}
                    className={`px-4 py-2 text-sm font-medium border rounded-lg ${
                      isDarkMode
                        ? 'text-gray-300 bg-gray-700 border-gray-600 hover:bg-gray-600'
                        : 'text-gray-700 bg-gray-100 border-gray-300 hover:bg-gray-200'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white border border-transparent rounded-lg accent-bg-600 hover:accent-bg-700"
                  >
                    Create Appointment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Appointment Details Modal */}
      {showDetailModal && selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-lg max-w-lg w-full mx-4 ${
            isDarkMode ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Appointment Details
                </h3>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className={`${isDarkMode ? 'text-gray-400 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                {/* Client Information */}
                <div className={`rounded-lg p-4 ${
                  isDarkMode ? 'bg-gray-700' : 'bg-gray-50'
                }`}>
                  <h4 className={`font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Client Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Client Name</p>
                      <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{selectedAppointment.client}</p>
                    </div>
                    <div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Status</p>
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                        selectedAppointment.status.toLowerCase() === 'completed' 
                          ? 'bg-green-100 text-green-800'
                          : selectedAppointment.status.toLowerCase() === 'scheduled'
                          ? 'bg-blue-100 text-blue-800'
                          : selectedAppointment.status.toLowerCase() === 'cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {selectedAppointment.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Appointment Information */}
                <div className={`rounded-lg p-4 ${
                  isDarkMode ? 'bg-purple-900/20' : 'bg-purple-50'
                }`}>
                  <h4 className={`font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Appointment Information</h4>
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Service</p>
                      <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{selectedAppointment.service}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Date</p>
                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                          {new Date(selectedAppointment.date).toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                      <div>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Time</p>
                        <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{selectedAppointment.time}</p>
                      </div>
                    </div>
                    <div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Therapist</p>
                      <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{selectedAppointment.therapist}</p>
                    </div>
                  </div>
                </div>

                {/* Pricing Information */}
                <div className={`rounded-lg p-4 ${
                  isDarkMode ? 'bg-green-900/20' : 'bg-green-50'
                }`}>
                  <h4 className={`font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Pricing</h4>
                  <div>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>Total Price</p>
                    <p className={`text-2xl font-bold ${isDarkMode ? 'text-green-400' : 'text-green-600'}`}>${selectedAppointment.price}</p>
                  </div>
                </div>

                {/* Notes */}
                {selectedAppointment.notes && (
                  <div className={`rounded-lg p-4 ${
                    isDarkMode ? 'bg-yellow-900/20' : 'bg-yellow-50'
                  }`}>
                    <h4 className={`font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Notes</h4>
                    <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{selectedAppointment.notes}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className={`flex-1 px-4 py-2 text-sm font-medium border rounded-lg ${
                      isDarkMode
                        ? 'text-gray-300 bg-gray-700 border-gray-600 hover:bg-gray-600'
                        : 'text-gray-700 bg-gray-100 border-gray-300 hover:bg-gray-200'
                    }`}
                  >
                    Close
                  </button>
                  <button
                    onClick={openEditModal}
                    className="flex-1 px-4 py-2 text-sm font-medium text-white border border-transparent rounded-lg accent-bg-600 hover:accent-bg-700"
                  >
                    Edit Appointment
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Appointment Modal */}
      {showEditModal && selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-lg max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto ${
            isDarkMode ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="p-6">
              <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                Edit Appointment
              </h3>
              
              {/* Current Appointment Info */}
              <div className={`rounded-lg p-3 mb-4 ${
                isDarkMode ? 'bg-blue-900/20' : 'bg-blue-50'
              }`}>
                <p className={`text-sm font-medium ${isDarkMode ? 'text-blue-300' : 'text-blue-800'}`}>Current Appointment:</p>
                <p className={`text-sm ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>{selectedAppointment.client} - {selectedAppointment.service}</p>
                <p className={`text-sm ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{new Date(selectedAppointment.date).toLocaleDateString()} at {selectedAppointment.time}</p>
              </div>
              
              <form className="space-y-4">
                <div className={`border-t pt-4 ${isDarkMode ? 'border-gray-600' : 'border-gray-200'}`}>
                  <h4 className={`font-medium mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Update Appointment Details</h4>
                  
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      New Date
                    </label>
                    <input
                      type="date"
                      value={editFormData.date}
                      onChange={(e) => setEditFormData(prev => ({...prev, date: e.target.value}))}
                      aria-label="New Date"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                        isDarkMode
                          ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                          : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      New Time
                    </label>
                    <select
                      value={editFormData.time}
                      onChange={(e) => setEditFormData(prev => ({...prev, time: e.target.value}))}
                      aria-label="New Time"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                        isDarkMode
                          ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                          : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                      }`}
                    >
                      <option value="9:00 AM">9:00 AM</option>
                      <option value="9:30 AM">9:30 AM</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="10:30 AM">10:30 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="11:30 AM">11:30 AM</option>
                      <option value="12:00 PM">12:00 PM</option>
                      <option value="12:30 PM">12:30 PM</option>
                      <option value="1:00 PM">1:00 PM</option>
                      <option value="1:30 PM">1:30 PM</option>
                      <option value="2:00 PM">2:00 PM</option>
                      <option value="2:30 PM">2:30 PM</option>
                      <option value="3:00 PM">3:00 PM</option>
                      <option value="3:30 PM">3:30 PM</option>
                      <option value="4:00 PM">4:00 PM</option>
                      <option value="4:30 PM">4:30 PM</option>
                      <option value="5:00 PM">5:00 PM</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Status
                    </label>
                    <select
                      value={editFormData.status}
                      onChange={(e) => setEditFormData(prev => ({...prev, status: e.target.value}))}
                      aria-label="Status"
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                        isDarkMode
                          ? 'bg-gray-700 border-gray-600 text-white accent-ring-500'
                          : 'bg-white border-gray-300 text-gray-900 accent-ring-500'
                      }`}
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Completed">Completed</option>
                      <option value="No Show">No Show</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Notes
                    </label>
                    <textarea
                      value={editFormData.notes}
                      onChange={(e) => setEditFormData(prev => ({...prev, notes: e.target.value}))}
                      rows={3}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                        isDarkMode
                          ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 accent-ring-500'
                          : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 accent-ring-500'
                      }`}
                      placeholder="Add or update notes..."
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setShowDetailModal(true);
                    }}
                    className={`px-4 py-2 text-sm font-medium border rounded-lg ${
                      isDarkMode
                        ? 'text-gray-300 bg-gray-700 border-gray-600 hover:bg-gray-600'
                        : 'text-gray-700 bg-gray-100 border-gray-300 hover:bg-gray-200'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditAppointment('update')}
                    className="px-4 py-2 text-sm font-medium text-white border border-transparent rounded-lg accent-bg-600 hover:accent-bg-700"
                  >
                    Update Appointment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}