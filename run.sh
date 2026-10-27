#!/usr/bin/env bash

# AegisFinance AI System Unified Runner
set -e

# Resolve repository root directory (handles spaces in path)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo "=========================================================="
echo " Starting AegisFinance 3-Agent Financial Planning System"
echo "=========================================================="

# 1. Clean up any stale processes on ports 8001 and 5173
echo "Checking and freeing ports 8001 and 5173..."
lsof -ti:8001 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true

# 2. Trap SIGINT and SIGTERM to kill background jobs cleanly
cleanup() {
    echo ""
    echo "Stopping AegisFinance servers..."
    kill "$BACKEND_PID" 2>/dev/null || true
    lsof -ti:8001 | xargs kill -9 2>/dev/null || true
    lsof -ti:5173 | xargs kill -9 2>/dev/null || true
    echo "Shutdown complete."
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Detect python interpreter with uvicorn installed
if [ -x "/opt/anaconda3/bin/python" ]; then
    PYTHON_CMD="/opt/anaconda3/bin/python"
elif command -v python &>/dev/null && python -m uvicorn --version &>/dev/null; then
    PYTHON_CMD="python"
else
    PYTHON_CMD="python3"
fi

# 3. Start Backend
echo "Starting FastAPI Backend (Agent 1, Agent 2, Agent 3) on http://127.0.0.1:8001..."
cd "$SCRIPT_DIR/backend"
"$PYTHON_CMD" -m uvicorn app.main:app --host 127.0.0.1 --port 8001 &
BACKEND_PID=$!

# Wait 2 seconds for backend to initialize
sleep 2

# 4. Start Frontend
echo "Starting Vite React Frontend on http://127.0.0.1:5173..."
cd "$SCRIPT_DIR/frontend"
npm run dev -- --host 127.0.0.1 --port 5173
