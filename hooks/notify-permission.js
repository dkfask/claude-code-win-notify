'use strict';

const notify = require('./lib/notify');
const fs = require('fs');

function main() {
  let tool = '';
  let detail = '';

  // 尝试解析 stdin
  try {
    const stdin = fs.readFileSync(0, 'utf-8').trim();
    if (stdin) {
      const data = JSON.parse(stdin);
      // PermissionRequest 事件的数据可能在不同版本中字段名不同
      tool = data.tool || data.data?.tool || data.action || '';
      const rawDetail = data.command || data.data?.command
           || data.path || data.data?.path
           || data.url || data.data?.url
           || data.description || data.data?.description
           || '';
      detail = typeof rawDetail === 'string' ? rawDetail : String(rawDetail || '');
    }
  } catch (_) {
    // 解析失败，使用兜底文案
  }

  const title = '⚠️ Claude Code · 需要确认';

  let body = '';
  if (tool) body += `🔧 工具: ${tool}`;
  if (detail) {
    // 截断过长的命令/路径
    const maxLen = 80;
    const truncated = detail.length > maxLen ? detail.slice(0, maxLen) + '...' : detail;
    body += `\n📝 ${truncated}`;
  }
  if (!body) body = '请在终端中查看并确认';

  notify.show(title, body, { id: `perm-${tool || 'unknown'}`, timeout: 10 });
}

try {
  main();
} catch (err) {
  console.error('[notify-permission] unexpected error:', err.message);
}
