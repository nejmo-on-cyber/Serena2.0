# Serena Dashboard Architecture & ngrok Setup

## Current Architecture
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   User Browser  │    │   ngrok Tunnel   │    │   Your VPS      │
│                 │    │                  │    │                 │
│ serenadashboard │───▶│ fluent-gently-   │───▶│ Frontend :3000  │
│ .com            │    │ tortoise.ngrok-  │    │ Backend  :8001  │
│                 │    │ free.app         │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Single ngrok Tunnel Setup (Recommended)

### Why Single Tunnel is Better:
1. **Simpler Setup**: Only one ngrok process to manage
2. **Cost Effective**: Free tier allows one tunnel
3. **Easier SSL**: One certificate to manage
4. **Less Complexity**: Fewer moving parts

### How it Works:
- **Frontend (Next.js)**: Runs on port 3000
- **Backend (FastAPI)**: Runs on port 8001  
- **ngrok**: Tunnels port 3000 to the internet
- **API Calls**: Frontend makes calls to `localhost:8001` (internal VPS communication)

## Configuration Options

### Option 1: Single Tunnel (Recommended for Free Tier)
```bash
# Only tunnel the frontend
ngrok http 3000 --url=fluent-gently-tortoise.ngrok-free.app --request-header-add="ngrok-skip-browser-warning:true"
```

**Pros:**
- Simple setup
- Works with free ngrok
- Frontend and backend communicate internally
- Only one URL to manage

**Cons:**
- Backend API not directly accessible from outside (usually not needed)

### Option 2: Dual Tunnel (If you upgrade to ngrok Pro)
```bash
# Frontend tunnel
ngrok http 3000 --url=fluent-gently-tortoise.ngrok-free.app

# Backend tunnel (requires paid plan)
ngrok http 8001 --subdomain=serena-api
```

**Pros:**
- Direct API access from external services
- Better for webhooks from external services
- More scalable architecture

**Cons:**
- Requires paid ngrok plan
- More complex setup
- Two URLs to manage

## Recommended Setup for Your Use Case

Since you're using the free tier, go with **Option 1 (Single Tunnel)**:

### VPS Commands:
```bash
# Terminal 1: Start Backend (internal only)
cd backend && python server.py

# Terminal 2: Start Frontend
cd frontend && npm start

# Terminal 3: Start ngrok (only frontend)
ngrok http 3000 --url=fluent-gently-tortoise.ngrok-free.app --request-header-add="ngrok-skip-browser-warning:true"
```

### How API Calls Work:
1. User visits `https://serenadashboard.com` → ngrok → Frontend (port 3000)
2. Frontend makes API call to `/api/voice-calls` → Next.js API route OR direct to `localhost:8001`
3. Backend responds internally
4. Frontend displays data to user

## Next.js API Routes vs FastAPI Backend

You have two options for API handling:

### Option A: Use FastAPI Backend (Current Setup)
- Frontend calls `http://localhost:8001/api/*` 
- FastAPI handles all API logic
- More separation of concerns

### Option B: Use Next.js API Routes
- Frontend calls `/api/*` (Next.js built-in API routes)
- Next.js API routes proxy to FastAPI or handle directly
- Simpler deployment

## Recommendation

**Stick with your current setup (Option A + Single Tunnel)** because:
1. Your FastAPI backend is already well-developed
2. Single ngrok tunnel is sufficient
3. Internal communication between frontend/backend is fast
4. Easier to manage with free ngrok tier

The frontend will be accessible at your domain, and it will communicate with the backend internally on the VPS.