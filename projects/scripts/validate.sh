#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"

# 定位到项目子目录
PROJECT_DIR="${COZE_WORKSPACE_PATH}/projects"
cd "${PROJECT_DIR}"

echo "Running validate..."
pnpm validate
echo "Validate passed!"
