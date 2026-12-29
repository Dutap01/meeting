#!/bin/bash
# DB 시작 + DB · 계정 만들기 (이미 있으면 건너뜀)
#   값은 backend/.db.env (git 제외): DB_NAME · DB_USER · DB_PASSWORD
# 실행: root, 컨테이너 안에서 — run_docker.sh dev 가 자동으로 부른다
# 계정은 컨테이너 안(localhost)에서만 접속할 수 있게 만든다
set -e
cd "$(dirname "$0")/.."

if [ ! -f backend/.db.env ]; then
    echo "backend/.db.env 가 없어 DB 계정을 만들지 않습니다 (DB_NAME · DB_USER · DB_PASSWORD)" >&2
    exit 1
fi
set -a; . backend/.db.env; set +a

service mariadb start >/dev/null 2>&1 || service mysql start >/dev/null
for _ in $(seq 1 30); do mariadb-admin ping >/dev/null 2>&1 && break; sleep 1; done

mariadb <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL
echo "MariaDB 실행 중 — DB ${DB_NAME} · 계정 ${DB_USER}"
