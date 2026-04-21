# setup.ps1 — Thiết lập OpenStreetMap Việt Nam trên Windows
# Chạy: .\scripts\setup.ps1

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  OpenStreetMap Viet Nam - Setup Script" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Kiểm tra Docker
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "[LỖI] Docker chưa được cài đặt. Tải tại: https://docs.docker.com/desktop/windows/" -ForegroundColor Red
    exit 1
}

$dockerInfo = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[LỖI] Docker Desktop chưa chạy. Vui lòng khởi động Docker Desktop." -ForegroundColor Red
    exit 1
}

Write-Host "[OK] Docker đang chạy" -ForegroundColor Green

# Tạo volumes
Write-Host ""
Write-Host "[1/3] Tạo Docker volumes..." -ForegroundColor Yellow
docker volume create testmap_osm-data | Out-Null
docker volume create testmap_osm-tiles | Out-Null
Write-Host "[OK] Volumes đã tạo: testmap_osm-data, testmap_osm-tiles" -ForegroundColor Green

# Import dữ liệu
Write-Host ""
Write-Host "[2/3] Import dữ liệu OSM Việt Nam (~200MB, có thể mất 30-60 phút)..." -ForegroundColor Yellow
Write-Host "      Đang tải: https://download.geofabrik.de/asia/vietnam-latest.osm.pbf" -ForegroundColor Gray
Write-Host ""

docker compose --profile import up --no-log-prefix

if ($LASTEXITCODE -ne 0) {
    Write-Host "[LỖI] Import thất bại. Kiểm tra log ở trên." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[OK] Import hoàn tất!" -ForegroundColor Green

# Khởi động services
Write-Host ""
Write-Host "[3/3] Khởi động Tile Server và Frontend..." -ForegroundColor Yellow
docker compose --profile run up -d

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "  Hoàn tất! Truy cập:" -ForegroundColor Green
Write-Host "  Frontend:    http://localhost:3000" -ForegroundColor White
Write-Host "  Tile Server: http://localhost:8080/tile/0/0/0.png" -ForegroundColor White
Write-Host "==================================================" -ForegroundColor Green
