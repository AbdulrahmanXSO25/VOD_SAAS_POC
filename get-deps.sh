#!/usr/bin/env bash

# Exit immediately if a command exits with a non-zero status
set -e

# Colors
GREEN="\033[0;32m"
YELLOW="\033[1;33m"
NC="\033[0m" # No Color

# Build backend dependencies
echo -e "${YELLOW}Installing Go dependencies...${NC}"
cd backend
if [ -f "go.mod" ]; then
    go mod tidy
    go mod download
else
    echo "⚠️  No go.mod found in backend/, skipping Go deps."
fi
cd ..

# Build frontend dependencies
echo -e "${YELLOW}Installing NPM dependencies...${NC}"
cd frontend
if [ -f "package.json" ]; then
    npm install
else
    echo "⚠️  No package.json found in frontend/, skipping NPM install."
fi
cd ..

echo -e "${GREEN}✅ Build complete! Backend and frontend dependencies installed.${NC}"
