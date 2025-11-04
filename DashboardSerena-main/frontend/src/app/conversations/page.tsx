"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import {
  ArrowLeft,
  Search,
  Phone,
  Video,
  MoreVertical,
  Send,
  Paperclip,
  Smile,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { useTheme } from "@/contexts/ThemeContext";
import Pusher from 'pusher-js';

interface Message {
  id: string;
  sender: string;
  text: string;
  time: string;
  phone: string;
  sender_name?: string | null;
}

interface Conversation {
  id: string;
  client: string;
  phone: string;
  lastMessage: string;
  time: string;
  status: string;
  unread: number;
  tag: string;
  messages?: Message[];
}

function ConversationsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isDarkMode } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [message, setMessage] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState<"recent" | "groups">("recent");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Pusher instance reference
  const pusherRef = useRef<Pusher | null>(null);


  // Initialize Pusher and fetch conversations
  useEffect(() => {
    console.log('ConversationsPage useEffect running...');
    
    // Initialize Pusher
    pusherRef.current = new Pusher('f1f929da8fd632930b80', {
      cluster: 'ap2'
    });

    // Subscribe to the conversations channel
    const channel = pusherRef.current.subscribe('my-channel');
    
    // Listen for new messages
    channel.bind('new-message', (data: any) => {
      console.log('New message received:', JSON.stringify(data, null, 2));
      
      // Update conversations with new message
      setConversations(prev => {
        const updatedConversations = [...prev];
        
        // Normalize phone number for comparison
        const incomingPhone = data.phone;
        const normalizedPhone = incomingPhone.replace('@c.us', '').replace('@g.us', '');
        
        // Log details for debugging outbound messages
        if (data.flow === 'outbound') {
          console.log('Processing outbound message:');
          console.log('  - Phone from Pusher:', incomingPhone);
          console.log('  - Normalized phone:', normalizedPhone);
          console.log('  - Sender:', data.sender);
          console.log('  - Existing conversations:', updatedConversations.map(c => ({
            id: c.id,
            phone: c.phone
          })));
        }
        
        // Find conversation by phone number or chat ID
        const convIndex = updatedConversations.findIndex(conv => {
          const convPhone = conv.phone || '';
          const convId = conv.id || '';
          
          // Normalize conversation phone for comparison
          const normalizedConvPhone = convPhone.replace('@c.us', '').replace('@g.us', '').replace(/^\+/, '');
          const normalizedConvId = convId.replace('@c.us', '').replace('@g.us', '').replace(/^\+/, '');
          const normalizedIncoming = normalizedPhone.replace(/^\+/, '');
          
          // Log comparison details for outbound messages
          if (data.flow === 'outbound') {
            console.log(`  Comparing with conversation ${conv.id}:`);
            console.log(`    - Conv phone: ${convPhone} -> normalized: ${normalizedConvPhone}`);
            console.log(`    - Conv ID: ${convId} -> normalized: ${normalizedConvId}`);
            console.log(`    - Incoming normalized: ${normalizedIncoming}`);
          }
          
          // Check if it's the same conversation by comparing:
          // 1. Exact phone match
          // 2. Normalized phone match (without @c.us/@g.us and +)
          // 3. Chat ID match
          // For group chats, only match exact IDs
          // For individual chats, match phone numbers
          let isMatch = false;
          
          // If incoming phone ends with @g.us, it's a group - match by exact ID
          if (incomingPhone.endsWith('@g.us')) {
            isMatch = convId === incomingPhone;
          } else {
            // For individual chats, match by phone number
            isMatch = convPhone === incomingPhone ||
                     convId === incomingPhone ||
                     normalizedConvPhone === normalizedIncoming ||
                     normalizedConvId === normalizedIncoming;
            
            // Only use includes for phone numbers that are at least 6 digits
            // to avoid false matches with short numbers
            if (!isMatch && normalizedIncoming.length >= 6 && normalizedConvPhone.length >= 6) {
              isMatch = normalizedConvPhone.includes(normalizedIncoming) ||
                       normalizedIncoming.includes(normalizedConvPhone);
            }
          }
                 
          if (data.flow === 'outbound' && isMatch) {
            console.log(`    - MATCH FOUND!`);
          }
          
          return isMatch;
        });
        
        if (convIndex !== -1) {
          console.log(`Found matching conversation at index ${convIndex} for phone ${incomingPhone}`);
          
          // Update existing conversation
          const newMessage = {
            id: Date.now().toString(),
            sender: data.sender,
            text: data.message || data.text || "",  // Handle different field names
            time: data.time,
            phone: data.phone,
            sender_name: data.notifyName || data.sender_name || data.senderName || null  // Capture sender name from Wassenger
          };
          
          console.log('Adding new message to conversation:', newMessage);
          
          const existingMessages = updatedConversations[convIndex].messages || [];
          updatedConversations[convIndex] = {
            ...updatedConversations[convIndex],
            lastMessage: data.message || data.text || "",
            time: data.time,
            messages: [...existingMessages, newMessage]
          };
          
          // Move conversation to top
          const updatedConv = updatedConversations.splice(convIndex, 1)[0];
          updatedConversations.unshift(updatedConv);
        } else {
          // Only create new conversation for inbound messages
          // Outbound messages should always match an existing conversation
          if (data.flow !== 'outbound') {
            // Create new conversation if doesn't exist
            // Use normalized phone for display
            const displayPhone = normalizedPhone.startsWith('+') ? normalizedPhone : '+' + normalizedPhone;
            
            const newConversation = {
              id: incomingPhone, // Use the full chat ID as the conversation ID
              client: data.notifyName || data.sender_name || `Contact ${displayPhone}`,
              phone: displayPhone,
              lastMessage: data.message || data.text || "",
              time: data.time,
              status: 'pending',
              unread: data.sender === 'client' ? 1 : 0,
              tag: incomingPhone.endsWith('@g.us') ? 'Group' : 'Regular',
              messages: [{
                id: Date.now().toString(),
                sender: data.sender,
                text: data.message || data.text || "",  // Handle different field names
                time: data.time,
                phone: data.phone,
                sender_name: data.notifyName || data.sender_name || data.senderName || null  // Capture sender name from Wassenger
              }]
            };
            
            updatedConversations.unshift(newConversation);
          } else {
            console.log('Outbound message did not match any existing conversation, ignoring creation of new conversation');
          }
        }
        
        return updatedConversations;
      });
    });

    // Fetch initial conversations
    fetchConversations();

    // Cleanup
    return () => {
      if (pusherRef.current) {
        pusherRef.current.unsubscribe('my-channel');
        pusherRef.current.disconnect();
      }
    };
  }, []);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    scrollToBottom();
  }, [conversations, selectedConversation]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // State for mobile view (list or chat)
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");
  
  // Detect screen size
  useEffect(() => {
    const handleResize = () => {
      // Reset to list view when resizing to larger screens
      if (window.innerWidth >= 1024) {
        setMobileView("list");
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Fetch messages for a specific chat
  const fetchMessages = async (chatId: string) => {
    setLoadingMessages(true);
    try {
      console.log(`Fetching messages for chat: ${chatId}`);
      const response = await fetch(`/api/conversations/${chatId}/messages`);
      
      if (response.ok) {
        const messages = await response.json();
        console.log(`Fetched ${messages.length} messages for chat ${chatId}`);
        
        // Update the conversation with the fetched messages
        setConversations(prev => prev.map(conv =>
          conv.id === chatId
            ? { ...conv, messages: messages }
            : conv
        ));
      } else {
        console.error('Failed to fetch messages:', response.status);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Handle conversation selection
  const handleConversationSelect = (convId: string) => {
    console.log('Selected conversation:', convId);
    setSelectedConversation(convId);
    
    // On mobile, switch to chat view when selecting a conversation
    if (window.innerWidth < 1024) {
      setMobileView("chat");
    }
    
    // Always fetch messages when selecting a conversation
    // This ensures messages are loaded when navigating from dashboard
    fetchMessages(convId);
  };

  const fetchConversations = async () => {
    try {
      console.log('Fetching conversations from /api/conversations...');
      const response = await fetch(`/api/conversations`);
      
      console.log('Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Conversations fetched successfully:', data.length, 'conversations');
        console.log('Setting conversations state...');
        setConversations(data);
        
        // Check if there's a conversation ID in the URL
        const conversationId = searchParams.get('id');
        console.log('URL conversation ID:', conversationId);
        
        if (conversationId) {
          // Find and select the conversation from the URL
          const targetConversation = data.find((conv: any) => conv.id === conversationId);
          if (targetConversation) {
            console.log('Found conversation from URL, selecting:', conversationId);
            handleConversationSelect(conversationId);
          } else {
            console.log('Conversation ID from URL not found in list');
            // Fall back to selecting the first conversation
            if (data.length > 0) {
              handleConversationSelect(data[0].id);
              console.log('Selected first conversation:', data[0].id);
            }
          }
        } else {
          // No ID in URL, select first conversation if available
          if (data.length > 0) {
            handleConversationSelect(data[0].id);
            console.log('Selected first conversation:', data[0].id);
          }
        }
        
        // Explicitly set loading to false
        console.log('Setting loading to false after successful fetch');
        setLoading(false);
      } else {
        console.error('Failed to fetch conversations:', response.status);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || sending) return;
    
    const selectedConv = conversations.find(c => c.id === selectedConversation);
    if (!selectedConv) return;

    try {
      setSending(true);
      
      // Debug logging
      console.log('Sending message to conversation:', {
        id: selectedConv.id,
        phone: selectedConv.phone,
        tag: selectedConv.tag,
        client: selectedConv.client
      });
      
      // For individual chats, prefer phone over ID
      // For group chats (tag === 'Group'), use ID
      const recipient = selectedConv.tag === 'Group' ? selectedConv.id : (selectedConv.phone || selectedConv.id);
      
      console.log('Using recipient:', recipient);
      
      const response = await fetch(`/api/send-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: recipient,
          message: message.trim(),
        }),
      });

      if (response.ok) {
        // Message sent successfully
        setMessage("");
        setSending(false);
        
        // The message will be updated via Pusher event
        console.log('Message sent successfully, waiting for Pusher update');
      } else {
        const errorData = await response.json();
        console.error('Failed to send message:', errorData);
        alert('Failed to send message. Please try again.');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Error sending message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const selectedConv = conversations.find((c) => c.id === selectedConversation);
  
  // Debug logging
  if (selectedConv) {
    console.log('Selected conversation:', selectedConv);
    console.log('Messages in selected conversation:', selectedConv.messages?.length || 0);
  }

  // Filter conversations based on active tab
  const filteredConversations = conversations.filter(conv => {
    if (activeTab === "recent") {
      return conv.tag === "Regular" || conv.tag === "VIP";
    } else {
      return conv.tag === "Group";
    }
  });

  if (loading) {
    console.log('Still loading...');
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
        <Sidebar darkMode={isDarkMode} />
        <div className="lg:ml-64 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-500 mx-auto"></div>
            <p className="mt-4 text-lg text-gray-600">Loading conversations...</p>
          </div>
        </div>
      </div>
    );
  }

  console.log(`Rendering with ${conversations.length} conversations, activeTab: ${activeTab}`);

  return (
    <div
      className={`min-h-screen transition-all duration-300 ${
        isDarkMode
          ? "bg-gradient-serena-dark"
          : "bg-gradient-to-br from-purple-50 via-white to-pink-50"
      }`}
    >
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
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <h1
                  className={`text-xl font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}
                >
                  WhatsApp Conversations
                </h1>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="h-[calc(100vh-160px)]">
            {/* Grid container for conversations list and chat */}
            <div className="grid grid-cols-1 lg:grid-cols-5 xl:grid-cols-3 gap-4 lg:gap-6 h-full">
              {/* Conversations List - Hidden on mobile when in chat view */}
              <div
                className={`lg:col-span-2 xl:col-span-1 rounded-xl shadow-sm border flex flex-col h-full ${
                  isDarkMode
                    ? "bg-gray-800 border-gray-700"
                    : "bg-white border-purple-100"
                } ${mobileView === "chat" ? "hidden lg:flex" : "flex"}`}
              >
                {/* Search Box */}
                <div className={`p-4 border-b ${isDarkMode ? "border-gray-700" : "border-gray-200"}`}>
                  <div className="relative">
                    <Search
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                    />
                    <input
                      type="text"
                      placeholder="Search conversations..."
                      className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                        isDarkMode
                          ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                          : "border-gray-200 bg-gray-50 text-gray-900 placeholder-gray-500"
                      }`}
                    />
                  </div>
                </div>

                {/* Tab Navigation */}
                <div className={`p-4 border-b ${isDarkMode ? "border-gray-700" : "border-gray-200"}`}>
                  <div className={`flex space-x-1 rounded-lg p-1 ${isDarkMode ? "bg-gray-700" : "bg-gray-100"}`}>
                    <div className="flex flex-1">
                      <button
                        onClick={() => setActiveTab("recent")}
                        aria-label="View recent conversations"
                        className={`flex-1 py-2 px-2 sm:px-4 rounded-md text-sm font-medium transition-colors ${
                          activeTab === "recent"
                            ? isDarkMode
                              ? "bg-gray-600 text-purple-400 shadow-sm"
                              : "bg-white text-purple-600 shadow-sm"
                            : isDarkMode
                              ? "text-gray-400 hover:text-gray-200"
                              : "text-gray-600 hover:text-gray-800"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          <span>Recent</span>
                          {conversations.filter(c => c.tag === "Regular" || c.tag === "VIP").length > 0 && (
                            <span className={`ml-1 sm:ml-2 px-2 py-0.5 rounded-full text-xs ${
                              isDarkMode
                                ? "bg-purple-900 text-purple-400"
                                : "bg-purple-100 text-purple-600"
                            }`}>
                              {conversations.filter(c => c.tag === "Regular" || c.tag === "VIP").length}
                            </span>
                          )}
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveTab("groups")}
                        aria-label="View group conversations"
                        className={`flex-1 py-2 px-2 sm:px-4 rounded-md text-sm font-medium transition-colors ${
                          activeTab === "groups"
                            ? isDarkMode
                              ? "bg-gray-600 text-purple-400 shadow-sm"
                              : "bg-white text-purple-600 shadow-sm"
                            : isDarkMode
                              ? "text-gray-400 hover:text-gray-200"
                              : "text-gray-600 hover:text-gray-800"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          <span>Groups</span>
                          {conversations.filter(c => c.tag === "Group").length > 0 && (
                            <span className={`ml-1 sm:ml-2 px-2 py-0.5 rounded-full text-xs ${
                              isDarkMode
                                ? "bg-purple-900 text-purple-400"
                                : "bg-purple-100 text-purple-600"
                            }`}>
                              {conversations.filter(c => c.tag === "Group").length}
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Conversations List */}
                <div className="flex-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 380px)' }}>
                  {filteredConversations.length > 0 ? (
                    <div className="space-y-1">
                      {filteredConversations.map((conv) => (
                        <div
                          key={conv.id}
                          onClick={() => handleConversationSelect(conv.id)}
                          className={`p-4 cursor-pointer transition-colors ${
                            isDarkMode
                              ? "border-b border-gray-700 hover:bg-gray-700"
                              : "border-b border-gray-100 hover:bg-gray-50"
                          } ${
                            selectedConversation === conv.id
                              ? isDarkMode
                                ? "bg-purple-900/20 border-l-4 border-l-purple-400"
                                : "bg-purple-50 border-l-4 border-l-purple-500"
                              : ""
                          }`}
                        >
                          <div className="flex items-start space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-medium relative">
                              {conv.client.charAt(0).toUpperCase()}
                              {conv.tag === "Group" && (
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                                    <path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                                    <circle cx="9" cy="7" r="4"/>
                                    <path d="M22 11v6"/>
                                    <path d="M19 14h6"/>
                                  </svg>
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h3 className={`font-medium truncate ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                                  {conv.client}
                                </h3>
                                <span className={`text-xs ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                                  {conv.time}
                                </span>
                              </div>
                              <p className={`text-sm truncate mt-1 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                                {conv.lastMessage}
                              </p>
                              <div className="flex items-center justify-between mt-2">
                                <div className="flex items-center space-x-2">
                                  <span
                                    className={`px-2 py-1 text-xs rounded-full ${
                                      conv.tag === "VIP"
                                        ? isDarkMode
                                          ? "bg-yellow-900 text-yellow-300"
                                          : "bg-yellow-100 text-yellow-800"
                                        : isDarkMode
                                          ? "bg-gray-700 text-gray-300"
                                          : "bg-gray-100 text-gray-800"
                                    }`}
                                  >
                                    {conv.tag}
                                  </span>
                                  <span className="text-xs text-blue-600 font-medium">
                                    {conv.phone || 'No phone'}
                                  </span>
                                </div>
                                {conv.unread > 0 && (
                                  <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                                    {conv.unread}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center">
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                        isDarkMode ? "bg-purple-800" : "bg-purple-100"
                      }`}>
                        {activeTab === "recent" ? (
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-purple-500">
                            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                          </svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-purple-500">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                            <path d="M22 11v6"/>
                            <path d="M19 14h6"/>
                          </svg>
                        )}
                      </div>
                      <h3 className={`text-lg font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                        {activeTab === "recent" ? "No recent messages" : "No group chats"}
                      </h3>
                      <p className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                        {activeTab === "recent" 
                          ? "Start a conversation or wait for incoming messages" 
                          : "No group conversations found"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Chat Interface - Hidden on mobile when in list view */}
              <div
                className={`lg:col-span-3 xl:col-span-2 rounded-xl shadow-sm border flex flex-col h-full overflow-hidden ${
                  isDarkMode
                    ? "bg-gray-800 border-gray-700"
                    : "bg-white border-purple-100"
                } ${mobileView === "list" ? "hidden lg:flex" : "flex"}`}
              >
                {selectedConv ? (
                  <>
                    {/* Chat Header */}
                    <div className={`p-4 border-b flex items-center justify-between ${
                      isDarkMode ? "border-gray-700" : "border-gray-200"
                    }`}>
                      <div className="flex items-center space-x-3">
                        {/* Back Button - Only on Mobile */}
                        <button
                          onClick={() => setMobileView("list")}
                          aria-label="Back to conversations list"
                          className={`lg:hidden p-2 -ml-2 rounded-full transition-colors ${
                            isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-100"
                          }`}
                        >
                          <ArrowLeft className={`w-5 h-5 ${isDarkMode ? "text-white" : "text-gray-700"}`} />
                        </button>
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-medium">
                          {selectedConv.client.charAt(0)}
                        </div>
                        <div>
                          <h3 className={`font-medium ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                            {selectedConv.client}
                          </h3>
                          <p className="text-sm text-green-600">
                            Online
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          aria-label="Start voice call"
                          className={`p-2 rounded-lg transition-colors ${
                            isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-100"
                          }`}
                        >
                          <Phone className={`w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`} />
                        </button>
                        <button
                          aria-label="Start video call"
                          className={`p-2 rounded-lg transition-colors ${
                            isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-100"
                          }`}
                        >
                          <Video className={`w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`} />
                        </button>
                        <button
                          aria-label="More options"
                          className={`p-2 rounded-lg transition-colors ${
                            isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-100"
                          }`}
                        >
                          <MoreVertical className={`w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`} />
                        </button>
                      </div>
                    </div>

                    {/* Messages */}
                    <div
                      className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 lg:space-y-6 min-h-0"
                      style={{ maxHeight: 'calc(100vh - 320px)' }}
                    >
                      {loadingMessages ? (
                        <div className="flex justify-center items-center h-full">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
                        </div>
                      ) : selectedConv?.messages?.map((msg) => {
                        // Show phone numbers for group chat messages since names aren't available
                        const getSenderName = (message: any) => {
                          // For group chats, show phone number for incoming messages
                          if (selectedConv.tag === "Group" && message.sender === "client") {
                            // Use the phone number from the message
                            if (message.phone) {
                              // Clean up the phone number format
                              let phone = message.phone.replace('@c.us', '').replace('@g.us', '');
                              // Add + if it doesn't start with it and looks like a phone number
                              if (!phone.startsWith('+') && phone.match(/^\d+$/)) {
                                phone = '+' + phone;
                              }
                              return phone;
                            }
                          }
                          return null;
                        };

                        const senderName = getSenderName(msg);
                        const isGroupMessage = selectedConv.tag === "Group" && msg.sender === "client" && senderName;

                        return (
                          <div
                            key={msg.id}
                            className={`flex ${msg.sender === "client" ? "justify-start" : "justify-end"}`}
                          >
                            <div
                              className={`max-w-xs sm:max-w-sm lg:max-w-lg xl:max-w-md px-4 py-2 rounded-lg ${
                                msg.sender === "client"
                                  ? isDarkMode
                                    ? "bg-gray-700 text-gray-100"
                                    : "bg-gray-100 text-gray-900"
                                  : "bg-purple-500 text-white"
                              }`}
                            >
                              {/* Show phone number for group messages */}
                              {isGroupMessage && senderName && (
                                <p className={`text-xs font-medium mb-1 ${
                                  isDarkMode ? "text-purple-300" : "text-purple-600"
                                }`}>
                                  {senderName}
                                </p>
                              )}
                              <p className="text-sm lg:text-base break-words overflow-wrap-anywhere">
                                {msg.text}
                              </p>
                              <p
                                className={`text-xs lg:text-sm mt-1 ${
                                  msg.sender === "client"
                                    ? isDarkMode
                                      ? "text-gray-400"
                                      : "text-gray-500"
                                    : "text-purple-100"
                                }`}
                              >
                                {msg.time}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      {selectedConv?.messages?.length === 0 && (
                        <div className="text-center py-8">
                          <p className={`text-gray-500 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                            No messages yet. Start the conversation!
                          </p>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Message Input */}
                    <div className={`p-4 lg:p-6 border-t ${
                      isDarkMode ? "border-gray-700" : "border-gray-200"
                    }`}>
                      <div className="flex items-center space-x-2 lg:space-x-3">
                        <button
                          aria-label="Attach file"
                          className={`p-2 rounded-lg transition-colors ${
                            isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-100"
                          }`}
                        >
                          <Paperclip className={`w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`} />
                        </button>
                        <div className="flex-1 relative">
                          <input
                            type="text"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Type a message..."
                            disabled={sending || !selectedConv}
                            className={`w-full px-4 py-2 lg:py-3 pr-12 rounded-lg border focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm lg:text-base ${
                              isDarkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-gray-200 bg-white text-gray-900 placeholder-gray-500"
                            }`}
                          />

                          <button
                            aria-label="Add emoji"
                            className={`absolute right-2 top-1/2 transform -translate-y-1/2 p-1 rounded transition-colors ${
                              isDarkMode ? "hover:bg-gray-600" : "hover:bg-gray-100"
                            }`}
                          >
                            <Smile className={`w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`} />
                          </button>
                        </div>
                        <button
                          onClick={sendMessage}
                          disabled={!message.trim() || sending || !selectedConv}
                          aria-label={sending ? "Sending message" : "Send message"}
                          className={`p-2 lg:p-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                            sending
                              ? "bg-gray-400 cursor-not-allowed"
                              : "bg-purple-500 hover:bg-purple-600"
                          } text-white`}
                        >
                          {sending ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Send className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center py-12">
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
                        isDarkMode ? "bg-purple-800" : "bg-purple-100"
                      }`}>
                        <Send className="w-8 h-8 text-purple-500" />
                      </div>
                      <h3 className={`text-lg font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                        Select a conversation
                      </h3>
                      <p className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                        Choose a conversation from the list to start chatting
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ConversationsContent />
    </Suspense>
  );
}