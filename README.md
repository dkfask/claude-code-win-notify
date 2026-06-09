# Claude Code Windows Toast 通知系统

> 为 Claude Code 添加 **Windows 原生 Toast 通知**，任务完成和需要权限时系统托盘弹窗提醒，**点击即可切回终端**。

## 效果

| 场景 | 通知内容 | 行为 |
|------|---------|------|
| ✅ 任务完成 | `Claude Code · 任务完成 — 📋 [描述] ⏱ 耗时: 45秒` | 点击 → 聚焦回终端 |
| ⚠️ 需要权限 | `Claude Code · 需要确认 — 🔧 工具: Bash 📝 [命令摘要]` | 点击 → 聚焦回终端查看并确认 |

## 快速安装

### 1. 安装依赖

```bash
cd %USERPROFILE%\.claude\hooks
npm init -y
npm install node-notifier
mkdir lib
```

### 2. 复制脚本

将 `hooks/` 目录下的文件复制到 `%USERPROFILE%\.claude\hooks\`：

```bash
# 从本仓库的 hooks/ 目录
cp hooks/*.js %USERPROFILE%\.claude\hooks\
cp hooks/lib/notify.js %USERPROFILE%\.claude\hooks\lib\
```

### 3. 配置 settings.json

在 `%USERPROFILE%\.claude\settings.json` 的 `"hooks"` 节点中添加：

```json
"TaskCompleted": [
  {
    "hooks": [
      {
        "type": "command",
        "command": "node \"C:/Users/lei/.claude/hooks/notify-task.js\"",
        "timeout": 3,
        "async": true
      }
    ]
  }
],
"PermissionRequest": [
  {
    "hooks": [
      {
        "type": "command",
        "command": "node \"C:/Users/lei/.claude/hooks/notify-permission.js\"",
        "timeout": 3,
        "async": true
      }
    ]
  }
]
```

> ⚠️ 将 `C:/Users/lei` 替换为你的实际用户目录。

## 文件结构

```
.claude/hooks/
├── package.json              # 依赖声明
├── notify-task.js             # 任务完成通知处理器
├── notify-permission.js       # 权限申请通知处理器
├── lib/
│   └── notify.js              # 核心通知模块 (node-notifier 封装)
└── node_modules/              # npm 依赖（安装后自动生成）
```

## 技术实现

| 组件 | 技术 |
|------|------|
| 通知引擎 | [node-notifier](https://github.com/mikaelbr/node-notifier) |
| 窗口聚焦 | PowerShell `user32.dll` (SwitchToThisWindow) |
| 触发器 | Claude Code Hook 事件 (`TaskCompleted` / `PermissionRequest`) |
| 防抖 | 5 秒内相同 ID 的通知不重复发送 |
| 安全 | 所有异常 try-catch 静默处理，永不阻塞 Claude Code |

## 工作原理

```
Claude Code
  │
  ├── TaskCompleted ──→ notify-task.js ──→┐
  ├── PermissionRequest → notify-perm.js ─→┤
  │                                       │
  │                                  lib/notify.js
  │                                  (node-notifier)
  │                                       │
  │                                  Windows Toast
  │                                  (点击 → SwitchToThisWindow 聚焦终端)
```
