#!/bin/bash
# Audio DSP Playground - Local Development Server

echo "🎵 Starting Audio DSP Playground..."
echo "📡 Starting HTTP server on http://localhost:8080"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start Python HTTP server
python3 -m http.server 8080
