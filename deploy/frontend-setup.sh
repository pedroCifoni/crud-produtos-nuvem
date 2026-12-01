#!/bin/bash
# Configura a VM do FRONT END (Ubuntu 24.04 na AWS EC2) com Nginx.
# Uso 1: cole este script em "Advanced details > User data" ao criar a instancia.
# Uso 2: via SSH na VM:  sudo bash frontend-setup.sh
set -e

# ======= PREENCHA AQUI =======
REPO_URL="https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git"
BACKEND_URL="http://IP_PUBLICO_DO_BACKEND:3000"
# =============================

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git nginx

rm -rf /opt/app
git clone "$REPO_URL" /opt/app

rm -rf /var/www/html/*
cp -r /opt/app/frontend/* /var/www/html/

# Aponta o front para a URL do back end
echo "window.API_URL = '$BACKEND_URL';" > /var/www/html/config.js

systemctl enable nginx
systemctl restart nginx
echo "Front end publicado no Nginx (porta 80) apontando para $BACKEND_URL"
