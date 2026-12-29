#!/bin/bash
# 백엔드(Spring Boot) — OpenJDK 21. Gradle 은 프로젝트의 backend/gradlew 를 쓴다
# 실행: root
set -e
export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y --no-install-recommends openjdk-21-jdk-headless
rm -rf /var/lib/apt/lists/*
echo "export JAVA_HOME=$(dirname "$(dirname "$(readlink -f "$(which javac)")")")" > /etc/profile.d/java.sh
java -version
