@echo off
REM Windows batch script to generate self-signed SSL/TLS certificates for development testing.

if not exist certs mkdir certs

echo 🔑 Generating self-signed SSL certificate...
openssl req -x509 -nodes -days 365 -newkey rsa:2048 ^
  -keyout certs/server.key ^
  -out certs/server.crt ^
  -subj "/C=ID/ST=DKI Jakarta/L=Jakarta/O=SampahKita Security/OU=IT/CN=localhost"

if %ERRORLEVEL% EQU 0 (
    echo ✅ Certificate generated successfully inside nginx/certs directory!
) else (
    echo ❌ OpenSSL not found or failed to execute. Please install OpenSSL and add it to your PATH.
)
pause
