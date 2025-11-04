"use client";

import { useState, useEffect } from "react";
import { Calendar as CalendarIcon, Clock, User, CheckCircle, XCircle, X, Search, Users, AlertCircle } from "lucide-react";
import { cachedFetch, CACHE_KEYS, dataCache } from "../../lib/cache";
import Sidebar from "@/components/Sidebar";
import { useTheme } from "@/contexts/ThemeContext";

interface Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  price: number;
  category: string;
  qualified_employees: Therapist[];  // Include qualified employees directly
}

interface Therapist {
  id: string;
  full_name: string;
  employee_number: string;
  email: string;
  contact_number: string;
  availability_days: string[];
  expertise: string[];
  services: string[];  // Services this therapist can perform
  service_ids: string[];  // Service IDs for precise matching
  profile_picture: string;
  start_date: string;
  status: string;
}

interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  status?: string;
}

interface BookingModalData {
  therapist: Therapist;
  timeSlot: TimeSlot;
  service: Service;
  date: string;
}

interface TimeSlot {
  time: string;
  available: boolean;
  duration: number;
  endTime: string;
}

export default function BookingAdminPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [qualifiedTherapists, setQualifiedTherapists] = useState<Therapist[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isDarkMode } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Booking modal state
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingModalData, setBookingModalData] = useState<BookingModalData | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);

  // Notification state
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
    show: boolean;
  }>({ type: 'success', message: '', show: false });

  // Existing appointments for availability checking
  const [existingAppointments, setExistingAppointments] = useState<any[]>([]);

  // Generate time slots for the day with availability checking
  const generateTimeSlots = (duration: number, therapistId?: string): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const startHour = 9; // 9 AM
    const endHour = 17; // 5 PM
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        const endTime = calculateEndTime(time, duration);
        
        // Check if the slot fits within business hours
        if (timeToMinutes(endTime) <= timeToMinutes('17:00')) {
          const isBooked = therapistId ? isTimeSlotBooked(therapistId, selectedDate, time) : false;
          slots.push({
            time,
            available: !isBooked, // Mark as unavailable if booked
            duration,
            endTime
          });
        }
      }
    }
    return slots;
  };

  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const calculateEndTime = (startTime: string, duration: number): string => {
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = startMinutes + duration;
    const hours = Math.floor(endMinutes / 60);
    const minutes = endMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const getDayName = (date: string): string => {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return dayNames[new Date(date).getDay()];
  };

  const getDateLabel = (date: string): string => {
    const selectedDateObj = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    // Compare dates (ignoring time)
    const isToday = selectedDateObj.toDateString() === today.toDateString();
    const isTomorrow = selectedDateObj.toDateString() === tomorrow.toDateString();
    const isYesterday = selectedDateObj.toDateString() === yesterday.toDateString();

    if (isToday) return 'Today';
    if (isTomorrow) return 'Tomorrow';
    if (isYesterday) return 'Yesterday';
    
    // For other dates, return formatted date like "Friday, 15th August"
    const dayName = getDayName(date);
    const day = selectedDateObj.getDate();
    const month = selectedDateObj.toLocaleDateString('en-US', { month: 'long' });
    
    // Add ordinal suffix (1st, 2nd, 3rd, 4th, etc.)
    const getOrdinalSuffix = (day: number): string => {
      if (day > 3 && day < 21) return 'th';
      switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
      }
    };
    
    return `${dayName}, ${day}${getOrdinalSuffix(day)} ${month}`;
  };

  const getRelativeDateLabel = (targetDate: string, referenceDate: string): string => {
    const target = new Date(targetDate);
    const reference = new Date(referenceDate);
    const today = new Date();
    
    // Calculate difference in days
    const diffTime = target.getTime() - reference.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    const dayName = getDayName(targetDate);
    
    if (diffDays === -1) {
      // Previous day
      const isYesterday = target.toDateString() === new Date(today.getTime() - 24 * 60 * 60 * 1000).toDateString();
      return isYesterday ? `Previous Day (${dayName})` : `Previous Day (${dayName})`;
    } else if (diffDays === 1) {
      // Next day
      const isTomorrow = target.toDateString() === new Date(today.getTime() + 24 * 60 * 60 * 1000).toDateString();
      return isTomorrow ? `Following Day (${dayName})` : `Following Day (${dayName})`;
    }
    
    return `${dayName}`;
  };

  // Convert 24-hour time to 12-hour format
  const convertTo12Hour = (time24: string): string => {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Fetch clients for the dropdown
  const fetchClients = async () => {
    try {
      const data = await cachedFetch(
        CACHE_KEYS.CLIENTS,
        async () => {
          const response = await fetch('/api/clients');
          if (!response.ok) throw new Error('Failed to fetch clients');
          return response.json();
        },
        5 * 60 * 1000 // 5 minutes cache
      );
      setClients(data);
    } catch (err) {
      console.error('Failed to fetch clients:', err);
    }
  };

  // Filter clients based on search term
  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
    (client.email && client.email.toLowerCase().includes(clientSearchTerm.toLowerCase()))
  );

  // Notification helpers
  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message, show: true });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, show: false }));
    }, 5000); // Hide after 5 seconds
  };

  // Fetch existing appointments for availability checking
  const fetchAppointments = async () => {
    try {
      // Use the raw appointments endpoint that we created
      const data = await cachedFetch(
        'raw_appointments',
        async () => {
          const response = await fetch('/api/appointments');
          
          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to fetch appointments: ${response.status} - ${errorText}`);
          }
          
          const jsonData = await response.json();
          return jsonData;
        },
        2 * 60 * 1000 // 2 minutes cache
      );
      
      setExistingAppointments(data || []);
    } catch (err) {
      console.error('Failed to fetch appointments:', err);
      setExistingAppointments([]);
    }
  };

  // Fetch appointments when component mounts and when service changes
  useEffect(() => {
    fetchAppointments();
  }, [selectedService]); // Refetch when service changes

  // Check if a time slot is already booked for a specific therapist
  const isTimeSlotBooked = (therapistId: string, date: string, time: string): boolean => {
    const timeIn12Hour = convertTo12Hour(time);
    
    // Check if this time slot is already booked for this therapist
    const isBooked = existingAppointments.some(appointment => {
      // Handle different possible field names from Airtable raw data
      const appointmentDate = appointment.fields?.['Appointment Date'] ||
                             appointment['Appointment Date'] ||
                             appointment.appointment_date;
      
      const appointmentTime = appointment.fields?.['Appointment Time'] ||
                             appointment['Appointment Time'] ||
                             appointment.appointment_time;
      
      const stylistId = appointment.fields?.Stylist?.[0] ||
                       appointment.Stylist?.[0] ||
                       appointment.stylist_id;
      
      return stylistId === therapistId &&
             appointmentDate === date &&
             appointmentTime === timeIn12Hour;
    });
    
    return isBooked;
  };

  // Fetch services and clients on component mount
  useEffect(() => {
    fetchServices();
    fetchClients();
  }, []);

  // Fetch qualified therapists when service is selected
  useEffect(() => {
    if (selectedService) {
      console.log('[BookingAdmin] Selected service:', selectedService);
      fetchQualifiedTherapists(selectedService);
    }
  }, [selectedService]);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const data = await cachedFetch(
        CACHE_KEYS.SERVICES,
        async () => {
          const response = await fetch('/api/services-with-duration');
          if (!response.ok) throw new Error('Failed to fetch services');
          return response.json();
        },
        5 * 60 * 1000 // 5 minutes cache
      );
      setServices(data);
    } catch (err) {
      setError('Failed to load services');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchQualifiedTherapists = async (service: Service) => {
    console.log('[BookingAdmin] Using qualified employees from service:', service);
    setLoading(true);
    try {
      // Use the qualified_employees directly from the service data
      // This eliminates the need for complex filtering and matching
      const qualifiedEmployees = service.qualified_employees || [];
      
      setQualifiedTherapists(qualifiedEmployees);
    } catch (err) {
      setError('Failed to load therapists');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = (therapist: Therapist, timeSlot: TimeSlot) => {
    if (!selectedService) return;
    
    // Open the booking modal with the selected data
    setBookingModalData({
      therapist,
      timeSlot,
      service: selectedService,
      date: selectedDate
    });
    setShowBookingModal(true);
    setSelectedClient(null);
    setClientSearchTerm('');
    setBookingNotes('');
  };

  const handleBookingSubmit = async () => {
    if (!bookingModalData || !selectedClient) return;
    
    setIsSubmittingBooking(true);
    try {
      const bookingData = {
        client_id: selectedClient.id,
        service_id: bookingModalData.service.id,
        employee_id: bookingModalData.therapist.id,
        date: bookingModalData.date,
        time: convertTo12Hour(bookingModalData.timeSlot.time),
        notes: bookingNotes || `Duration: ${bookingModalData.service.duration} minutes (${convertTo12Hour(bookingModalData.timeSlot.time)} - ${convertTo12Hour(bookingModalData.timeSlot.endTime)})`
      };

      console.log('[BookingAdmin] Sending booking data:', bookingData);

      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[BookingAdmin] Booking failed:', errorText);
        throw new Error(`Failed to create booking: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('[BookingAdmin] Booking created:', result);
      
      // Invalidate relevant caches after creating appointment
      dataCache.invalidate(CACHE_KEYS.RECORDS);
      dataCache.invalidate(CACHE_KEYS.CLIENTS);
      
      setShowBookingModal(false);
      showNotification('success', `Booking created successfully! Appointment ID: ${result.appointment_id}`);
      
      // Refresh appointments to update availability
      fetchAppointments();
    } catch (err) {
      showNotification('error', `Failed to create booking: ${err instanceof Error ? err.message : 'Unknown error'}`);
      console.error('[BookingAdmin] Booking error:', err);
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const closeBookingModal = () => {
    setShowBookingModal(false);
    setBookingModalData(null);
    setSelectedClient(null);
    setClientSearchTerm('');
    setBookingNotes('');
  };

  const isTherapistAvailable = (therapist: Therapist, selectedDate: string): boolean => {
    const dayName = getDayName(selectedDate);
    const isAvailable = therapist.availability_days.includes(dayName);
    console.log(`[BookingAdmin] Therapist ${therapist.full_name} availability check:`, {
      selectedDate,
      dayName,
      availability_days: therapist.availability_days,
      isAvailable
    });
    return isAvailable;
  };

  const getAlternativeAvailability = (selectedDate: string) => {
    const currentDate = new Date(selectedDate);
    const previousDate = new Date(currentDate);
    previousDate.setDate(currentDate.getDate() - 1);
    const nextDate = new Date(currentDate);
    nextDate.setDate(currentDate.getDate() + 1);

    const formatDate = (date: Date) => date.toISOString().split('T')[0];
    
    const previousDateStr = formatDate(previousDate);
    const nextDateStr = formatDate(nextDate);

    const previousDayAvailable = qualifiedTherapists.filter(therapist => 
      isTherapistAvailable(therapist, previousDateStr)
    );
    
    const nextDayAvailable = qualifiedTherapists.filter(therapist => 
      isTherapistAvailable(therapist, nextDateStr)
    );

    return {
      previous: {
        date: previousDateStr,
        dayName: getDayName(previousDateStr),
        therapists: previousDayAvailable
      },
      next: {
        date: nextDateStr,
        dayName: getDayName(nextDateStr),
        therapists: nextDayAvailable
      }
    };
  };

  const hasAvailabilityForSelectedDay = () => {
    const hasAvailability = qualifiedTherapists.some(therapist =>
      isTherapistAvailable(therapist, selectedDate)
    );
    console.log(`[BookingAdmin] hasAvailabilityForSelectedDay:`, {
      selectedDate,
      dayName: getDayName(selectedDate),
      qualifiedTherapistsCount: qualifiedTherapists.length,
      hasAvailability
    });
    return hasAvailability;
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' : 'bg-gradient-to-br from-purple-50 via-white to-pink-50'}`}>
      <Sidebar
        darkMode={isDarkMode}
        isCollapsed={sidebarCollapsed}
        setIsCollapsed={setSidebarCollapsed}
      />
      
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Header */}
        <header className={`border-b sticky top-0 z-10 transition-all duration-300 backdrop-blur-sm ${
          isDarkMode
            ? "bg-gray-900/80 border-gray-700"
            : "bg-white/80 border-purple-100"
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <h1 className={`text-xl font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                  Booking Administration
                </h1>
              </div>
            </div>
            <p className={`text-sm mb-3 hidden sm:block ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>
              Manage appointments by service, therapist availability, and time slots
            </p>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

          {/* Service Selection */}
          <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-sm p-6 mb-6`}>
            <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
              1. Select Service
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map((service) => (
                <div
                  key={service.id}
                  onClick={() => setSelectedService(service)}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedService?.id === service.id
                      ? `border-purple-500 ${isDarkMode ? 'bg-purple-900/30' : 'bg-purple-50'}`
                      : `${isDarkMode ? 'border-gray-600 hover:border-gray-500' : 'border-gray-200 hover:border-gray-300'}`
                  }`}
                >
                  <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{service.name}</h3>
                  <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-2`}>{service.description}</p>
                  <div className={`flex items-center space-x-4 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    <div className="flex items-center space-x-1">
                      <Clock className={`w-4 h-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                      <span>{service.duration} min</span>
                    </div>
                    <div className="text-purple-600 font-medium">
                      ${service.price}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Date Selection */}
          {selectedService && (
            <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-sm p-6 mb-6`}>
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
                2. Select Date
              </h2>
              <div className="flex items-center space-x-4">
                <CalendarIcon className={`w-5 h-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  aria-label="Select Date"
                  className={`px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                    isDarkMode
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
                <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  {getDayName(selectedDate)}
                </span>
              </div>
            </div>
          )}

          {/* Therapist Availability Grid */}
          {selectedService && qualifiedTherapists.length > 0 && (
            <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-sm p-6`}>
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-4`}>
                3. Available Therapists & Time Slots
              </h2>
              <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
                Service: <span className="font-medium">{selectedService.name}</span> 
                ({selectedService.duration} minutes) - {getDayName(selectedDate)}
              </div>
              
              {hasAvailabilityForSelectedDay() ? (
                <div className="space-y-6">
                  {qualifiedTherapists.map((therapist) => {
                    const isAvailable = isTherapistAvailable(therapist, selectedDate);
                    
                    if (!isAvailable) return null;
                    
                    const timeSlots = generateTimeSlots(selectedService.duration, therapist.id);
                    
                    return (
                      <div key={therapist.id} className={`border rounded-lg p-4 ${isDarkMode ? 'border-gray-600 bg-gray-700/50' : 'border-gray-200 bg-white'}`}>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <User className={`w-5 h-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                            <div>
                              <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                {therapist.full_name}
                              </h3>
                              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                Employee #{therapist.employee_number}
                              </p>
                              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                Specialties: {therapist.expertise.join(', ')}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <span className="text-sm font-medium text-green-600">
                              Available
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                          {timeSlots.map((slot, index) => (
                            <button
                              key={index}
                              onClick={() => handleBooking(therapist, slot)}
                              disabled={!slot.available}
                              className={`p-2 text-sm border rounded transition-colors ${
                                slot.available
                                  ? `${isDarkMode ? 'border-green-600 bg-green-900/30 hover:bg-green-900/50 text-green-400' : 'border-green-300 bg-green-50 hover:bg-green-100 text-green-700'}`
                                  : `${isDarkMode ? 'border-gray-600 bg-gray-700 text-gray-500 cursor-not-allowed' : 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'}`
                              }`}
                            >
                              <div className="font-medium">{slot.time}</div>
                              <div className="text-xs">-{slot.endTime}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* No availability message */}
                  <div className={`text-center py-8 border-2 border-dashed rounded-lg ${isDarkMode ? 'border-gray-600 bg-gray-800/50' : 'border-gray-300 bg-white'}`}>
                    <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                    <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                      No Available Bookings for {getDateLabel(selectedDate)}
                    </h3>
                    <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
                      There are no therapists available for "{selectedService.name}" on {getDayName(selectedDate)}, {new Date(selectedDate).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Alternative Availability Section */}
                  {(() => {
                    const alternatives = getAlternativeAvailability(selectedDate);
                    const hasAlternatives = alternatives.previous.therapists.length > 0 || alternatives.next.therapists.length > 0;
                    
                    return hasAlternatives ? (
                      <div className={`${isDarkMode ? 'bg-blue-900/20 border-blue-700' : 'bg-blue-50 border-blue-200'} border rounded-lg p-6`}>
                        <h4 className={`text-lg font-medium ${isDarkMode ? 'text-blue-300' : 'text-blue-900'} mb-4 flex items-center`}>
                          <CalendarIcon className="w-5 h-5 mr-2" />
                          Alternative Availability (24 Hours Before & After)
                        </h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Previous Day */}
                          {alternatives.previous.therapists.length > 0 && (
                            <div className={`${isDarkMode ? 'bg-gray-800 border-blue-700' : 'bg-white border-blue-200'} rounded-lg p-4 border`}>
                              <h5 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2 flex items-center`}>
                                <div className="w-3 h-3 bg-orange-400 rounded-full mr-2"></div>
                                {getRelativeDateLabel(alternatives.previous.date, selectedDate)}
                              </h5>
                              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-3`}>
                                {new Date(alternatives.previous.date).toLocaleDateString()}
                              </p>
                              
                              <div className="space-y-3">
                                {alternatives.previous.therapists.map((therapist) => (
                                  <div key={therapist.id} className={`flex items-center justify-between p-2 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                    <div>
                                      <p className={`font-medium text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{therapist.full_name}</p>
                                      <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>#{therapist.employee_number}</p>
                                    </div>
                                    <button
                                      onClick={() => setSelectedDate(alternatives.previous.date)}
                                      className="px-3 py-1 text-xs bg-orange-600 text-white rounded hover:bg-orange-700"
                                    >
                                      Select
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {/* Next Day */}
                          {alternatives.next.therapists.length > 0 && (
                            <div className={`${isDarkMode ? 'bg-gray-800 border-blue-700' : 'bg-white border-blue-200'} rounded-lg p-4 border`}>
                              <h5 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2 flex items-center`}>
                                <div className="w-3 h-3 bg-green-400 rounded-full mr-2"></div>
                                {getRelativeDateLabel(alternatives.next.date, selectedDate)}
                              </h5>
                              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-3`}>
                                {new Date(alternatives.next.date).toLocaleDateString()}
                              </p>
                              
                              <div className="space-y-3">
                                {alternatives.next.therapists.map((therapist) => (
                                  <div key={therapist.id} className={`flex items-center justify-between p-2 rounded ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
                                    <div>
                                      <p className={`font-medium text-sm ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{therapist.full_name}</p>
                                      <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>#{therapist.employee_number}</p>
                                    </div>
                                    <button
                                      onClick={() => setSelectedDate(alternatives.next.date)}
                                      className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                                    >
                                      Select
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {alternatives.previous.therapists.length === 0 && alternatives.next.therapists.length === 0 && (
                          <div className="text-center py-4">
                            <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                              No availability found for 24 hours before or after the selected date.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={`${isDarkMode ? 'bg-red-900/20 border-red-700' : 'bg-red-50 border-red-200'} border rounded-lg p-4 text-center`}>
                        <p className={`${isDarkMode ? 'text-red-400' : 'text-red-700'}`}>
                          No availability found for 24 hours before or after the selected date.
                        </p>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* No qualified therapists message */}
          {selectedService && qualifiedTherapists.length === 0 && !loading && (
            <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-sm p-6`}>
              <div className="text-center py-8">
                <User className={`w-12 h-12 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'} mx-auto mb-4`} />
                <h3 className={`text-lg font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                  No Qualified Therapists
                </h3>
                <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  No therapists are qualified to perform "{selectedService.name}" service.
                </p>
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-sm p-6`}>
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mt-2`}>Loading...</p>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className={`${isDarkMode ? 'bg-red-900/20 border-red-700' : 'bg-red-50 border-red-200'} border rounded-lg p-4 mb-6`}>
              <p className={`${isDarkMode ? 'text-red-400' : 'text-red-700'}`}>{error}</p>
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && bookingModalData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto`}>
            {/* Modal Header */}
            <div className={`flex items-center justify-between p-6 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                Create Appointment
              </h2>
              <button
                onClick={closeBookingModal}
                aria-label="Close modal"
                className={`p-2 rounded-lg hover:bg-gray-100 ${isDarkMode ? 'hover:bg-gray-700 text-gray-400' : 'text-gray-500'}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Appointment Summary */}
              <div className={`${isDarkMode ? 'bg-gray-700/50' : 'bg-gray-50'} rounded-lg p-4`}>
                <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                  Appointment Details
                </h3>
                <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} space-y-1`}>
                  <p><span className="font-medium">Service:</span> {bookingModalData.service.name} ({bookingModalData.service.duration} minutes)</p>
                  <p><span className="font-medium">Therapist:</span> {bookingModalData.therapist.full_name}</p>
                  <p><span className="font-medium">Date:</span> {getDateLabel(bookingModalData.date)}</p>
                  <p><span className="font-medium">Time:</span> {convertTo12Hour(bookingModalData.timeSlot.time)} - {convertTo12Hour(bookingModalData.timeSlot.endTime)}</p>
                </div>
              </div>

              {/* Client Selection */}
              <div>
                <label className={`block text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                  Select Client *
                </label>
                <div className="relative">
                  <div className={`flex items-center border rounded-lg ${isDarkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white'}`}>
                    <Search className={`w-5 h-5 ml-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    <input
                      type="text"
                      placeholder="Search clients by name or email..."
                      value={clientSearchTerm}
                      onChange={(e) => setClientSearchTerm(e.target.value)}
                      className={`w-full px-3 py-2 bg-transparent focus:outline-none ${isDarkMode ? 'text-white placeholder-gray-400' : 'text-gray-900 placeholder-gray-500'}`}
                    />
                  </div>
                  
                  {/* Client Dropdown */}
                  {clientSearchTerm && !selectedClient && (
                    <div className={`absolute z-10 w-full mt-1 max-h-60 overflow-y-auto border rounded-lg shadow-lg ${isDarkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-300 bg-white'}`}>
                      {filteredClients.length > 0 ? (
                        filteredClients.map((client) => (
                          <button
                            key={client.id}
                            onClick={() => {
                              setSelectedClient(client);
                              setClientSearchTerm(''); // Clear search term to hide dropdown
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-gray-100 ${isDarkMode ? 'hover:bg-gray-600 text-white' : 'text-gray-900'} border-b ${isDarkMode ? 'border-gray-600' : 'border-gray-200'} last:border-b-0`}
                          >
                            <div className="flex items-center space-x-3">
                              <Users className="w-4 h-4 text-blue-500" />
                              <div>
                                <p className="font-medium">{client.name}</p>
                                {client.email && (
                                  <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {client.email}
                                  </p>
                                )}
                              </div>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className={`px-4 py-3 text-center ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          No clients found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Selected Client Display */}
                {selectedClient && (
                  <div className={`mt-2 p-3 rounded-lg border ${isDarkMode ? 'border-green-600 bg-green-900/20' : 'border-green-300 bg-green-50'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className={`font-medium ${isDarkMode ? 'text-green-400' : 'text-green-700'}`}>
                          {selectedClient.name}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedClient(null);
                          setClientSearchTerm('');
                        }}
                        className={`text-sm ${isDarkMode ? 'text-green-400 hover:text-green-300' : 'text-green-700 hover:text-green-600'}`}
                      >
                        Change
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Notes Section */}
              <div>
                <label className={`block text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                  Notes & Stylist Suggestions
                </label>
                <textarea
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Add any special notes, requests, or stylist suggestions for this appointment..."
                  rows={4}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none ${
                    isDarkMode
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className={`flex items-center justify-end space-x-3 p-6 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              <button
                onClick={closeBookingModal}
                className={`px-4 py-2 border rounded-lg font-medium ${
                  isDarkMode
                    ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                    : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Cancel
              </button>
              <button
                onClick={handleBookingSubmit}
                disabled={!selectedClient || isSubmittingBooking}
                className={`px-6 py-2 rounded-lg font-medium ${
                  !selectedClient || isSubmittingBooking
                    ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    : 'bg-purple-600 text-white hover:bg-purple-700'
                }`}
              >
                {isSubmittingBooking ? 'Creating...' : 'Create Appointment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Themed Notification */}
      {notification.show && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
          <div className={`flex items-center space-x-3 px-6 py-4 rounded-lg shadow-lg border ${
            notification.type === 'success'
              ? isDarkMode
                ? 'bg-green-900/90 border-green-700 text-green-300'
                : 'bg-green-50 border-green-200 text-green-800'
              : isDarkMode
                ? 'bg-red-900/90 border-red-700 text-red-300'
                : 'bg-red-50 border-red-200 text-red-800'
          } backdrop-blur-sm`}>
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500" />
            )}
            <span className="font-medium">{notification.message}</span>
            <button
              onClick={() => setNotification(prev => ({ ...prev, show: false }))}
              className={`ml-2 p-1 rounded-full hover:bg-black/10 ${isDarkMode ? 'hover:bg-white/10' : ''}`}
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}