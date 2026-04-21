#!/usr/bin/env bash
# setup.sh — Thiết lập OpenStreetMap Việt Nam trên Linux/macOS
set -euo pipefail

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; CYAN='\033[0;36m'; NC='\033[0m'

echo ""
echo -e "${CYAN}=================================================="
echo -e "  OpenStreetMap Viet Nam - Setup Script"
echo -e "==================================================${NC}"
echo ""

# Kiểm tra Docker
if ! command -v docker &>/dev/null; then
  echo -e "${RED}[LỖI] Docker chưa cài đặt.${NC}"
  exit 1
fi

if ! docker info &>/dev/null; then
  echo -e "${RED}[LỖI] Docker daemon chưa chạy.${NC}"
  exit 1
fi

echo -e "${GREEN}[OK] Docker đang chạy${NC}"

# Tạo volumes
echo ""
echo -e "${YELLOW}[1/3] Tạo Docker volumes...${NC}"
docker volume create testmap_osm-data >/dev/null
docker volume create testmap_osm-tiles >/dev/null
echo -e "${GREEN}[OK] Volumes: testmap_osm-data, testmap_osm-tiles${NC}"

# Import dữ liệu
echo ""
echo -e "${YELLOW}[2/3] Import dữ liệu OSM Việt Nam (~200MB, mất 30-60 phút)...${NC}"
echo -e "      URL: https://download.geofabrik.de/asia/vietnam-latest.osm.pbf"
echo ""

docker compose --profile import up --no-log-prefix

echo ""
echo -e "${GREEN}[OK] Import hoàn tất!${NC}"

# Khởi động services
echo ""
echo -e "${YELLOW}[3/3] Khởi động Tile Server và Frontend...${NC}"
docker compose --profile run up -d

echo ""
echo -e "${GREEN}=================================================="
echo -e "  Hoàn tất! Truy cập:"
echo -e "  Frontend:    http://localhost:3000"
echo -e "  Tile Server: http://localhost:8080/tile/0/0/0.png"
echo -e "==================================================${NC}"
