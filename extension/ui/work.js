'use strict';

if (window !== top) {
  let binding;
  chrome.commands.getAll().then(all => { binding = all.find(c => c.name === 'toggle-boss-mode')?.shortcut; });
  addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyB' &&
        (!binding || /^(alt\+|option\+|⌥)b$/i.test(binding.replace(/\s/g, '')))) {
      e.preventDefault();
      if (!e.repeat) parent.postMessage('flow-work-close', '*');
    }
  });
} else chrome.tabs.getCurrent().then(tab => {
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message.type !== 'flow-work-return' || message.tabId !== tab.id) return;
    reply(true);
    if (tab.openerTabId != null) {
      chrome.tabs.update(tab.openerTabId, {active:true}).catch(() => {}).finally(() => window.close());
    } else window.close();
  });
});

const tasks = [
  ['需求范围确认','林悦',1,'已完成',100,'已同步验收标准和交付范围'],
  ['埋点清单整理','周洋',1,'已完成',100,'补齐来源字段说明'],
  ['移动端交互稿','陈思',2,'已完成',100,'评审意见已合并'],
  ['数据接口联调','王哲',3,'进行中',80,'核对分页及空数据返回值'],
  ['订单明细导出','林悦',3,'进行中',65,'批量导出耗时待确认'],
  ['渠道转化看板','周洋',4,'待确认',50,'与运营确认去重口径'],
  ['消息中心改版','陈思',4,'进行中',45,'补充异常状态文案'],
  ['灰度名单整理','徐宁',4,'待确认',35,'等待各区域反馈'],
  ['回归测试','许言',5,'进行中',20,'优先覆盖下单及退款流程'],
  ['上线通知','徐宁',5,'未开始',0,'发布窗口确认后同步'],
  ['使用手册更新','陈思',5,'未开始',0,'替换新版界面截图'],
  ['交付验收','林悦',5,'未开始',0,'汇总测试报告及遗留问题']
];
const body = document.querySelector('tbody');
const filter = document.querySelector('select');
const date = new Date();
date.setDate(date.getDate() - ((date.getDay() + 6) % 7));

function format(cell) {
  if (cell.cellIndex === 4) cell.dataset.state = cell.textContent;
  if (cell.cellIndex === 5) {
    const value = parseFloat(cell.textContent);
    cell.style.setProperty('--progress', (value >= 0 && value <= 100 ? value : 0) + '%');
  }
}

function applyFilter() {
  let count = 0;
  for (const row of body.rows) {
    row.hidden = filter.selectedIndex > 0 && row.cells[4].textContent !== filter.value;
    if (!row.hidden && row.cells[1].textContent) count++;
  }
  document.querySelector('#count').textContent = count + ' 项任务';
}

for (let i = 0; i < 60; i++) {
  const row = body.insertRow();
  row.append(document.createElement('th'));
  row.cells[0].textContent = i + 2;
  const values = tasks[i] || Array(6).fill('');
  if (tasks[i]) {
    const day = new Date(date);
    day.setDate(day.getDate() + values[2] - 1);
    values[2] = (day.getMonth() + 1) + '月' + day.getDate() + '日';
    values[4] += '%';
  }
  for (const value of values) {
    const cell = row.insertCell();
    cell.contentEditable = 'plaintext-only';
    cell.textContent = value;
    format(cell);
  }
}
body.oninput = e => format(e.target);
body.onfocusout = applyFilter;
body.onkeydown = e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  let next = e.target.parentElement.nextElementSibling;
  while (next?.hidden) next = next.nextElementSibling;
  next?.cells[e.target.cellIndex].focus();
};
filter.onchange = applyFilter;
applyFilter();
