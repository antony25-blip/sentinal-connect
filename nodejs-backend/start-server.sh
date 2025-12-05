#!/bin/bash

echo "🔍 Checking for processes on port 5000..."

# Kill any process using port 5000
PID=$(lsof -ti:5000)
if [ ! -z "$PID" ]; then
    echo "⚠️  Found process $PID using port 5000. Killing it..."
    kill -9 $PID
    sleep 2
    echo "✅ Process killed successfully"
else
    echo "✅ Port 5000 is free"
fi

# Verify port is free
if lsof -ti:5000 > /dev/null 2>&1; then
    echo "❌ Port 5000 is still in use. Trying force kill..."
    pkill -f "node server.js"
    sleep 2
fi

echo "🚀 Starting Node.js server..."
node server.js
