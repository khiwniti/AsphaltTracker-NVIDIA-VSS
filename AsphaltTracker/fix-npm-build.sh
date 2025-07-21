#!/bin/bash
# Fix for npm workspace conflicts in remote builds

echo "🔧 Fixing npm workspace conflicts..."

# Clear npm cache
npm cache clean --force

# Install dependencies with workspace fix
echo "📦 Installing dependencies with --no-workspaces flag..."
npm install --no-workspaces

# Build the application
echo "🏗️ Building AsphaltTracker Enterprise Logistics Platform..."
npm run build:all

echo "✅ Build completed successfully!"
echo "🚀 Ready to start with: NODE_ENV=production node dist/index.js"
