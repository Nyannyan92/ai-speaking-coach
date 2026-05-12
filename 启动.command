#!/bin/bash
# AI 口语私教 - 一键启动脚本
# 双击此文件即可自动启动开发服务器并打开浏览器

# 切换到脚本所在目录（项目根目录）
cd "$(dirname "$0")" || exit 1

# 设置 UTF-8 中文显示
export LANG="zh_CN.UTF-8"
export LC_ALL="zh_CN.UTF-8"

clear
cat <<'BANNER'
╔══════════════════════════════════════════════╗
║       AI 口语私教 - 一键启动工具             ║
╚══════════════════════════════════════════════╝
BANNER
echo ""

# 让 npm/node 命令可用：加载常见的 Node 环境
# 处理 nvm / Homebrew / 系统安装等情况
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
fi
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.nvm/versions/node/$(ls -1 "$HOME/.nvm/versions/node" 2>/dev/null | tail -1)/bin:$PATH"

# 检查 npm 是否可用
if ! command -v npm >/dev/null 2>&1; then
  echo "✗ 未找到 npm，请先安装 Node.js（建议 v18 以上）"
  echo "  下载地址：https://nodejs.org/"
  echo ""
  read -r -p "按回车键关闭窗口..." _
  exit 1
fi

echo "→ Node 版本：$(node -v 2>/dev/null || echo '未知')"
echo "→ npm  版本：$(npm -v 2>/dev/null || echo '未知')"
echo ""

# 首次运行自动安装依赖
if [ ! -d "node_modules" ]; then
  echo "→ 检测到首次运行，正在安装依赖（可能需要几分钟，请耐心等待）..."
  echo ""
  if ! npm install; then
    echo ""
    echo "✗ 依赖安装失败，请检查网络后重试。"
    read -r -p "按回车键关闭窗口..." _
    exit 1
  fi
  echo ""
fi

# 没有 .env.local 时从模板复制
if [ ! -f ".env.local" ] && [ -f ".env.local.example" ]; then
  cp .env.local.example .env.local
  echo "→ 已自动创建 .env.local（可在网页 /settings 填写 API Key）"
  echo ""
fi

# 检查是否已有 dev 服务在运行（端口 3000-3010）
running_port=""
for p in 3000 3001 3002 3003 3004 3005; do
  if curl -sf "http://localhost:$p" -o /dev/null --max-time 1 2>/dev/null; then
    body=$(curl -s "http://localhost:$p" --max-time 2 2>/dev/null)
    if echo "$body" | grep -qi "english-tutor\|__next\|/_next/"; then
      running_port=$p
      break
    fi
  fi
done

if [ -n "$running_port" ]; then
  echo "✓ 服务已经在运行：http://localhost:$running_port"
  echo "  正在为你打开浏览器..."
  open "http://localhost:$running_port"
  echo ""
  echo "提示：原先运行 dev 的终端窗口请保留，关闭它会停止服务。"
  echo ""
  read -r -p "按回车键关闭此窗口..." _
  exit 0
fi

# 启动 dev 服务器，并在就绪后自动打开浏览器
echo "→ 正在启动开发服务器（首次编译可能需要 10-30 秒）..."
echo ""

# 后台守护：等待服务可访问后打开浏览器，然后退出
(
  for _ in $(seq 1 90); do
    sleep 1
    for p in 3000 3001 3002 3003 3004 3005; do
      if curl -sf "http://localhost:$p" -o /dev/null --max-time 1 2>/dev/null; then
        body=$(curl -s "http://localhost:$p" --max-time 2 2>/dev/null)
        if echo "$body" | grep -qi "english-tutor\|__next\|/_next/"; then
          sleep 1
          echo ""
          echo "✓ 服务已就绪，正在打开浏览器：http://localhost:$p"
          open "http://localhost:$p"
          exit 0
        fi
      fi
    done
  done
) &

# Ctrl+C / 关闭窗口时清理后台子进程
trap 'kill $(jobs -p) 2>/dev/null' EXIT INT TERM

# 前台运行 dev 服务器（输出实时显示在终端）
npm run dev
