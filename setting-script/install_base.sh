#!/bin/bash
# 기본 도구 · 시간대(Asia/Seoul) · 한글 로케일(ko_KR.UTF-8)
#   편집 · 파일: vim nano less tree rsync zip unzip
#   네트워크: curl wget iputils-ping dnsutils net-tools lsof openssh-client
#   확인 · 빌드: jq htop procps build-essential
#   Python 은 install_python.sh
# 실행: root (Dockerfile 에서 자동 실행)
set -e
export DEBIAN_FRONTEND=noninteractive
TZ="${TZ:-Asia/Seoul}"

apt-get update
apt-get install -y --no-install-recommends \
    ca-certificates gnupg tzdata locales \
    git curl wget zip unzip vim nano less tree rsync jq \
    htop procps lsof net-tools iputils-ping dnsutils openssh-client \
    build-essential
ln -snf /usr/share/zoneinfo/${TZ} /etc/localtime && echo "${TZ}" > /etc/timezone
locale-gen ko_KR.UTF-8
rm -rf /var/lib/apt/lists/*
echo "기본 도구 설치 완료"
