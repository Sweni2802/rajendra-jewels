# Deployment Guide — Rajendra Diamond Jewels

## 1. Nginx Setup

1. Copy the configuration to your Nginx sites directory:
   ```bash
   sudo cp deploy/nginx/rajendra_jewels.conf /etc/nginx/sites-available/rajendra_jewels.conf
   sudo ln -s /etc/nginx/sites-available/rajendra_jewels.conf /etc/nginx/sites-enabled/
   ```

2. Test Nginx syntax and reload:
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

3. Ensure permissions for `/uploads/` and `dist/`:
   ```bash
   sudo chown -R www-data:www-data /var/www/rajendra_jewels/backend/uploads/
   sudo chmod -R 755 /var/www/rajendra_jewels/backend/uploads/
   ```

## 2. FastAPI Backend (Systemd Service)

Create `/etc/systemd/system/rajendra_jewels_api.service`:

```ini
[Unit]
Description=Rajendra Diamond Jewels FastAPI Backend
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/rajendra_jewels/backend
EnvironmentFile=/var/www/rajendra_jewels/backend/.env
ExecStart=/var/www/rajendra_jewels/backend/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4

Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable rajendra_jewels_api
sudo systemctl start rajendra_jewels_api
```
