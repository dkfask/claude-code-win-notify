'use strict';

const notify = require('./lib/notify');
const fs = require('fs');

function main() {
  let taskDesc = '';
  let duration = '';

  try {
    const stdin = fs.readFileSync(0, 'utf-8').trim();
    if (stdin) {
      const data = JSON.parse(stdin);
      const task = data.task || data.data?.task || data.taskName || data.name || '';
      const dur = data.duration || data.data?.duration || data.durationMs || data.data?.durationMs;

      taskDesc = typeof task === 'string' ? task : (task.description || task.title || '');
      if (dur) {
        const sec = Math.round(Number(dur) / 1000);
        if (isFinite(sec)) {
          if (sec >= 60) {
            duration = `${Math.floor(sec / 60)}分${sec % 60}秒`;
          } else {
            duration = `${sec}秒`;
          }
        }
      }
    }
  } catch (_) {
    // stdin 解析失败，使用兜底文案
  }

  const title = '✅ Claude Code · 任务完成';
  const body = `📋 ${taskDesc || '任务已完成'}` + (duration ? `\n⏱ 耗时: ${duration}` : '');

  notify.show(title, body, { id: `task-${taskDesc || Date.now()}` });
}

try {
  main();
} catch (err) {
  console.error('[notify-task] unexpected error:', err.message);
}
