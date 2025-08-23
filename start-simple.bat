@echo off
echo Starting Trading Journal Application...

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker is not running. Please start Docker Desktop first.
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo Creating .env file from template...
    copy .env.example .env >nul
    echo WARNING: Please edit .env file with your configuration before running again.
    echo          Make sure to change the SECRET_KEY in production!
    pause
    exit /b 1
)

echo Building and starting containers...
docker-compose up -d

if %errorlevel% neq 0 (
    echo ERROR: Failed to start containers. Check the logs above.
    echo Run 'docker-compose logs' to see detailed error messages.
    pause
    exit /b 1
)

echo Waiting for services to be ready...
timeout /t 10 >nul

echo Checking service status...
docker-compose ps

echo Checking if all services are running...
for /f "tokens=*" %%i in ('docker-compose ps --services --filter "status=running"') do set running_services=%%i

docker-compose ps --format "table {{.Service}}\t{{.Status}}" | findstr "Exit\|Restarting" >nul
if %errorlevel% equ 0 (
    echo WARNING: Some services failed to start properly.
    echo Run 'docker-compose logs' to see what went wrong.
    pause
    exit /b 1
)

echo.
echo SUCCESS: Trading Journal is now running!
echo.
echo Access the application:
echo   Frontend: http://localhost:3000
echo   Backend API: http://localhost:8000
echo   API Docs: http://localhost:8000/docs
echo.
echo To view logs:
echo   docker-compose logs -f
echo.
echo To stop the application:
echo   docker-compose down
echo.
echo Happy Trading!
pause
