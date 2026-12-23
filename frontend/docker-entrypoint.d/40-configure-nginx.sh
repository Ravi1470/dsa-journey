#!/bin/sh
set -eu

PORT_VALUE="${PORT:-80}"
BACKEND_VALUE="${BACKEND_URL:-}"

{
  echo "server {"
  echo "    listen ${PORT_VALUE};"
  echo "    server_name _;"
  echo ""
  echo "    root /usr/share/nginx/html;"
  echo "    index index.html;"
  echo ""
  echo "    gzip on;"
  echo "    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;"
  echo ""
  if [ -n "${BACKEND_VALUE}" ]; then
    echo "    location /api/ {"
    echo "        proxy_pass ${BACKEND_VALUE};"
    echo "        proxy_http_version 1.1;"
    echo "        proxy_set_header Host \$host;"
    echo "        proxy_set_header X-Real-IP \$remote_addr;"
    echo "        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;"
    echo "        proxy_set_header X-Forwarded-Proto \$scheme;"
    echo "    }"
    echo ""
  fi
  echo "    location /assets/ {"
  echo "        expires 1y;"
  echo "        add_header Cache-Control \"public, immutable\";"
  echo "        try_files \$uri =404;"
  echo "    }"
  echo ""
  echo "    location / {"
  echo "        try_files \$uri \$uri/ /index.html;"
  echo "    }"
  echo "}"
} > /etc/nginx/conf.d/default.conf
