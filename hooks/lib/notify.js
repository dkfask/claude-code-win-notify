'use strict';

const notifier = require('node-notifier');
const path = require('path');
const { spawnSync } = require('child_process');

// ── 防抖 Map ──────────────────────────────────────────
const debounceMap = new Map();

/**
 * 发送 Windows Toast 通知，点击后聚焦回终端窗口
 *
 * @param {string} title   - 通知标题
 * @param {string} message - 通知正文（支持 \n 换行）
 * @param {object} [opts]  - 可选配置
 * @param {string} [opts.id]       - 防抖 key，相同 id 5s 内只发一次
 * @param {string} [opts.icon]     - 自定义图标路径
 * @param {number} [opts.timeout]  - 通知超时秒数（默认 5）
 */
function show(title, message, opts = {}) {
  // 防抖检查
  const debounceKey = opts.id || title;
  const now = Date.now();
  const last = debounceMap.get(debounceKey);
  if (last && now - last < 5000) return;
  debounceMap.set(debounceKey, now);

  // Opportunistic cleanup: purge entries older than 2x the window
  const DEBOUNCE_MS = 5000;
  for (const [key, ts] of debounceMap) {
    if (now - ts > DEBOUNCE_MS * 2) debounceMap.delete(key);
  }

  notifier.notify(
    {
      title: title,
      message: message,
      sound: true,
      wait: true,
      timeout: opts.timeout || 5,
      icon: opts.icon || undefined,
      appID: 'Claude Code',
    },
    (err, response) => {
      if (err) {
        console.error('[notify] notification failed:', err.message);
        return;
      }
      // 用户点击了通知 → 聚焦终端窗口
      // 注：node-notifier 在不同平台上返回值不同（undefined / 'activate' / 'timeout'），
      // 所以不依赖 response 值，只要回调触发就尝试聚焦
      focusTerminal();
    }
  );
}

/**
 * 查找并前置终端窗口（按优先级尝试）
 */
function focusTerminal() {
  // PowerShell 脚本：枚举窗口，按标题模糊匹配 + 按类名匹配
  const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WinAPI {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")]
  public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")]
  public static extern uint GetClassName(IntPtr hWnd, StringBuilder cls, int count);
  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")]
  public static extern void SwitchToThisWindow(IntPtr hWnd, bool fAltTab);
  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@

$found = [IntPtr]::Zero

# 策略 1: 按标题模糊匹配（枚举所有窗口）
$callback = [WinAPI+EnumWindowsProc]{
  param($hwnd, $lParam)
  if (-not [WinAPI]::IsWindowVisible($hwnd)) { return $true }
  $title = New-Object System.Text.StringBuilder 256
  [WinAPI]::GetWindowText($hwnd, $title, 256)
  $t = $title.ToString().Trim()
  if ($t -ne "" -and ($t -like "*Claude*" -or $t -like "*claude*")) {
    [System.Runtime.InteropServices.Marshal]::WriteIntPtr($lParam, $hwnd)
    return $false  # 找到就停
  }
  return $true
}
$foundPtr = [System.Runtime.InteropServices.Marshal]::AllocHGlobal(8)
[System.Runtime.InteropServices.Marshal]::WriteIntPtr($foundPtr, [IntPtr]::Zero)
[WinAPI]::EnumWindows($callback, $foundPtr)
$found = [System.Runtime.InteropServices.Marshal]::ReadIntPtr($foundPtr)
[System.Runtime.InteropServices.Marshal]::FreeHGlobal($foundPtr)

if ($found -ne [IntPtr]::Zero) {
  [WinAPI]::ShowWindow($found, 9)    # SW_RESTORE
  [WinAPI]::SwitchToThisWindow($found, $true)
  exit 0
}

# 策略 2: 按类名查找 Windows Terminal
$classes = @("CASCADIA_HOSTING_WINDOW_CLASS", "ConsoleWindowClass", "mintty", "WindowsTerminal")
$callback2 = [WinAPI+EnumWindowsProc]{
  param($hwnd, $lParam)
  if (-not [WinAPI]::IsWindowVisible($hwnd)) { return $true }
  $cls = New-Object System.Text.StringBuilder 256
  [WinAPI]::GetClassName($hwnd, $cls, 256)
  $c = $cls.ToString().Trim()
  foreach ($targetClass in $classes) {
    if ($c -eq $targetClass) {
      [System.Runtime.InteropServices.Marshal]::WriteIntPtr($lParam, $hwnd)
      return $false
    }
  }
  return $true
}
$foundPtr2 = [System.Runtime.InteropServices.Marshal]::AllocHGlobal(8)
[System.Runtime.InteropServices.Marshal]::WriteIntPtr($foundPtr2, [IntPtr]::Zero)
[WinAPI]::EnumWindows($callback2, $foundPtr2)
$found2 = [System.Runtime.InteropServices.Marshal]::ReadIntPtr($foundPtr2)
[System.Runtime.InteropServices.Marshal]::FreeHGlobal($foundPtr2)

if ($found2 -ne [IntPtr]::Zero) {
  [WinAPI]::ShowWindow($found2, 9)
  [WinAPI]::SwitchToThisWindow($found2, $true)
}
`;

  try {
    spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
      timeout: 3000,
      stdio: 'pipe',
    });
  } catch (_) {
    // 窗口聚焦失败不影响主流程
  }
}

module.exports = { show };
