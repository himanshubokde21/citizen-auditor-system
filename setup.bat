@echo off
setlocal Enabledelayedexpansion

echo ===================================================
echo      Citizen Auditor System - Project Setup
echo ===================================================
echo.

:: -----------------------------------------------------
:: Step 1: Check and Install Bun
:: -----------------------------------------------------
echo [1/4] Checking Bun installation...
where bun >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "%USERPROFILE%\.bun\bin\bun.exe" (
        set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
    ) else (
        echo Bun is not installed on this system.
        echo Installing Bun via official PowerShell installer...
        powershell -ExecutionPolicy Bypass -Command "irm bun.sh/install.ps1 | iex"
        set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
    )
)

where bun >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Bun installation failed or is not in your PATH.
    echo Please restart your terminal/command prompt and run setup.bat again.
    pause
    exit /b 1
)

echo [SUCCESS] Bun is installed:
bun --version
echo.

:: -----------------------------------------------------
:: Step 2: Install Project Dependencies
:: -----------------------------------------------------
echo [2/4] Installing dependencies with Bun...
call bun install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install dependencies using Bun.
    pause
    exit /b 1
)
echo [SUCCESS] Dependencies installed successfully.
echo.

:: -----------------------------------------------------
:: Step 3: Environment (.env) Setup
:: -----------------------------------------------------
echo [3/4] Setting up Environment Variables (.env)...

if exist .env (
    echo An existing .env file was found.
    set /p OVERWRITE="Do you want to overwrite it? (Y/N, default: N): "
    if /i "!OVERWRITE!" NEQ "Y" (
        echo Skipping .env setup and preserving existing .env file.
        goto SKIP_ENV
    )
)

echo.
echo Please enter the secret keys and config values for your .env file:
echo (Press Enter to keep default or leave empty)
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "^
$port = Read-Host 'Enter PORT [default: 5000]'; if (-not $port) { $port = '5000' }; ^
$db = Read-Host 'Enter DATABASE_URL (PostgreSQL connection string)'; ^
$redis = Read-Host 'Enter REDIS_URL (Upstash/Redis connection string)'; ^
$gkey = Read-Host 'Enter GOOGLE_API_KEY'; ^
$content = @( ^
    '// PORT', ^
    'PORT=\"' + $port + '\"', ^
    '', ^
    '// DATABASE', ^
    'DATABASE_URL=\"' + $db + '\"', ^
    '', ^
    '// REDIS', ^
    'REDIS_URL=\"' + $redis + '\"', ^
    '', ^
    '// API KEYS', ^
    'GOOGLE_API_KEY=\"' + $gkey + '\"' ^
) -join [Environment]::NewLine; ^
Set-Content -Path '.env' -Value $content -Encoding utf8; ^
Write-Host '[SUCCESS] .env file successfully created!' -ForegroundColor Green"

:SKIP_ENV
echo.

:: -----------------------------------------------------
:: Step 4: Optional Database Push & Server Start
:: -----------------------------------------------------
echo [4/4] Finalizing Setup...
set /p DBPUSH="Do you want to push database schema (bun run db:push)? (Y/N, default: N): "
if /i "!DBPUSH!"=="Y" (
    echo Pushing database schema...
    call bun run db:push
)

echo.
echo ===================================================
echo Setup complete!
echo ===================================================
echo.

set /p STARTDEV="Would you like to start the development server now (bun run dev)? (Y/N, default: Y): "
if /i "!STARTDEV!"=="" set STARTDEV=Y
if /i "!STARTDEV!"=="Y" (
    echo Starting dev server...
    call bun run dev
) else (
    echo You can start the dev server anytime by running: bun run dev
    echo.
    pause
)
