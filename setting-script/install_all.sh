#!/bin/bash
# 전부 설치 — Dockerfile 이 부른다 (순서: 기본 → Python → Java → Node → MariaDB → Redis)
# 실행: root
set -e
cd "$(dirname "$0")"
for s in install_base.sh install_python.sh install_java.sh install_node.sh install_mariadb.sh install_redis.sh; do
    echo "===== ${s}"
    bash "./${s}"
done
