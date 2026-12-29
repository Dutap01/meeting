#!/bin/bash
# ==========================================================================
# 실행 — 개발 컨테이너 (meeting)
#   ./run_docker.sh        이미지가 없으면 빌드(Dockerfile) → 컨테이너 실행 (이미 있으면 시작)
#   ./run_docker.sh dev    + 컨테이너 안에서 개발 서버 켜기 → http://localhost:1001
#     - Redis · MariaDB 시작 (backend/.db.env 가 있으면 setting-script/setup_mariadb.sh 로 DB · 계정도 만듦)
#     - frontend/package.json 이 있으면: 관리자 웹(vite · 5173)
#     - backend/gradlew 와 backend/.db.env 가 있으면: 백엔드(bootRun · 8080) — vite 가 /api 를 넘김
#
# 포트 (호스트 → 컨테이너): 1001 → 5173 관리자 웹(vite) · 백엔드 8080 은 컨테이너 안에서만
# 설치 도구 · 언어 · DB 는 setting-script/install_*.sh (Dockerfile 이 부름) — 스크립트를 고치면 docker rmi meeting:0.1 후 다시 실행
# DB 데이터는 컨테이너 안(/var/lib/mysql)에 있다 — 컨테이너를 지우면 같이 지워진다
# 로그: docker exec meeting cat /tmp/meeting-web.log · /tmp/meeting-api.log
# 도커 권한이 없으면 앞에 sudo 를 붙인다
# ==========================================================================
set -e
cd "$(dirname "$0")"

NAME="meeting"
CONTAINER_NAME="${NAME}"
IMAGE_NAME="${NAME}"
TAG="0.1"
HOST_PORT=1001
code_path=$(pwd)

if ! docker image inspect ${IMAGE_NAME}:${TAG} >/dev/null 2>&1; then
    docker build --build-arg APP_DIR=${NAME} -t ${IMAGE_NAME}:${TAG} .
fi

if docker ps -a --format '{{.Names}}' | grep -qx "${CONTAINER_NAME}"; then
    docker start ${CONTAINER_NAME} >/dev/null
else
    docker run \
        -dit \
        --name ${CONTAINER_NAME} \
        -p ${HOST_PORT}:5173 \
        --restart=always \
        --shm-size 2g \
        -v "${code_path}":/${NAME} \
        -w /${NAME} \
        --memory=5g \
        ${IMAGE_NAME}:${TAG} >/dev/null
fi
echo "컨테이너 실행 중: ${CONTAINER_NAME} (http://localhost:${HOST_PORT})"

if [ "${1:-}" = "dev" ]; then
    # 폴더 주인으로 실행 — node_modules · build · .gradle 이 root 소유로 만들어지지 않게
    OWNER="$(stat -c '%u:%g' .)"

    # Redis · MariaDB — 컨테이너 안 (DB 계정은 backend/.db.env 가 있을 때만 만든다)
    docker exec ${CONTAINER_NAME} bash -c "service redis-server start >/dev/null && echo 'Redis 실행 중'"
    if [ -f backend/.db.env ]; then
        docker exec ${CONTAINER_NAME} bash /${NAME}/setting-script/setup_mariadb.sh
    else
        docker exec ${CONTAINER_NAME} bash -c "service mariadb start >/dev/null && echo 'MariaDB 실행 중 (backend/.db.env 없음 — DB · 계정은 안 만듦)'"
    fi

    if [ -x backend/gradlew ] && [ -f backend/.db.env ]; then
        if ! docker exec ${CONTAINER_NAME} curl -fs -o /dev/null http://localhost:8080/; then
            docker exec -d -u "${OWNER}" -e HOME=/tmp ${CONTAINER_NAME} bash -c "cd /${NAME}/backend && set -a && . ./.db.env && set +a && ./gradlew --no-daemon bootRun > /tmp/meeting-api.log 2>&1"
            echo "백엔드 시작 중 (처음은 몇 분) — 로그: docker exec ${CONTAINER_NAME} cat /tmp/meeting-api.log"
        fi
    else
        echo "백엔드 건너뜀 (backend/gradlew 또는 backend/.db.env 없음)"
    fi

    if [ ! -f frontend/package.json ]; then
        echo "관리자 웹 건너뜀 (frontend/package.json 없음)"; exit 0
    fi
    up() { docker exec ${CONTAINER_NAME} curl -fs -o /dev/null http://localhost:5173/; }
    if up; then echo "이미 켜져 있음 — http://localhost:${HOST_PORT}"; exit 0; fi
    docker exec -d -u "${OWNER}" -e HOME=/tmp ${CONTAINER_NAME} bash -c "cd /${NAME}/frontend && { [ -d node_modules ] || npm ci; } > /tmp/meeting-web.log 2>&1 && npx vite --host 0.0.0.0 --port 5173 >> /tmp/meeting-web.log 2>&1"
    for _ in $(seq 1 90); do
        sleep 2
        if up; then echo "관리자 웹 시작 — http://localhost:${HOST_PORT}"; exit 0; fi
    done
    echo "개발 서버가 뜨지 않았어요. 로그:"; docker exec ${CONTAINER_NAME} cat /tmp/meeting-web.log; exit 1
fi
