@echo off
setlocal

echo.
echo   OneTok Business OS — Local Setup
echo   =================================
echo.

REM Check Docker
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
  echo Error: Docker is not installed.
  echo Install Docker: https://docs.docker.com/get-docker/
  exit /b 1
)

REM Check Bun
where bun >nul 2>nul
if %ERRORLEVEL% neq 0 (
  echo Error: Bun is not installed.
  echo Install Bun: https://bun.sh
  exit /b 1
)

REM Start PostgreSQL
echo 1. Starting PostgreSQL...
docker compose up -d
echo    Waiting for PostgreSQL to be ready...

:wait_loop
docker compose exec postgres pg_isready -U onetok >nul 2>nul
if %ERRORLEVEL% neq 0 (
  timeout /t 1 /nobreak >nul
  goto wait_loop
)
echo    PostgreSQL is ready.

REM Copy .env if not exists
if not exist .env (
  echo.
  echo 2. Creating .env from .env.example...
  copy .env.example .env >nul
  echo    Done.
) else (
  echo.
  echo 2. .env already exists, skipping.
)

REM Install dependencies
echo.
echo 3. Installing dependencies...
bun install

REM Apply migrations
echo.
echo 4. Applying database migrations...
cd packages/db
bun run db:migrate
cd ..\..

echo.
echo   Setup complete!
echo.
echo   Start the API:     bun run dev
echo   Start the web app: cd apps/web ^&^& bun run dev
echo.
echo   PostgreSQL is running on localhost:5433
echo   Default credentials: onetok / onetok_dev / onetok
echo.

endlocal
