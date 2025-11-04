"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import {
  Phone,
  Play,
  Pause,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Minus,
  MessageSquare,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { cachedFetch, CACHE_KEYS } from "../../lib/cache";
import Sidebar from "../../components/Sidebar";
import { useTheme } from "../../contexts/ThemeContext";

function VoiceCallsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState("all");
  const [playingCall, setPlayingCall] = useState<string | null>(null);
  const [showMiniPlayer, setShowMiniPlayer] = useState<string | null>(null);
  const [selectedCallId, setSelectedCallId] = useState<number | null>(null);
  const [showTranscriptModal, setShowTranscriptModal] = useState(false);
  const [modalTranscript, setModalTranscript] = useState("");
  const [voiceCalls, setVoiceCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isDarkMode } = useTheme();
  const audioRef = useRef<HTMLAudioElement>(null);

  // Theme is now handled by global theme context

  // Accent color system - synchronized with settings page
  useEffect(() => {
    let accentColorValue = '#9333ea'; // Default purple
    
    try {
      const savedAppearance = localStorage.getItem('serena_appearance');
      if (savedAppearance) {
        const parsedAppearance = JSON.parse(savedAppearance);
        accentColorValue = parsedAppearance.accentColor || '#9333ea';
      }
    } catch (error) {
      console.error('Error loading appearance settings:', error);
    }

    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : { r: 147, g: 51, b: 234 }; // Default purple
    };

    const rgbToHex = (r: number, g: number, b: number) => {
      return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    };

    const generateColorScale = (base: {r: number, g: number, b: number}) => {
      return {
        50: rgbToHex(
          Math.min(255, Math.round(base.r + (255 - base.r) * 0.9)),
          Math.min(255, Math.round(base.g + (255 - base.g) * 0.9)),
          Math.min(255, Math.round(base.b + (255 - base.b) * 0.9))
        ),
        100: rgbToHex(
          Math.min(255, Math.round(base.r + (255 - base.r) * 0.8)),
          Math.min(255, Math.round(base.g + (255 - base.g) * 0.8)),
          Math.min(255, Math.round(base.b + (255 - base.b) * 0.8))
        ),
        200: rgbToHex(
          Math.min(255, Math.round(base.r + (255 - base.r) * 0.6)),
          Math.min(255, Math.round(base.g + (255 - base.g) * 0.6)),
          Math.min(255, Math.round(base.b + (255 - base.b) * 0.6))
        ),
        500: accentColorValue,
        600: accentColorValue, // Base color
        700: rgbToHex(
          Math.max(0, Math.round(base.r * 0.8)),
          Math.max(0, Math.round(base.g * 0.8)),
          Math.max(0, Math.round(base.b * 0.8))
        )
      };
    };

    const baseRgb = hexToRgb(accentColorValue);
    const colorScale = generateColorScale(baseRgb);

    const existingStyle = document.getElementById('voice-calls-accent-colors');
    if (existingStyle) {
      existingStyle.remove();
    }

    const style = document.createElement('style');
    style.id = 'voice-calls-accent-colors';
    style.textContent = `
      .accent-bg-50 { background-color: ${colorScale[50]} !important; }
      .accent-bg-100 { background-color: ${colorScale[100]} !important; }
      .accent-bg-200 { background-color: ${colorScale[200]} !important; }
      .accent-bg-500 { background-color: ${colorScale[500]} !important; }
      .accent-bg-600 { background-color: ${colorScale[600]} !important; }
      .accent-bg-700 { background-color: ${colorScale[700]} !important; }
      .accent-text-600 { color: ${colorScale[600]} !important; }
      .accent-text-700 { color: ${colorScale[700]} !important; }
      .accent-border-200 { border-color: ${colorScale[200]} !important; }
      .accent-border-500 { border-color: ${colorScale[500]} !important; }
      .accent-ring-500 { --tw-ring-color: ${colorScale[500]} !important; }
    `;
    document.head.appendChild(style);
  }, []);

  // Fetch voice calls from API
  const fetchVoiceCalls = async () => {
    try {
      setLoading(true);
      const data = await cachedFetch(
        CACHE_KEYS.VOICE_CALLS,
        async () => {
          const response = await fetch('/api/voice-calls');
          if (!response.ok) throw new Error('Failed to fetch voice calls');
          return response.json();
        },
        3 * 60 * 1000 // 3 minutes cache
      );
      console.log('Voice calls data:', data);
      setVoiceCalls(data);
    } catch (error) {
      console.error('Error fetching voice calls:', error);
      // Fallback to mock data if API fails
      setVoiceCalls(mockVoiceCalls);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVoiceCalls();
  }, []);

  const mockVoiceCalls = [
    {
      id: 1,
      client: "Anna Wilson",
      phone: "+1 (555) 234-5678",
      duration: "3:45",
      time: "2024-01-20 14:30",
      summary:
        "Booking inquiry for wedding package. Customer interested in full bridal party services including hair, makeup, and nails for 6 people.",
      sentiment: "positive" as const,
      confidence: 0.92,
      type: "inboundPhoneCall",
      startedAt: "2025-07-26T13:59:38.046Z",
      successEvaluation: "true",
      transcript:
        "Hi, I'm calling about your wedding packages. I need services for my bridal party of 6 people on March 15th. We're looking for hair, makeup, and nails. What would be the total cost?",
      audioUrl: "/audio/call-1.mp3",
    },
    {
      id: 2,
      client: "Robert Kim",
      phone: "+1 (555) 876-5432",
      duration: "2:12",
      time: "2024-01-20 11:15",
      summary:
        "Complaint about service quality during last visit. Customer was unsatisfied with haircut and is requesting a refund or redo.",
      sentiment: "negative" as const,
      confidence: 0.87,
      type: "inboundPhoneCall",
      startedAt: "2025-07-26T11:15:22.123Z",
      successEvaluation: "false",
      transcript:
        "I'm very disappointed with the haircut I received yesterday. It's not what I asked for and I'd like either a refund or to have it fixed by someone else.",
      audioUrl: "/audio/call-2.mp3",
    },
    {
      id: 3,
      client: "Lisa Martinez",
      phone: "+1 (555) 345-6789",
      duration: "1:30",
      time: "2024-01-20 09:45",
      summary:
        "General inquiry about available services and pricing. New customer exploring options for regular beauty treatments.",
      sentiment: "neutral" as const,
      confidence: 0.78,
      type: "inboundPhoneCall",
      startedAt: "2025-07-26T09:45:15.789Z",
      successEvaluation: "true",
      transcript:
        "Hi, I'm new to the area and looking for a beauty salon. Can you tell me about your services and pricing? I'm particularly interested in facials and hair treatments.",
      audioUrl: "/audio/call-3.mp3",
    },
    {
      id: 4,
      client: "David Thompson",
      phone: "+1 (555) 567-8901",
      duration: "4:20",
      time: "2024-01-19 16:20",
      summary:
        "Booking appointment for corporate event. Company needs grooming services for 12 executives before important presentation.",
      sentiment: "positive" as const,
      confidence: 0.94,
      type: "inboundPhoneCall",
      startedAt: "2025-07-26T16:20:45.456Z",
      successEvaluation: "true",
      transcript:
        "We have an important board presentation next week and need grooming services for our executive team. Can you accommodate 12 people on short notice?",
      audioUrl: "/audio/call-4.mp3",
    },
  ];

  // Deep linking effect - scroll to specific call if ID is provided
  useEffect(() => {
    const callId = searchParams.get('id');
    if (callId) {
      const numericId = parseInt(callId);
      setSelectedCallId(numericId);
      // Scroll to the call after a short delay to ensure rendering
      setTimeout(() => {
        const element = document.getElementById(`call-${numericId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  }, [searchParams]);

  const filteredCalls = voiceCalls.filter((call) => {
    const matchesSearch =
      (call.customerNumber || call.phone || call.client).toLowerCase().includes(searchQuery.toLowerCase()) ||
      call.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSentiment =
      sentimentFilter === "all" || call.sentiment === sentimentFilter;
    return matchesSearch && matchesSentiment;
  });

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case "positive":
        return (
          <TrendingUp className="w-4 h-4 text-green-500" data-oid="g.oxl5z" />
        );
      case "negative":
        return (
          <TrendingDown className="w-4 h-4 text-red-500" data-oid="k.cz4zj" />
        );
      default:
        return <Minus className="w-4 h-4 text-gray-500" data-oid="8yk865q" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive":
        return isDarkMode
          ? "bg-green-900 text-green-300 border-green-700"
          : "bg-green-100 text-green-800 border-green-200";
      case "negative":
        return isDarkMode
          ? "bg-red-900 text-red-300 border-red-700"
          : "bg-red-100 text-red-800 border-red-200";
      default:
        return isDarkMode
          ? "bg-gray-700 text-gray-300 border-gray-600"
          : "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getSentimentBg = (sentiment: string) => {
    switch (sentiment) {
      case "positive":
        return isDarkMode
          ? "bg-green-900/20 border-green-700"
          : "bg-green-50 border-green-200";
      case "negative":
        return isDarkMode
          ? "bg-red-900/20 border-red-700"
          : "bg-red-50 border-red-200";
      default:
        return isDarkMode
          ? "bg-gray-800 border-gray-700"
          : "bg-gray-50 border-gray-200";
    }
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString || dateString === 'undefined' || dateString === 'null') {
      return "Date Not Available";
    }
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return "Date Not Available";
      }
      
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Dubai' // Gulf Standard Time
      });
    } catch (error) {
      return "Date Not Available";
    }
  };

  const handleTranscriptClick = (transcript: string) => {
    setModalTranscript(transcript);
    setShowTranscriptModal(true);
  };

  const calculateAverageDuration = () => {
    if (voiceCalls.length === 0) return "0:00";
    
    let totalSeconds = 0;
    let validCalls = 0;
    
    voiceCalls.forEach(call => {
      if (call.duration && call.duration !== "0:00") {
        const [minutes, seconds] = call.duration.split(':').map(Number);
        if (!isNaN(minutes) && !isNaN(seconds)) {
          totalSeconds += (minutes * 60) + seconds;
          validCalls++;
        }
      }
    });
    
    if (validCalls === 0) return "0:00";
    
    const avgSeconds = Math.round(totalSeconds / validCalls);
    const avgMinutes = Math.floor(avgSeconds / 60);
    const remainingSeconds = avgSeconds % 60;
    
    return `${avgMinutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Handle top-right play/pause button - controls both audio and mini player visibility
  const handlePlayCall = (callId: string) => {
    const call = voiceCalls.find(c => c.id === callId);
    if (!call || !call.recordingUrl) {
      console.log('No recording URL available for this call');
      return;
    }

    if (playingCall === callId && showMiniPlayer === callId) {
      // Stop playing and hide mini player
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setPlayingCall(null);
      setShowMiniPlayer(null);
      setAudioProgress(0);
      setAudioCurrentTime(0);
    } else {
      // Start playing and show mini player
      if (audioRef.current) {
        audioRef.current.src = call.recordingUrl;
        setIsAudioLoading(true);
        audioRef.current.load();
        audioRef.current.play().then(() => {
          setPlayingCall(callId);
          setShowMiniPlayer(callId);
          setIsAudioLoading(false);
        }).catch((error) => {
          console.error('Error playing audio:', error);
          setIsAudioLoading(false);
        });
      }
    }
  };

  // Handle mini player pause button - only pauses audio, keeps mini player visible
  const handleMiniPlayerPause = (callId: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      setPlayingCall(null);
      // Keep showMiniPlayer as is - don't hide it
    }
  };

  // Handle mini player play button - resumes audio
  const handleMiniPlayerPlay = (callId: string) => {
    if (audioRef.current) {
      audioRef.current.play().then(() => {
        setPlayingCall(callId);
      }).catch((error) => {
        console.error('Error playing audio:', error);
      });
    }
  };

  const handleAudioTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration;
      setAudioCurrentTime(current);
      if (duration) {
        setAudioProgress((current / duration) * 100);
      }
    }
  };

  const handleAudioLoadedMetadata = () => {
    if (audioRef.current) {
      setAudioDuration(audioRef.current.duration);
    }
  };

  const handleAudioEnded = () => {
    setPlayingCall(null);
    setShowMiniPlayer(null);
    setAudioProgress(0);
    setAudioCurrentTime(0);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (audioRef.current && audioDuration) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const width = rect.width;
      const clickPercent = clickX / width;
      const newTime = clickPercent * audioDuration;
      audioRef.current.currentTime = newTime;
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`min-h-screen ${
      isDarkMode
        ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900"
        : "bg-gradient-to-br from-purple-50 via-white to-pink-50"
    }`}>
      <style jsx>{`
        [data-progress] {
          width: attr(data-progress %);
        }
        [data-progress="0"] { width: 0%; }
        [data-progress="10"] { width: 10%; }
        [data-progress="20"] { width: 20%; }
        [data-progress="30"] { width: 30%; }
        [data-progress="40"] { width: 40%; }
        [data-progress="50"] { width: 50%; }
        [data-progress="60"] { width: 60%; }
        [data-progress="70"] { width: 70%; }
        [data-progress="80"] { width: 80%; }
        [data-progress="90"] { width: 90%; }
        [data-progress="100"] { width: 100%; }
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
        <header className={`border-b sticky top-0 z-10 transition-all duration-300 backdrop-blur-sm ${
          isDarkMode
            ? "bg-gray-900/80 border-gray-700"
            : "bg-white/80 border-purple-100"
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4 lg:ml-0 ml-12">
                <h1 className={`text-xl font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                  Voice Call Analytics
                </h1>
              </div>
            </div>
            <p className={`text-sm mb-3 hidden sm:block ${isDarkMode ? "text-gray-300" : "text-gray-600"}`}>
              Monitor and analyze customer voice interactions and call performance
            </p>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Analytics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8">
            <div className={`rounded-xl shadow-sm border p-3 sm:p-4 md:p-6 ${
              isDarkMode
                ? "bg-gray-800 border-gray-700"
                : "bg-white border-purple-100"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xs sm:text-sm font-medium ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                    Total Calls
                  </p>
                  <p className={`text-2xl font-bold ${isDarkMode ? "text-white" : "text-gray-900"}`} data-oid="oz4.hln">
                    {voiceCalls.length}
                  </p>
                </div>
                <Phone className="w-8 h-8 accent-text-600" data-oid="t.huzla" />
              </div>
            </div>

            <div className={`rounded-xl shadow-sm border p-3 sm:p-4 md:p-6 ${
              isDarkMode
                ? "bg-gray-800 border-gray-700"
                : "bg-white border-purple-100"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xs sm:text-sm font-medium ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                    Positive Sentiment
                  </p>
                  <p className="text-2xl font-bold text-green-600" data-oid="txmn.8z">
                    {voiceCalls.filter((c) => c.sentiment === "positive").length}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-400" data-oid="zrofz6-" />
              </div>
            </div>

            <div className={`rounded-xl shadow-sm border p-3 sm:p-4 md:p-6 ${
              isDarkMode
                ? "bg-gray-800 border-gray-700"
                : "bg-white border-purple-100"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xs sm:text-sm font-medium ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                    Negative Sentiment
                  </p>
                  <p className="text-2xl font-bold text-red-600" data-oid="3-q4t8n">
                    {voiceCalls.filter((c) => c.sentiment === "negative").length}
                  </p>
                </div>
                <TrendingDown className="w-8 h-8 text-red-400" data-oid="nb-l.92" />
              </div>
            </div>

            <div className={`rounded-xl shadow-sm border p-3 sm:p-4 md:p-6 ${
              isDarkMode
                ? "bg-gray-800 border-gray-700"
                : "bg-white border-purple-100"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-xs sm:text-sm font-medium ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>
                    Avg Duration
                  </p>
                  <p className={`text-2xl font-bold ${isDarkMode ? "text-white" : "text-gray-900"}`} data-oid="c2zfate">
                    {calculateAverageDuration()}
                  </p>
                </div>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isDarkMode ? "bg-blue-900" : "bg-blue-100"
                }`} data-oid="49s1pju">
                  <Phone className="w-4 h-4 text-blue-600" data-oid="bahfy-0" />
                </div>
              </div>
            </div>
          </div>

        {/* Filters */}
        <div
          className={`rounded-xl shadow-sm border p-6 mb-6 ${
            isDarkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-white border-purple-100"
          }`}
          data-oid="zo0rlu3"
        >
          <div
            className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0"
            data-oid="wv55d55"
          >
            <div
              className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 flex-1"
              data-oid="8tewxrx"
            >
              <div className="relative flex-1 max-w-md" data-oid="3c2f_i4">
                <Search
                  className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                    isDarkMode ? "text-gray-500" : "text-gray-400"
                  }`}
                  data-oid="07mfe.e"
                />
                <input
                  type="text"
                  placeholder="Search calls..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 accent-ring-500 ${
                    isDarkMode
                      ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                      : "bg-white border-gray-200 text-gray-900 placeholder-gray-500"
                  }`}
                  data-oid="9l9kycr"
                />
              </div>

              <div className="flex space-x-2" data-oid="vrs533k">
                {["all", "positive", "negative", "neutral"].map((sentiment) => (
                  <button
                    key={sentiment}
                    onClick={() => setSentimentFilter(sentiment)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      sentimentFilter === sentiment
                        ? isDarkMode
                          ? "accent-bg-700 accent-text-200"
                          : "accent-bg-100 accent-text-700"
                        : isDarkMode
                          ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    data-oid="99llhz6"
                  >
                    {sentiment.charAt(0).toUpperCase() + sentiment.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Call List */}
        <div className="space-y-6" data-oid="ocnpzel">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 accent-border-500 mx-auto mb-4"></div>
              <p className={isDarkMode ? "text-gray-400" : "text-gray-600"}>Loading voice calls...</p>
            </div>
          ) : filteredCalls.map((call) => (
            <div
              key={call.id}
              id={`call-${call.id}`}
              className={`rounded-xl shadow-sm border-2 transition-all duration-200 hover:shadow-md ${getSentimentBg(call.sentiment)} ${selectedCallId === call.id ? `ring-2 accent-ring-500 ring-opacity-50` : ''}`}
              data-oid="b-.h_k0"
            >
              {/* Call Header */}
              <div className={`p-6 border-b ${isDarkMode ? "border-gray-700" : "border-gray-200"}`} data-oid="8wk0.9e">
                <div
                  className="flex items-start justify-between"
                  data-oid="02dequi"
                >
                  <div
                    className="flex items-start space-x-4"
                    data-oid="pf48qbt"
                  >
                    <div
                      className="w-12 h-12 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-medium"
                      data-oid="80gilxa"
                    >
                      {(call.customerNumber || call.phone || call.client).charAt(0)}
                    </div>
                    <div data-oid="dnqqye-">
                      <div
                        className="flex items-center space-x-3"
                        data-oid="-mr0xbx"
                      >
                        <h3
                          className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}
                          data-oid="c3s:inh"
                        >
                          {call.customerNumber || call.phone || call.client}
                        </h3>
                        <div
                          className={`flex items-center space-x-1 px-2 py-1 rounded-full border ${getSentimentColor(call.sentiment)}`}
                          data-oid="orv8qrm"
                        >
                          {getSentimentIcon(call.sentiment)}
                          <span
                            className="text-xs font-medium"
                            data-oid="a0sm.ns"
                          >
                            {call.sentiment}
                          </span>
                          {call.confidence && (
                            <span className="text-xs" data-oid="0plrwo.">
                              ({Math.round(call.confidence * 100)}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <p
                        className={`text-sm mt-1 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}
                        data-oid="6rkz-.v"
                      >
                        {call.phone}
                      </p>
                      <div
                        className={`flex items-center space-x-4 mt-2 text-sm ${isDarkMode ? "text-gray-500" : "text-gray-500"}`}
                        data-oid="acwgp0d"
                      >
                        <span data-oid="wtm_t_t">
                          {new Date(call.time).toLocaleString()}
                        </span>
                        <span data-oid="-fvwwhj">
                          Duration: {call.duration}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center space-x-2"
                    data-oid="267hr0f"
                  >
                    <button
                      onClick={() => handlePlayCall(call.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        isDarkMode
                          ? "accent-bg-700 accent-text-200 hover:accent-bg-600"
                          : "accent-bg-100 accent-text-600 hover:accent-bg-200"
                      }`}
                      title={playingCall === call.id && showMiniPlayer === call.id ? "Stop and hide player" : "Play call"}
                      data-oid="1szka:s"
                    >
                      {playingCall === call.id && showMiniPlayer === call.id ? (
                        <Pause className="w-4 h-4" data-oid=".c3-p99" />
                      ) : (
                        <Play className="w-4 h-4" data-oid="b3l4u:8" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Call Content */}
              <div className="p-6" data-oid="p3turv4">
                <div
                  className="grid grid-cols-1 lg:grid-cols-2 gap-6"
                  data-oid="cijarbi"
                >
                  {/* Summary and Transcript */}
                  <div className="space-y-4" data-oid="z-3f82c">
                    <div data-oid="b6nvr:o">
                      <h4
                        className={`text-sm font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="e-e8j89"
                      >
                        AI Summary
                      </h4>
                      <p
                        className={`text-sm p-3 rounded-lg border ${
                          isDarkMode
                            ? "text-gray-300 bg-gray-700 border-gray-600"
                            : "text-gray-700 bg-white border-gray-200"
                        }`}
                        data-oid="5vf-i.7"
                      >
                        {call.summary}
                      </p>
                    </div>

                    <div data-oid=":f8f7s9">
                      <h4
                        className={`text-sm font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="d:tbv7_"
                      >
                        Transcript
                      </h4>
                      <button
                        onClick={() => handleTranscriptClick(call.transcript)}
                        className={`w-full flex items-center justify-center space-x-2 p-3 border rounded-lg transition-colors ${
                          isDarkMode
                            ? "accent-bg-700 hover:accent-bg-600 accent-border-500"
                            : "accent-bg-50 hover:accent-bg-100 accent-border-200"
                        }`}
                        data-oid="transcript-btn"
                      >
                        <MessageSquare className={`w-4 h-4 ${isDarkMode ? "accent-text-300" : "accent-text-600"}`} />
                        <span className={`text-sm font-medium ${isDarkMode ? "accent-text-200" : "accent-text-700"}`}>
                          View Full Transcript
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Call Details */}
                  <div className="space-y-4" data-oid="1t94snr">
                    <div data-oid="mc5w8v5">
                      <h4
                        className={`text-sm font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="j:nfceu"
                      >
                        Call Type
                      </h4>
                      <div className={`p-3 rounded-lg border ${
                        isDarkMode
                          ? "bg-gray-700 border-gray-600"
                          : "bg-white border-gray-200"
                      }`}>
                        <span className={`text-sm capitalize ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                          {call.type.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                      </div>
                    </div>

                    <div data-oid="cf3y99:">
                      <h4
                        className={`text-sm font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid=".ca0r.g"
                      >
                        Started At
                      </h4>
                      <div className={`p-3 rounded-lg border ${
                        isDarkMode
                          ? "bg-gray-700 border-gray-600"
                          : "bg-white border-gray-200"
                      }`}>
                        <span className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                          {formatDateTime(call.startedAt || call.callDateTime)}
                        </span>
                      </div>
                    </div>

                    <div data-oid="success-eval">
                      <h4
                        className={`text-sm font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="success-title"
                      >
                        Success Evaluation
                      </h4>
                      <div className={`p-3 rounded-lg border ${
                        isDarkMode
                          ? "bg-gray-700 border-gray-600"
                          : "bg-white border-gray-200"
                      }`}>
                        <span className={`text-sm font-medium ${call.successEvaluation === 'true' ? 'text-green-600' : call.successEvaluation === 'false' ? 'text-red-600' : isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                          {call.successEvaluation === 'true' ? 'Successful' : call.successEvaluation === 'false' ? 'Unsuccessful' : 'Unknown'}
                        </span>
                      </div>
                    </div>

                    <div data-oid="call-status">
                      <h4
                        className={`text-sm font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
                        data-oid="status-title"
                      >
                        Status
                      </h4>
                      <div className={`p-3 rounded-lg border ${
                        isDarkMode
                          ? "bg-gray-700 border-gray-600"
                          : "bg-white border-gray-200"
                      }`}>
                        <span className={`text-sm font-medium capitalize ${
                          call.status === 'completed' ? 'text-green-600' :
                          call.status === 'failed' || call.status === 'error' ? 'text-red-600' :
                          call.status === 'in-progress' || call.status === 'ringing' ? 'text-blue-600' :
                          isDarkMode ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {call.status === 'unknown' ? 'Unknown' : (call.status || 'Unknown').replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audio Player (when mini player is shown) */}
                {showMiniPlayer === call.id && (
                  <div
                    className={`mt-6 p-4 rounded-lg border ${
                      isDarkMode
                        ? "accent-bg-700 accent-border-500"
                        : "accent-bg-50 accent-border-200"
                    }`}
                    data-oid="a1hdio3"
                  >
                    <div
                      className="flex items-center space-x-4"
                      data-oid="al:z61p"
                    >
                      <button
                        onClick={() => playingCall === call.id ? handleMiniPlayerPause(call.id) : handleMiniPlayerPlay(call.id)}
                        className="p-2 accent-bg-600 text-white rounded-lg hover:accent-bg-700 transition-colors"
                        title={playingCall === call.id ? "Pause" : "Play"}
                        data-oid=":038m2b"
                        disabled={isAudioLoading}
                      >
                        {isAudioLoading ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : playingCall === call.id ? (
                          <Pause className="w-4 h-4" data-oid="tmbwco-" />
                        ) : (
                          <Play className="w-4 h-4" data-oid="play-icon" />
                        )}
                      </button>
                      <div className="flex-1" data-oid="7i:zp8m">
                        <div
                          className="w-full accent-bg-200 rounded-full h-2 cursor-pointer"
                          data-oid="z4f_n-a"
                          onClick={handleProgressClick}
                        >
                          <div
                            className="accent-bg-600 h-2 rounded-full transition-all duration-100"
                            data-progress={audioProgress}
                            data-oid="p_xrwf1"
                          ></div>
                        </div>
                        <div
                          className="flex justify-between text-xs accent-text-600 mt-1"
                          data-oid="esu:-uy"
                        >
                          <span data-oid="ujywx17">{formatTime(audioCurrentTime)}</span>
                          <span data-oid="dx:8jfc">{formatTime(audioDuration)}</span>
                        </div>
                      </div>
                      <span
                        className="text-sm accent-text-700"
                        data-oid="eu9-2no"
                      >
                        {isAudioLoading ? 'Loading...' : playingCall === call.id ? 'Playing...' : 'Paused'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredCalls.length === 0 && (
          <div className="text-center py-12" data-oid="awpfl6t">
            <Phone
              className="w-16 h-16 text-gray-400 mx-auto mb-4"
              data-oid="2hkr6t2"
            />
            <h3
              className={`text-lg font-medium mb-2 ${isDarkMode ? "text-white" : "text-gray-900"}`}
              data-oid=":hvdhvp"
            >
              No calls found
            </h3>
            <p className={`mb-4 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`} data-oid="9zyuaxf">
              Try adjusting your search or filter criteria.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSentimentFilter("all");
              }}
              className="px-4 py-2 accent-bg-600 text-white rounded-lg hover:accent-bg-700 transition-colors"
              data-oid="-p507mv"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Transcript Modal */}
      {showTranscriptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`rounded-xl shadow-xl max-w-4xl w-full max-h-[80vh] overflow-hidden ${
            isDarkMode ? "bg-gray-800" : "bg-white"
          }`}>
            <div className={`flex items-center justify-between p-6 border-b ${
              isDarkMode ? "border-gray-700" : "border-gray-200"
            }`}>
              <h3 className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}>
                Call Transcript
              </h3>
              <button
                onClick={() => setShowTranscriptModal(false)}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode ? "hover:bg-gray-700" : "hover:bg-gray-100"
                }`}
                title="Close transcript"
              >
                <X className={`w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="space-y-4">
                {modalTranscript.split('\n').filter(line => line.trim()).map((line, index) => {
                  const isAI = line.startsWith('AI:');
                  const isUser = line.startsWith('User:');
                  
                  if (!isAI && !isUser) return null;
                  
                  const messageText = line.replace(/^(AI:|User:)\s*/, '');
                  
                  return (
                    <div
                      key={index}
                      className={`flex ${isUser ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          isUser
                            ? isDarkMode
                              ? "bg-gray-700 text-gray-200"
                              : "bg-gray-100 text-gray-900"
                            : "accent-bg-500 text-white"
                        }`}
                      >
                        <p className="text-sm break-words overflow-wrap-anywhere">
                          {messageText}
                        </p>
                        <p
                          className={`text-xs mt-1 ${
                            isUser
                              ? isDarkMode
                                ? "text-gray-500"
                                : "text-gray-500"
                              : isDarkMode
                                ? "text-purple-200"
                                : "text-purple-100"
                          }`}
                        >
                          {isUser ? 'Customer' : 'AI Agent'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={`p-6 border-t ${
              isDarkMode
                ? "border-gray-700 bg-gray-700"
                : "border-gray-200 bg-gray-50"
            }`}>
              <button
                onClick={() => setShowTranscriptModal(false)}
                className="w-full px-4 py-2 accent-bg-600 text-white rounded-lg hover:accent-bg-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleAudioTimeUpdate}
        onLoadedMetadata={handleAudioLoadedMetadata}
        onEnded={handleAudioEnded}
        preload="metadata"
      />
      </div>
    </div>
  );
}

export default function VoiceCallsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VoiceCallsContent />
    </Suspense>
  );
}
