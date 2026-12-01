#!/bin/bash
# Configura a VM do BACK END (Ubuntu 24.04 na AWS EC2).
# Uso 1: cole este script em "Advanced details > User data" ao criar a instancia.
# Uso 2: via SSH na VM:  sudo bash backend-setup.sh
set -e

# ======= PREENCHA AQUI (mantenha as aspas simples) =======
REPO_URL='https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git'
# Supabase > Connect > Session pooler (troque [YOUR-PASSWORD] pela senha do banco)
DATABASE_URL='postgresql://postgres.SEU_PROJECT_REF:SUA_SENHA@aws-0-us-east-1.pooler.supabase.com:5432/postgres'
PORT=3000
# =========================================================

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git curl ca-certificates

# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Codigo
rm -rf /opt/app
git clone "$REPO_URL" /opt/app
cd /opt/app/backend
npm install --omit=dev

cat > .env <<EOF
DATABASE_URL=$DATABASE_URL
PORT=$PORT
EOF
chmod 600 .env
chown -R ubuntu:ubuntu /opt/app

# Servico systemd: sobe sozinho no boot e reinicia se cair
cat > /etc/systemd/system/products-api.service <<EOF
[Unit]
Description=Products API (Node.js)
After=network.target

[Service]
User=ubuntu
WorkingDirectory=/opt/app/backend
ExecStart=/usr/bin/node app.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now products-api
echo "Back end rodando na porta $PORT"
