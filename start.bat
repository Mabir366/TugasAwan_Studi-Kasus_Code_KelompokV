@echo off
echo ========================================
echo    SCALABLE WEB APPLICATION
echo    Docker Version
echo ========================================
echo.

echo Step 1: Stopping any running containers...
docker-compose down

echo.
echo Step 2: Building and starting containers...
echo This may take a few minutes...
docker-compose up --build -d

echo.
echo Step 3: Waiting for services to start...
timeout /t 10 /nobreak > nul

echo.
echo Step 4: Checking container status...
docker-compose ps

echo.
echo ========================================
echo    APPLICATION READY!
echo ========================================
echo.
echo 🌐 Open in browser:
echo    Main Dashboard: http://localhost
echo    Health Check:   http://localhost/health
echo    Metrics:        http://localhost/metrics
echo.
echo 🔧 Management commands:
echo    View logs:      docker-compose logs -f
echo    Stop app:       docker-compose down
echo    Scale up:       docker-compose up -d --scale web=3
echo.
pause