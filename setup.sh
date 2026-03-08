#!/bin/bash
set -e

echo "🚀 JobFit Setup"
echo "================"
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is required. Install Docker Desktop: https://docker.com/products/docker-desktop"
    exit 1
fi

if ! docker info &> /dev/null 2>&1; then
    echo "❌ Docker is not running. Start Docker Desktop first."
    exit 1
fi

echo "✅ Docker is running"

# Check Node
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required. Install from: https://nodejs.org"
    exit 1
fi

echo "✅ Node.js $(node --version)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install
cd jobfit-app && npm install && cd ..
cd jobfit-api && npm install && cd ..

# Start Supabase
echo ""
echo "🗄️  Starting local Supabase..."
npx supabase start

# Get Supabase status
echo ""
echo "📋 Supabase status:"
npx supabase status

# Run schema
echo ""
echo "🏗️  Running database schema..."
npx supabase db reset 2>/dev/null || true

# Use psql to run the schema directly
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -f database/schema.sql

echo ""
echo "✅ Database schema applied!"

# Check for API keys
echo ""
if [ -z "$(grep -oP '(?<=ANTHROPIC_API_KEY=).+' jobfit-api/.env)" ]; then
    echo "⚠️  No ANTHROPIC_API_KEY set in jobfit-api/.env"
    echo "   The AI features won't work without at least one LLM key."
    echo "   Add your key: echo 'ANTHROPIC_API_KEY=sk-ant-...' >> jobfit-api/.env"
fi

echo ""
echo "🎉 Setup complete! Run the app with:"
echo ""
echo "   npm run dev"
echo ""
echo "   Frontend: http://localhost:5173"
echo "   API:      http://localhost:3001"
echo "   Supabase Studio: http://localhost:54323"
echo ""
