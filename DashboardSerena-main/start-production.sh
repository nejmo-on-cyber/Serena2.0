#!/bin/bash

# Serena Dashboard Production Startup Script with Cloudflare Tunnels
# This script starts the backend, frontend, and Cloudflare tunnel

echo "🚀 Starting Serena Dashboard Production Environment with Cloudflare Tunnels..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to cleanup processes on exit
cleanup() {
    echo -e "\n${YELLOW}Shutting down services...${NC}"
    if [ ! -z "$BACKEND_PID" ]; then
        echo "Stopping backend (PID: $BACKEND_PID)"
        kill $BACKEND_PID 2>/dev/null
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        echo "Stopping frontend (PID: $FRONTEND_PID)"
        kill $FRONTEND_PID 2>/dev/null
    fi
    if [ ! -z "$TUNNEL_PID" ]; then
        echo "Stopping Cloudflare tunnel (PID: $TUNNEL_PID)"
        kill $TUNNEL_PID 2>/dev/null
    fi
    echo -e "${GREEN}All services stopped.${NC}"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Check if required directories exist
if [ ! -d "backend" ]; then
    echo -e "${RED}Error: backend directory not found${NC}"
    exit 1
fi

if [ ! -d "frontend" ]; then
    echo -e "${RED}Error: frontend directory not found${NC}"
    exit 1
fi

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo -e "${RED}Error: cloudflared is not installed${NC}"
    echo -e "${YELLOW}Please install cloudflared first:${NC}"
    echo "curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb"
    echo "sudo dpkg -i cloudflared.deb"
    exit 1
fi

# Check if tunnel exists
if ! cloudflared tunnel info serena-dashboard &> /dev/null; then
    echo -e "${RED}Error: Cloudflare tunnel 'serena-dashboard' not found${NC}"
    echo -e "${YELLOW}Please create the tunnel first:${NC}"
    echo "cloudflared tunnel create serena-dashboard"
    exit 1
fi

# Start Backend Server
echo -e "${BLUE}Starting backend server on port 8001...${NC}"
cd backend
python server.py &
BACKEND_PID=$!
cd ..

# Wait a moment for backend to start
sleep 3

# Start Frontend Server
echo -e "${BLUE}Starting frontend server on port 3000...${NC}"
cd frontend
npm run build
npm start &
FRONTEND_PID=$!
cd ..

# Wait a moment for frontend to start
sleep 5

# Start Cloudflare Tunnel
echo -e "${BLUE}Starting Cloudflare tunnel...${NC}"
cloudflared tunnel run serena-dashboard &
TUNNEL_PID=$!

# Display process information
echo -e "\n${GREEN}✅ All services started successfully!${NC}"
echo -e "${YELLOW}Process Information:${NC}"
echo -e "Backend PID: ${BACKEND_PID} (internal port 8001)"
echo -e "Frontend PID: ${FRONTEND_PID} (port 3000)"
echo -e "Cloudflare Tunnel PID: ${TUNNEL_PID}"

echo -e "\n${GREEN}🌐 Your dashboard will be available at:${NC}"
echo -e "${BLUE}Production URL: https://serenadashboard.com${NC}"
echo -e "${BLUE}www URL: https://www.serenadashboard.com${NC}"
echo -e "${BLUE}Cloudflare Dashboard: https://dash.cloudflare.com${NC}"
echo -e "${YELLOW}Backend API: http://localhost:8001 (internal only)${NC}"

echo -e "\n${GREEN}🎉 Benefits of Cloudflare Tunnels:${NC}"
echo -e "${BLUE}✅ Completely FREE - No monthly costs${NC}"
echo -e "${BLUE}✅ No browser warnings - Professional appearance${NC}"
echo -e "${BLUE}✅ Global CDN - Better performance worldwide${NC}"
echo -e "${BLUE}✅ Automatic SSL - HTTPS certificates included${NC}"
echo -e "${BLUE}✅ DDoS protection - Enterprise-grade security${NC}"

echo -e "\n${YELLOW}Press Ctrl+C to stop all services${NC}"

# Wait for any process to exit
wait