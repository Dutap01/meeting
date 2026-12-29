#!/bin/bash
# 캐시 · 실시간 — Redis (채팅 접속 상태 · 랜덤 매칭 대기열 · 근처 검색)
# 실행: root
set -e
export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y --no-install-recommends redis-server
rm -rf /var/lib/apt/lists/*
# 컨테이너 안에서만 쓰므로 localhost 로만 받는다
sed -i 's/^bind .*/bind 127.0.0.1 ::1/' /etc/redis/redis.conf
redis-server --version
