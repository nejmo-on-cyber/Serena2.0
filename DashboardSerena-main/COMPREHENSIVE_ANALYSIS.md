# Serena Dashboard - Comprehensive Analysis & Setup Guide

## 🏗️ Architecture Overview

The Serena Dashboard is a sophisticated AI-powered WhatsApp assistant designed for clinics and salons. It consists of three main components working together:

```mermaid
graph TB
    subgraph "Frontend (Next.js)"
        A[Dashboard UI]
        B[Conversations Page]
        C[Client Management]
        D[Analytics]
        E[Booking Admin]
        F[Employee Management]
    end
    
    subgraph "Backend (FastAPI)"
        G[API Server]
        H[Airtable Integration]
        I[WhatsApp Integration]
        J[Real-time Events]
    end
    
    subgraph "External Services"
        K[Airtable Database]
        L[Wassenger/WhatsApp API]
        M[Pusher Real-time]
        N[OpenAI API]
    end
    
    A --> G
    B --> G
    C --> G
    D --> G
    E --> G
    F --> G
    
    G --> H
    G --> I
    G --> J
    
    H --> K
    I --> L
    J --> M
    G --> N
```

## 📁 Project Structure Analysis

### Frontend Structure (`/frontend/`)
```
frontend/
├── src/
│   ├── app/                    # Next.js 13+ App Router
│   │   ├── page.tsx           # Main dashboard
│   │   ├── layout.tsx         # Root layout
│   │   ├── globals.css        # Global styles
│   │   ├── analytics/         # Analytics page
│   │   ├── booking-admin/     # Booking management
│   │   ├── calendar/          # Calendar view
│   │   ├── clients/           # Client management
│   │   ├── conversations/     # WhatsApp conversations
│   │   ├── employees/         # Employee management
│   │   ├── promotions/        # Promotions management
│   │   ├── revenue/           # Revenue tracking
│   │   ├── services/          # Services management
│   │   └── voice-calls/       # Voice call analytics
│   └── components/            # Reusable components
│       ├── Sidebar.tsx        # Navigation sidebar
│       ├── KPICard.tsx        # Key performance indicators
│       ├── ConversationCard.tsx
│       ├── AvailabilitySlot.tsx
│       ├── VoiceCallCard.tsx
│       ├── DashboardLayout.tsx
│       └── EmployeeManagement.tsx
├── package.json               # Dependencies & scripts
├── next.config.ts            # Next.js configuration
├── tailwind.config.ts        # Tailwind CSS config
└── tsconfig.json             # TypeScript config
```

### Backend Structure (`/backend/`)
```
backend/
├── server.py                 # FastAPI main server
├── requirements.txt          # Python dependencies
└── .env                     # Environment variables
```

## 🔧 Technology Stack

### Frontend Technologies
- **Next.js 15.3.5** - React framework with App Router
- **React 19.0.0** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling framework
- **Lucide React** - Icon library
- **Airtable JS** - Database integration
- **Pusher JS** - Real-time communication

### Backend Technologies
- **FastAPI 0.104.1** - Python web framework
- **Uvicorn 0.24.0** - ASGI server
- **Pydantic 2.5.0** - Data validation
- **Airtable Python Wrapper** - Database operations
- **Pusher 3.3.2** - Real-time events
- **Python-dotenv** - Environment management

### External Integrations
- **Airtable** - Database for clients, appointments, services
- **Wassenger API** - WhatsApp Business integration
- **Pusher** - Real-time messaging
- **OpenAI API** - AI-powered features (optional)

## 🎯 Dashboard Functionality

### Core Features

1. **Dashboard Overview**
   - KPI cards (weekly/monthly bookings, revenue, no-show rates)
   - Live WhatsApp conversations preview
   - Availability management
   - Client rebooking suggestions
   - Voice call summaries

2. **WhatsApp Conversations**
   - Real-time message display
   - Send/receive messages
   - Conversation filtering and search
   - Client tagging (VIP, Regular, New Client)
   - Group chat support

3. **Client Management**
   - Client database with contact info
   - Visit history and preferences
   - Spending analytics
   - Rebooking suggestions

4. **Booking Administration**
   - Appointment scheduling
   - Staff availability management
   - Service assignment
   - Status tracking (scheduled, completed, cancelled, no-show)

5. **Employee Management**
   - Staff profiles and contact info
   - Expertise and service assignments
   - Availability scheduling
   - Performance tracking

6. **Analytics & Revenue**
   - Revenue tracking and trends
   - Service performance metrics
   - Client behavior analysis
   - Promotional campaign effectiveness

7. **Services Management**
   - Service catalog with pricing
   - Duration and category management
   - Staff-service assignments

## 🔗 Integration Points & Data Flow

### 1. Frontend ↔ Backend Communication

**API Endpoints:**
```
GET  /api/health              # Health check
GET  /api/records             # Get appointments
POST /api/records             # Create appointment
PUT  /api/records/{id}        # Update appointment
DELETE /api/records/{id}      # Delete appointment

GET  /api/clients             # Get clients list
GET  /api/services            # Get services list
GET  /api/employees           # Get employees list

POST /api/appointments        # Create appointment
PUT  /api/appointments/{id}   # Update appointment
DELETE /api/appointments/{id} # Delete appointment

POST /api/employees           # Create employee
PUT  /api/employees/{id}      # Update employee
DELETE /api/employees/{id}    # Delete employee

GET  /api/conversations       # Get WhatsApp conversations
POST /api/send-message        # Send WhatsApp message
POST /api/webhook/wassenger   # Webhook for incoming messages

GET  /api/analytics           # Get analytics data
GET  /api/services-with-duration # Get services with pricing
GET  /api/therapists-by-service/{service} # Get available therapists
```

### 2. Airtable Integration Architecture

**Database Tables Structure:**
```
Airtable Base
├── Clients Table
│   ├── Client Name (text)
│   ├── Email (email)
│   ├── Phone (phone)
│   ├── Last Visit (date)
│   └── Total Spent (currency)
├── Appointments Table (Main Table)
│   ├── Appointment ID (text)
│   ├── Client Name (link to Clients)
│   ├── Services (link to Services)
│   ├── Stylist (link to Employees)
│   ├── Appointment Date (date)
│   ├── Appointment Time (text)
│   ├── Total Price (currency)
│   └── Appointment Status (select)
├── Services Table
│   ├── Service Name (text)
│   ├── Duration (number)
│   ├── Price (currency)
│   └── Category (select)
└── Employees Table
    ├── Full Name (text)
    ├── Email (email)
    ├── Contact Number (phone)
    ├── Expertise (multiple select)
    └── Availability Days (multiple select)
```

**Data Flow:**
```mermaid
graph LR
    A[Frontend Request] --> B[FastAPI Backend]
    B --> C[Airtable Python Wrapper]
    C --> D[Airtable API]
    D --> E[Airtable Database]
    E --> D
    D --> C
    C --> B
    B --> A
```

### 3. WhatsApp Integration (Wassenger)

**Message Flow:**
```mermaid
sequenceDiagram
    participant C as Client (WhatsApp)
    participant W as Wassenger API
    participant B as Backend (FastAPI)
    participant P as Pusher
    participant F as Frontend

    C->>W: Send Message
    W->>B: Webhook POST /api/webhook/wassenger
    B->>P: Trigger 'new-message' event
    P->>F: Real-time message update
    F->>F: Update conversation UI
    
    F->>B: Send Reply POST /api/send-message
    B->>W: Send message via API
    W->>C: Deliver message
```

**Configuration:**
- Wassenger API Key required
- Webhook URL: `{your-backend-url}/api/webhook/wassenger`
- Real-time updates via Pusher

### 4. Real-time Communication (Pusher)

**Event System:**
```javascript
// Frontend subscription
const pusher = new Pusher('f1f929da8fd632930b80', {
  cluster: 'ap2'
});

const channel = pusher.subscribe('my-channel');
channel.bind('new-message', (data) => {
  // Update conversation in real-time
});
```

**Backend event triggering:**
```python
pusher_client.trigger('my-channel', 'new-message', {
    'phone': phone_number,
    'message': message_text,
    'sender': 'client',
    'time': timestamp
})
```

## 🚀 Setup Instructions

### Prerequisites

1. **Node.js** (v18 or higher)
2. **Python** (v3.8 or higher)
3. **npm/yarn/pnpm** package manager
4. **Airtable Account** with API access
5. **Wassenger Account** (for WhatsApp integration)
6. **Pusher Account** (for real-time features)

### 1. Environment Configuration

#### Backend Environment (`.env` in `/backend/`)
```env
# Airtable Configuration
AIRTABLE_API_KEY=your_airtable_api_key_here
AIRTABLE_BASE_ID=your_airtable_base_id_here
TABLE_NAME=Table 1

# WhatsApp Integration (Wassenger)
WASSENGER_API_KEY=your_wassenger_api_key_here
WASSENGER_BASE_URL=https://api.wassenger.com/v1

# Pusher Configuration
PUSHER_APP_ID=2017288
PUSHER_APP_KEY=f1f929da8fd632930b80
PUSHER_SECRET=your_pusher_secret_here
PUSHER_CLUSTER=ap2

# OpenAI Configuration (Optional)
OPENAI_API_KEY=your_openai_api_key_here
```

#### Frontend Environment (`.env` in `/frontend/`)
```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:8001

# Pusher Configuration (Public)
NEXT_PUBLIC_PUSHER_KEY=f1f929da8fd632930b80
NEXT_PUBLIC_PUSHER_CLUSTER=ap2
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd DashboardSerena/backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
# venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env
# Edit .env with your actual credentials

# Run the server
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

**Backend will be available at:** `http://localhost:8001`
**API Documentation:** `http://localhost:8001/docs`

### 3. Frontend Setup

```bash
# Navigate to frontend directory
cd DashboardSerena/frontend

# Install dependencies
npm install
# or
yarn install
# or
pnpm install

# Copy environment file
cp .env.example .env.local
# Edit .env.local with your configuration

# Run development server
npm run dev
# or
yarn dev
# or
pnpm dev
```

**Frontend will be available at:** `http://localhost:3000`

### 4. Airtable Setup

1. **Create Airtable Base:**
   - Follow the detailed guide in `AIRTABLE_SETUP.md`
   - Create required tables: Clients, Appointments, Services, Employees
   - Set up proper field types and relationships

2. **Get API Credentials:**
   - Go to [Airtable Account](https://airtable.com/account)
   - Generate a personal access token
   - Get your Base ID from the API documentation

3. **Configure Permissions:**
   - Ensure API key has read/write access to all tables
   - Test connection using `/api/health` endpoint

### 5. WhatsApp Integration Setup

1. **Wassenger Account:**
   - Sign up at [Wassenger](https://wassenger.com)
   - Get your API key from dashboard
   - Connect your WhatsApp Business account

2. **Webhook Configuration:**
   - Set webhook URL: `{your-backend-url}/api/webhook/wassenger`
   - Enable message events
   - Test webhook delivery

### 6. Pusher Setup

1. **Create Pusher App:**
   - Sign up at [Pusher](https://pusher.com)
   - Create new app
   - Get App ID, Key, Secret, and Cluster

2. **Configure Channels:**
   - Channel name: `my-channel`
   - Event name: `new-message`
   - Enable client events if needed

## 🔧 Running the Complete System

### Development Mode

1. **Start Backend:**
   ```bash
   cd DashboardSerena/backend
   source venv/bin/activate  # or venv\Scripts\activate on Windows
   uvicorn server:app --reload --host 0.0.0.0 --port 8001
   ```

2. **Start Frontend:**
   ```bash
   cd DashboardSerena/frontend
   npm run dev
   ```

3. **Verify Integration:**
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:8001/docs`
   - Health Check: `http://localhost:8001/api/health`

### Production Deployment

#### Backend (FastAPI)
```bash
# Install production server
pip install gunicorn

# Run with Gunicorn
unicorn server:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8001
```

#### Frontend (Next.js)
```bash
# Build for production
npm run build

# Start production server
npm start
```

## 🐛 Troubleshooting Integration Issues

### Common Airtable Issues

1. **"Table not found" Error:**
   ```bash
   # Check table names in Airtable (case-sensitive)
   # Verify Base ID is correct
   # Test with: curl http://localhost:8001/api/health
   ```

2. **Field Mapping Issues:**
   ```python
   # Check field names match exactly in server.py
   # Use debug endpoint: GET /api/debug-services-field
   ```

### WhatsApp Integration Issues

1. **Webhook Not Receiving Messages:**
   ```bash
   # Verify webhook URL is accessible
   # Check Wassenger webhook logs
   # Test with: curl -X POST http://localhost:8001/api/webhook/wassenger
   ```

2. **Message Sending Failures:**
   ```bash
   # Verify Wassenger API key
   # Check phone number format (+country_code)
   # Monitor backend logs for API errors
   ```

### Real-time Issues

1. **Pusher Connection Problems:**
   ```javascript
   // Check browser console for Pusher errors
   // Verify Pusher credentials in both frontend and backend
   // Test connection: pusher.connection.state
   ```

2. **Messages Not Updating in Real-time:**
   ```bash
   # Check Pusher dashboard for event delivery
   # Verify channel and event names match
   # Monitor backend logs for Pusher trigger calls
   ```

## 📊 Key Features Breakdown

### Dashboard Overview
- **KPI Cards:** Real-time metrics from Airtable
- **Live Conversations:** WhatsApp messages via Wassenger
- **Availability Slots:** Staff scheduling from Employees table
- **Client Insights:** Rebooking suggestions based on visit history

### Conversation Management
- **Real-time Messaging:** Pusher-powered live updates
- **Message History:** Stored and retrieved via Wassenger API
- **Client Tagging:** VIP, Regular, New Client classifications
- **Search & Filter:** Find conversations by client or content

### Booking System
- **Appointment Creation:** Integrated with Airtable Appointments table
- **Staff Assignment:** Based on service expertise and availability
- **Status Tracking:** Scheduled → Completed → Cancelled flow
- **Conflict Detection:** Prevents double-booking

### Analytics Dashboard
- **Revenue Tracking:** Aggregated from appointment data
- **Service Performance:** Most popular services and pricing
- **Client Behavior:** Visit frequency and spending patterns
- **Staff Utilization:** Booking rates per employee

## 🔐 Security Considerations

1. **API Keys:** Never expose in client-side code
2. **CORS:** Configured for localhost in development
3. **Webhook Security:** Implement signature verification
4. **Rate Limiting:** Airtable has 5 requests/second limit
5. **Data Validation:** Pydantic models ensure data integrity

## 🚀 Next Steps for Enhancement

1. **Authentication:** Implement user login system
2. **Role-based Access:** Different permissions for staff/admin
3. **Mobile App:** React Native or Flutter companion
4. **AI Features:** OpenAI integration for smart responses
5. **Backup System:** Automated Airtable data backup
6. **Performance:** Implement caching for frequently accessed data

---

This comprehensive setup ensures all integration points work seamlessly together, providing a robust foundation for the Serena Dashboard's AI-powered WhatsApp assistant functionality.