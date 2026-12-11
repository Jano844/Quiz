# Deployment (Docker + Caddy)

One `app` container (FastAPI serves the API, the WebSockets and the built React frontend)
plus one `caddy` container that handles HTTPS automatically.
The database and uploads live in the Docker volume `quiz_data` (mounted at `/data`).

Written for Ubuntu 22.04/24.04 (e.g. Oracle Cloud Always Free). Works the same on ARM and x86.

---

## 1. Domain

Point a domain to the server's **public IP** (A record). If you don't have one, use
DuckDNS (free): log in at https://www.duckdns.org, create e.g. `myquiz`, and set its IP to
the server IP. The domain is then `myquiz.duckdns.org`.

Check from your PC: `ping myquiz.duckdns.org` must show the server IP.

## 2. Open ports 80 and 443

**Oracle only, part 1 (cloud firewall):** Console → Networking → Virtual Cloud Networks → your VCN →
Security Lists → Default Security List → *Add Ingress Rules*:

| Source CIDR | Protocol | Destination port |
|-------------|----------|------------------|
| 0.0.0.0/0   | TCP      | 80               |
| 0.0.0.0/0   | TCP      | 443              |
| 0.0.0.0/0   | UDP      | 443              |

**Oracle only, part 2 (firewall on the VM):** Oracle's Ubuntu images block everything except SSH via iptables:

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p udp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

Other providers: just make sure ports 80/443 are allowed (e.g. `sudo ufw allow 80,443/tcp`).

## 3. Basic server setup

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y unattended-upgrades git
sudo dpkg-reconfigure -plow unattended-upgrades   # answer "Yes" (automatic security updates)

# Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# log out and back in (so "docker" works without sudo), then check:
docker compose version
```

Only log in with SSH keys (Oracle does this by default). Check that
`/etc/ssh/sshd_config` has `PasswordAuthentication no`.

## 4. Get the code and configure

```bash
cd ~
git clone https://github.com/Jano844/Quiz.git
cd Quiz
cp .env.example .env
nano .env
```

In `.env` set:
- `DOMAIN=myquiz.duckdns.org` (your domain, without https://)
- `SECRET_KEY=` → paste the output of `openssl rand -hex 32`

## 5. Start

```bash
docker compose up -d --build
docker compose ps          # both "Up", app becomes "healthy"
docker compose logs -f     # Ctrl+C to leave
```

Open `https://<your-domain>`. The first HTTPS request can take a few seconds while Caddy gets the certificate.

## 6. Backups

```bash
./deploy/backup.sh                   # writes backups/quiz-<date>.tar.gz (DB + uploads), keeps 14
crontab -e                           # daily at 04:00:
0 4 * * * $HOME/Quiz/deploy/backup.sh >> $HOME/Quiz/backups/backup.log 2>&1
```

Backups on the same server don't protect against losing the server. Copy them to your PC now and then:

```bash
# on your PC
scp -r ubuntu@<server-ip>:Quiz/backups ./quiz-backups
```

Restore: `./deploy/restore.sh backups/quiz-<date>.tar.gz`

## Everyday commands

| What | Command |
|------|---------|
| Deploy a new version | `git pull && docker compose up -d --build` |
| Logs | `docker compose logs -f app` |
| Restart | `docker compose restart app` |
| Stop everything | `docker compose down` (data stays) |
| Remove old images | `docker image prune -f` |

⚠️ **Never** run `docker compose down -v`: `-v` deletes the volumes, i.e. the database and all uploads.

## Troubleshooting

- **No HTTPS certificate / site not reachable:** check that the domain points to the right IP, check ports 80/443 (step 2),
  then look at `docker compose logs caddy`.
- **App does not start, "SECRET_KEY must be set":** `.env` is missing or `SECRET_KEY` is empty.
- **Oracle:** Always Free instances that sit idle (very low CPU/network use) can be reclaimed.
  Upgrading the account to Pay-As-You-Go (stays free if you stay within the Always Free limits) avoids this.
