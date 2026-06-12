#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"

# 定位到项目子目录
PROJECT_DIR="${COZE_WORKSPACE_PATH}/projects"
cd "${PROJECT_DIR}"

echo "Installing dependencies in ${PROJECT_DIR}..."
pnpm install --prefer-frozen-lockfile --prefer-offline --loglevel debug --reporter=append-only
if command -v coze > /dev/null 2>&1 && coze check-bins --help > /dev/null 2>&1; then
  coze check-bins --fix
fi
