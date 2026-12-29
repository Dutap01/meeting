FROM ubuntu:26.04

ARG APP_DIR=meeting
ENV APP_DIR=${APP_DIR}
ENV APP_PATH=/${APP_DIR}

ENV TZ=Asia/Seoul
ENV DEBIAN_FRONTEND=noninteractive
ENV LANG=ko_KR.UTF-8
ENV LC_ALL=ko_KR.UTF-8

# 설치는 setting-script/ 의 스크립트로 한다 — 스크립트마다 한 층이라 하나를 고쳐도 그 뒤만 다시 빌드된다
#   기본 도구 · 시간대 · 한글 로케일
COPY setting-script/install_base.sh /tmp/setting-script/
RUN bash /tmp/setting-script/install_base.sh

#   Python 3 · pip · venv
COPY setting-script/install_python.sh /tmp/setting-script/
RUN bash /tmp/setting-script/install_python.sh

#   백엔드(Spring Boot) JDK 21
COPY setting-script/install_java.sh /tmp/setting-script/
RUN bash /tmp/setting-script/install_java.sh

#   관리자 웹(Vite) · 앱(Expo) Node 22
COPY setting-script/install_node.sh /tmp/setting-script/
RUN bash /tmp/setting-script/install_node.sh

#   DB MariaDB · 캐시 Redis (컨테이너 안에서 실행 — run_docker.sh dev 가 켠다)
COPY setting-script/install_mariadb.sh setting-script/install_redis.sh /tmp/setting-script/
RUN bash /tmp/setting-script/install_mariadb.sh \
 && bash /tmp/setting-script/install_redis.sh \
 && rm -rf /tmp/setting-script

WORKDIR ${APP_PATH}
