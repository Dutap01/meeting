#!/bin/bash
# Python 3 · pip · venv — 스크립트 · 데이터 정리 도구용 (운영 서버 코드는 Spring Boot)
#   Ubuntu 26.04 는 시스템 Python 에 pip install 을 막는다(PEP 668) → 패키지는 venv 안에 설치한다
#   예: python3 -m venv .venv && . .venv/bin/activate && pip install <패키지>
# 실행: root
set -e
export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y --no-install-recommends python3 python3-pip python3-venv python3-dev
rm -rf /var/lib/apt/lists/*
python3 --version && pip3 --version
