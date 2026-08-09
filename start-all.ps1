Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Starting AI Workflow Builder Full-Stack System" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "1. Starting Database (PostgreSQL) and Hasura GraphQL Engine..." -ForegroundColor Yellow
docker compose up -d

Write-Host ""
Write-Host "2. Applying Database Schema & Hasura Tracking..." -ForegroundColor Yellow
node scripts/setup-db.js

Write-Host ""
Write-Host "3. Starting Serverless Functions (Port 3001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot/functions'; npm run dev"

Write-Host ""
Write-Host "4. Starting Next.js Frontend (Port 3000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot/frontend'; npm run dev"

Write-Host ""
Write-Host "========================================================" -ForegroundColor Green
Write-Host "  SUCCESS! All components launched:" -ForegroundColor Green
Write-Host "  - Frontend UI:        http://localhost:3000" -ForegroundColor Green
Write-Host "  - Hasura Console:     http://localhost:1337" -ForegroundColor Green
Write-Host "  - Functions API:      http://localhost:3001" -ForegroundColor Green
Write-Host "  - PostgreSQL:         localhost:5432" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
