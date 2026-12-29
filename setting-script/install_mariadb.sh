#!/bin/bash
# DB — MariaDB 서버 · 클라이언트 (utf8mb4)
#   설치만 한다. 서비스 시작 · DB 계정 만들기는 setup_mariadb.sh
# 실행: root
set -e
export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y --no-install-recommends mariadb-server mariadb-client
rm -rf /var/lib/apt/lists/*

# 문자셋 기본값
cat > /etc/mysql/mariadb.conf.d/99-meeting.cnf <<'CNF'
[mysqld]
character-set-server = utf8mb4
collation-server     = utf8mb4_unicode_ci
default-time-zone    = '+09:00'

[client]
default-character-set = utf8mb4
CNF
mariadb --version
