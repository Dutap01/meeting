#!/bin/bash
# 관리자 웹(Vite) · 앱(Expo) — Node.js 22 + 전역 도구 (typescript · tsx · serve · eas-cli)
#   원격 설치 스크립트를 실행하지 않고 NodeSource 서명 키와 apt 저장소를 직접 등록한다
# 실행: root
set -e
export DEBIAN_FRONTEND=noninteractive
NODE_MAJOR="${NODE_MAJOR:-22}"

install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
apt-get update
apt-get install -y nodejs
npm install -g npm@latest typescript tsx serve eas-cli
rm -rf /var/lib/apt/lists/*
node -v && npm -v
