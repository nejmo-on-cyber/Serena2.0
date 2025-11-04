# Serena Dashboard VPS Production Setup Guide - Cloudflare Tunnels

## 🎯 Overview
This guide will help you deploy your Serena Dashboard to production using **Cloudflare Tunnels** - a free, professional, and reliable solution for exposing your dashboard to the internet with your custom domain `serenadashboard.com`.

## ✅ Benefits of Cloudflare Tunnels
- **Completely FREE** - No monthly costs like ngrok
- **No browser warnings** - Professional appearance
- **Better performance** - Cloudflare's global CDN network
- **Built-in security** - DDoS protection, automatic SSL/TLS
- **Custom domain support** - Direct integration with serenadashboard.com
- **Analytics & monitoring** - Built-in dashboard and logs
- **More reliable** - Enterprise-grade infrastructure

## 📋 Prerequisites on VPS
- Node.js and npm installed
- Python 3.x installed
- Git installed
- Cloudflare account (free)
- Your domain `serenadashboard.com` added to Cloudflare

## 🌐 Step 1: Setup Domain in Cloudflare

### **Add Domain to Cloudflare**
1. Go to https://cloudflare.com and sign up/login
2. Click "Add a Site" and enter `serenadashboard.com`
3. Choose the **Free plan**
4. Cloudflare will scan your existing DNS records
5. Update your domain's nameservers at your registrar to:
   ```
   ns1.cloudflare.com
   ns2.cloudflare.com
   ```
6. Wait for DNS propagation (5-60 minutes)

## 🔧 Step 2: Install Cloudflared on Your VPS

### **Option A: Using Package Manager (Recommended)**
```bash
# Ubuntu/Debian
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb

# Or using snap
sudo snap install cloudflared

# CentOS/RHEL/Fedora
sudo rpm -i https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-x86_64.rpm
```

### **Option B: Direct Download**
```bash
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
chmod +x cloudflared-linux-amd64
sudo mv cloudflared-linux-amd64 /usr/local/bin/cloudflared
```

## 🔑 Step 3: Authenticate with Cloudflare
```bash
cloudflared tunnel login
```
This will open a browser window to authenticate. Choose your domain `serenadashboard.com`.

## 🚇 Step 4: Create and Configure Tunnel

### **Create the Tunnel**
```bash
cloudflared tunnel create serena-dashboard
```
This creates a tunnel and saves credentials to `~/.cloudflared/`

### **Create Configuration File**
```bash
mkdir -p ~/.cloudflared
```

Copy the provided `cloudflare-tunnel.yml` to `~/.cloudflared/config.yml`:
```bash
cp cloudflare-tunnel.yml ~/.cloudflared/config.yml
```

Or create it manually:
```yaml
tunnel: serena-dashboard
credentials-file: ~/.cloudflared/serena-dashboard.json

ingress:
  - hostname: serenadashboard.com
    service: http://localhost:3000
  - hostname: www.serenadashboard.com
    service: http://localhost:3000
  - service: http_status:404
```

### **Add DNS Records**
```bash
cloudflared tunnel route dns serena-dashboard serenadashboard.com
cloudflared tunnel route dns serena-dashboard www.serenadashboard.com
```

## 📦 Step 5: Setup Your Dashboard

### **Clone and Setup Project**
```bash
# Clone your repository
git clone https://github.com/nejmo-on-cyber/DashboardSerena.git
cd DashboardSerena

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install backend dependencies
cd backend
pip install -r requirements.txt
cd ..
```

## 🚀 Step 6: Start Services

### **Option A: Using Screen (Recommended for VPS)**
```bash
# Start backend in background
screen -S backend -d -m bash -c "cd backend && python server.py"

# Start frontend in background  
screen -S frontend -d -m bash -c "cd frontend && npm run build && npm start"

# Start Cloudflare tunnel in background
screen -S tunnel -d -m bash -c "cloudflared tunnel run serena-dashboard"
```

### **Option B: Manual startup (3 separate terminals)**
```bash
# Terminal 1: Start Backend
cd backend
python server.py

# Terminal 2: Start Frontend (in a new terminal)
cd frontend
npm run build
npm start

# Terminal 3: Start Cloudflare Tunnel (in a new terminal)
cloudflared tunnel run serena-dashboard
```

### **Option C: Install as System Service (Production)**
```bash
# Install cloudflared as a system service
sudo cloudflared service install
sudo systemctl start cloudflared
sudo systemctl enable cloudflared
```

## ✅ Step 7: Verify Setup

### **Check Services are Running**
```bash
# List running screens
screen -ls

# Check if services respond
curl http://localhost:3000
curl http://localhost:8001/api/voice-calls

# Check tunnel status
cloudflared tunnel info serena-dashboard
```

### **Test Your Domain**
```bash
# Should return your dashboard
curl https://serenadashboard.com

# Or visit in browser:
# https://serenadashboard.com
```

## 🔧 Management Commands

### **View Logs**
```bash
screen -r backend    # Backend logs (Ctrl+A then D to detach)
screen -r frontend   # Frontend logs
screen -r tunnel     # Cloudflare tunnel logs
```

### **Stop Services**
```bash
screen -S backend -X quit
screen -S frontend -X quit
screen -S tunnel -X quit

# Or if using system service:
sudo systemctl stop cloudflared
```

### **Restart Services**
```bash
# Stop all first, then restart
screen -S backend -d -m bash -c "cd backend && python server.py"
screen -S frontend -d -m bash -c "cd frontend && npm run build && npm start"
screen -S tunnel -d -m bash -c "cloudflared tunnel run serena-dashboard"
```

## 📊 Your URLs After Setup

- **Production**: https://serenadashboard.com
- **www subdomain**: https://www.serenadashboard.com
- **Cloudflare Dashboard**: https://dash.cloudflare.com
- **Backend** (internal only): http://localhost:8001

## 🏗️ Architecture Overview

```
Internet → Cloudflare CDN → Cloudflare Tunnel → Your VPS → Frontend (port 3000) → Backend (port 8001)
```

- **Cloudflare Tunnels** handle all external traffic
- Frontend exposed via tunnel with automatic SSL
- Backend communicates internally only
- CORS configured for production domain
- No browser warnings or security issues

## 🛠️ Troubleshooting

### **Common Issues**

**Issue:** "Tunnel not found"
**Solution:** Make sure you created the tunnel: `cloudflared tunnel create serena-dashboard`

**Issue:** "DNS not resolving"
**Solution:** Check nameservers are updated and wait for propagation

**Issue:** "Service not accessible"
**Solution:** Verify your services are running on the correct ports (3000 for frontend, 8001 for backend)

**Issue:** "Configuration file not found"
**Solution:** Ensure `~/.cloudflared/config.yml` exists and has correct tunnel name

### **Useful Commands**
```bash
# List all tunnels
cloudflared tunnel list

# Delete a tunnel (if needed)
cloudflared tunnel delete serena-dashboard

# Check tunnel routes
cloudflared tunnel route dns

# View tunnel logs
journalctl -u cloudflared -f
```

## 🎉 Success!

Once everything is set up, your Serena Dashboard will be accessible at:
- **https://serenadashboard.com** (primary)
- **https://www.serenadashboard.com** (www redirect)

The setup includes:
- ✅ **Free hosting** with Cloudflare Tunnels
- ✅ **Automatic SSL/HTTPS** certificates
- ✅ **Custom domain** integration
- ✅ **Professional appearance** - no warnings
- ✅ **Global CDN** performance
- ✅ **DDoS protection** built-in
- ✅ **Background process** management
- ✅ **Enterprise-grade** reliability

## 📚 Additional Files

- `cloudflare-tunnel.yml` - Tunnel configuration template
- `QUICK_COMMANDS.txt` - Copy-paste commands for quick setup
- `DEPLOYMENT_OPTIONS.md` - Comparison of deployment methods
- `start-production.sh` - Automated startup script (can be modified for Cloudflare)

Your dashboard is now running on professional infrastructure completely free!