#!/usr/bin/env bash

set -euo pipefail

echo ""
echo "  OneTok Business OS — Local Setup"
echo "  ================================="
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
  echo "Error: Docker is not installed."
  echo "Install Docker: https://docs.docker.com/get-docker/"
  exit 1
fi

# Check Bun
if ! command -v bun &> /dev/null; then
  echo "Error: Bun is not installed."
  echo "Install Bun: https://bun.sh"
  exit 1
fi

# Start PostgreSQL
echo "1. Starting PostgreSQL..."
docker compose up -d
echo "   Waiting for PostgreSQL to be ready..."

# Wait for health check
for i in $(seq 1 30); do
  if docker compose exec postgres pg_isready -U onetok > /dev/null 2>&1; then
    echo "   PostgreSQL is ready."
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "   Error: PostgreSQL failed to start."
    exit 1
  fi
  sleep 1
done

# Copy .env.example to .env if not exists
if [ ! -f .env ]; then
  echo ""
  echo "2. Creating .env from .env.example..."
  cp .env.example .env
  echo "   Done."
else
  echo ""
  echo "2. .env already exists, skipping."
fi

# Install dependencies
echo ""
echo "3. Installing dependencies..."
bun install

# Apply database migrations
echo ""
echo "4. Applying database migrations..."
cd packages/db
bun run db:migrate
cd ../..

echo ""
echo "  Setup complete!"
echo ""
echo "  Start the API:     bun run dev"
echo "  Start the web app: cd apps/web && bun run dev"
echo ""
echo "  PostgreSQL is running on localhost:5433"
echo "  Default credentials: onetok / onetok_dev / onetok"
echo ""
