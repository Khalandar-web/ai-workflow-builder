@echo off
echo ========================================================
echo   Starting AI Workflow Builder Full-Stack System
echo ========================================================
echo.

echo 1. Starting Database (PostgreSQL) and GraphQL Engine (Hasura)...
docker compose up -d

echo.
echo 2. Applying Database Schema and Hasura Tracking...
node scripts/setup-db.js

echo.
echo 3. Starting Serverless Functions Server (Port 3001)...
start "AI Workflow Builder - Functions" cmd /k "cd functions && npm run dev"

echo.
echo 4. Starting Next.js Frontend Application (Port 3000)...
start "AI Workflow Builder - Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ========================================================
echo   SUCCESS! Everything is up and running:
echo   - Frontend UI:        http://localhost:3000
echo   - Hasura Console:     http://localhost:1337 (Secret: nhost-admin-secret)
echo   - Functions Server:   http://localhost:3001
echo   - PostgreSQL:         localhost:5432
echo ========================================================
echo.
pause
