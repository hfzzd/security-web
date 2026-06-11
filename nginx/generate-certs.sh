#!/bin/sh
# Shell script to generate self-signed SSL/TLS certificates for development testing.

mkdir -p certs

echo "🔑 Generating self-signed SSL certificate..."
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout certs/server.key \
  -out certs/server.crt \
  -subj "/C=ID/ST=DKI Jakarta/L=Jakarta/O=SampahKita Security/OU=IT/CN=localhost"

chmod 600 certs/server.key
chmod 644 certs/server.crt

echo "✅ Certificate generated successfully inside nginx/certs directory!"
