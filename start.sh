#!/usr/bin/env bash

# Exit if any command fails
set -e

# Colors for logs
GREEN="\033[0;32m"
YELLOW="\033[1;33m"
NC="\033[0m" # No Color

echo -e "${GREEN}Starting VOD_SAAS_POC...${NC}"

# Start backend
echo -e "${YELLOW}Starting backend...${NC}"
cd backend
go run main.go > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# Start frontend
echo -e "${YELLOW}Starting frontend...${NC}"
cd frontend
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

echo -e "${GREEN}Backend (PID: $BACKEND_PID) and Frontend (PID: $FRONTEND_PID) are running.${NC}"
echo "Logs:"
echo "  Backend:  tail -f backend.log"
echo "  Frontend: tail -f frontend.log"

# Keep script running and handle Ctrl+C gracefully
trap "echo -e '\n${YELLOW}Stopping services...${NC}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT

# Wait indefinitely
wait
