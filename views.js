import { types, accountTypes, frequencies } from './catalog.js';
import { today, shiftMonth, money, totals, balances, spending, groupOf, categoryOf, accountOf, categoryLabel, debtRemaining,
  newestFirst, dateAndTime, savingOf, savingTotals, savingCalendar, wallpaperPages } from './store.js';
import { occurrence } from './schedule.js';
import { releases } from './releases.js';
import { android } from './native.js';

const glyphs = {
  overview:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  records:'<path d="M6 3h12a2 2 0 0 1 2 2v15l-4-2-4 2-4-2-4 2V5a2 2 0 0 1 2-2Z"/><path d="M8 8h8M8 12h6"/>',
  reports:'<path d="M4 20h16M7 16V9m5 7V4m5 12v-4"/>',
  plan:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4m8-4v4M8 15h3m2 0h3"/>',
  settings:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  expense:'<circle cx="12" cy="12" r="8"/><path d="M8.5 12h7"/>',
  income:'<circle cx="12" cy="12" r="8"/><path d="M8.5 12h7M12 8.5v7"/>',
  transfer:'<path d="M3 8h16m-4-4 4 4-4 4m6 4H5m4 4-4-4 4-4"/>',
  debts:'<path d="M12 4v16M5 7h14M7 7l-3 7h6L7 7Zm10 0-3 7h6l-3-7ZM8 20h8"/>',
  refund:'<path d="M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10h-3"/>',
  wallet:'<path d="M19 7V5H6a2 2 0 0 0 0 4h14v11H6a2 2 0 0 1-2-2V7m16 5h-5a2 2 0 0 0 0 4h5"/>',
  categories:'<path d="m3 8 5-5h6l7 7-11 11-7-7Z"/><circle cx="9" cy="8" r="1"/>',
  file:'<path d="M6 3h8l4 4v14H6Zm8 0v5h4M9 12h6m-6 4h6"/>',
  save:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
  upload:'<path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/>',
  guide:'<path d="M4 5h7l1 2 1-2h7v14h-7l-1 1-1-1H4Zm8 2v12"/>',
  phone:'<path d="M20 16.2v2.5a2 2 0 0 1-2.2 2c-7.5-.8-13.7-7-14.5-14.5a2 2 0 0 1 2-2.2h2.5a2 2 0 0 1 2 1.7l.5 2.7a2 2 0 0 1-.6 1.8l-1.1 1.1a13 13 0 0 0 4.1 4.1l1.1-1.1a2 2 0 0 1 1.8-.6l2.7.5a2 2 0 0 1 1.7 2Z"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m3 17 5-4 3 2 4-5 6 6"/>',
  left:'<path d="m14 7-5 5 5 5"/>',
  right:'<path d="m10 7 5 5-5 5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
};
export const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${glyphs[name] ?? glyphs.file}</svg>`;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const fmtMonth = month => month.replace(/-(0?)(\d+)$/, '年$2月');
const fmtDate = date => `${Number(date.slice(5,7))}月${Number(date.slice(8,10))}日`;
const value = amount => `<b class="number">${money(amount)}</b>`;

const titles = {overview:'总览',records:'明细',reports:'统计',plan:'预算',debts:'借出借入',settings:'更多',accounts:'账户',categories:'分类',files:'数据与备份'};
const pageNames={...titles,months:'月份总览',updates:'版本更新',savings:'定期存款','saving-detail':'存款详情',
  'report-detail':'统计明细',ledgers:'独立账本',appearance:'页面外观',auto:'自动记账'};
export const tabs = ['overview','records','reports','plan','debts','ledgers','settings'];
export const wallpaperPageNames = Object.fromEntries(wallpaperPages.map(id=>[id,pageNames[id]]));
const isSelected = (a,b) => a === b ? ' selected' : '';
const selected = (a,b) => `aria-pressed="${a===b}"`;
const button = (text, action, type='secondary', id='') =>
  `<button type="button" class="button ${type}" data-action="${action}" data-focus-key="${action}-${esc(id)}"${id ? ` data-id="${esc(id)}"` : ''}>${text}</button>`;
export const option = (id,label,chosen) => `<option value="${esc(id)}"${isSelected(id,chosen)}>${esc(label)}</option>`;
export const label = (text, content, cls='') => `<label class="field ${cls}"><span>${text}</span>${content}</label>`;
export const dateInput = (name, date, required = true, id='') =>
  `<input type="date" name="${name}"${id?` id="${id}"`:''} value="${esc(date)}" min="2000-01-01" max="2099-12-31"${required?' required':''}>`;
export const amountInput = (amount, required = true) =>
  `<input name="amount" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${amount == null ? '' : (amount/100).toFixed(2)}"${required?' required':''}>`;
export const textInput = (name, text, limit, required=false, placeholder='') =>
  `<input name="${name}" value="${esc(text)}" maxlength="${limit}" placeholder="${esc(placeholder)}"${required?' required':''}>`;
export const optionMap = (values, chosen) => Object.entries(values).map(([id,label]) => option(id,label,chosen)).join('');

function header(title, subtitle='', control='') {
  return `<div class="page-head"><div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${control}</div>`;
}
function panelHead(title, control='') {
  return `<header class="panel-head"><h2>${title}</h2>${control}</header>`;
}
export function empty(glyph, title, description='', control='') {
  return `<div class="empty"><div class="empty-mark">${icon(glyph)}</div><h3>${title}</h3>${description?`<p>${description}</p>`:''}${control}</div>`;
}
function setting(glyph,title,subtitle,action,target='') {
  const inner = `<span class="quick-icon">${icon(glyph)}</span><span><b>${title}</b><small>${subtitle}</small></span>`;
  return target ? `<a class="setting" href="${target}">${inner}</a>` : `<button type="button" class="setting" data-action="${action}">${inner}</button>`;
}

export function navSection(page) {
  return ['accounts','categories','files','updates','savings','saving-detail','appearance','auto'].includes(page) ? 'settings' :
    page==='report-detail' ? 'reports' : page;
}

export function nav(page, mobile) {
  const current=navSection(page);
  const link = tab => `<a href="#${tab}"${current===tab?' aria-current="page"':''} aria-label="${pageNames[tab]}">${icon(tab==='ledgers'?'wallet':tab)}<span>${mobile && tab==='ledgers'?'账本':mobile && tab==='debts'?'借还':pageNames[tab]}</span></a>`;
  if (!mobile) return tabs.map(link).join('');
  return [link('overview'),link('records'),link('reports'),`<button data-action="new" type="button"><span class="tab-plus">${icon('plus')}</span><span>记一笔</span></button>`,link('debts'),link('ledgers'),link('settings')].join('');
}

function periodArrows(unit, previous, middle, next, action='period') {
  return `<div class="period"><button type="button" data-action="${action}" data-focus-key="${action}--1" data-id="-1" aria-label="上一${unit}"${previous?'':' disabled'}>${icon('left')}</button>${middle}<button type="button" data-action="${action}" data-focus-key="${action}-1" data-id="1" aria-label="下一${unit}"${next?'':' disabled'}>${icon('right')}</button></div>`;
}

function period(month, yearMode=false) {
  if (yearMode) {
    const year=month.slice(0,4);
    return periodArrows('年',year!=='2000',`<time datetime="${year}">${year}年</time>`,year!=='2099');
  }
  const trigger=`<button type="button" class="month-trigger" data-action="open-months" aria-label="${fmtMonth(month)}，打开月份总览"><time datetime="${month}">${fmtMonth(month)}</time>${icon('down')}</button>`;
  return periodArrows('月',month!=='2000-01',trigger,month!=='2099-12');
}
export function accountOptions(book, chosen, emptyLabel='', excluded='') {
  return (emptyLabel ? option('',emptyLabel,chosen) : '') + book.accounts
    .filter(a => a.id !== excluded && (!a.archived || a.id === chosen))
    .map(a => option(a.id,a.name + (a.archived ? '（已归档）' : ''),chosen)).join('');
}
export function categoryOptions(book, type, chosen='', emptyLabel='请选择分类') {
  const kind = type === 'income' ? 'income' : 'expense';
  const optionsByGroup = new Map();
  for (const category of book.categories) {
    if (category.archived && category.id !== chosen) continue;
    const markup = option(category.id,category.name + (category.archived ? '（已归档）' : ''),chosen);
    optionsByGroup.set(category.group,(optionsByGroup.get(category.group) ?? '') + markup);
  }
  return option('',emptyLabel,chosen) + book.groups.filter(group => group.type === kind).map(group => {
    const available = optionsByGroup.get(group.id);
    return available ? `<optgroup label="${esc(group.name)}">${available}</optgroup>` : '';
  }).join('');
}
export const groupOptions = (book,chosen,kind) => book.groups.filter(g => !kind || g.type===kind)
  .map(g => option(g.id,`${g.name}${kind ? '' : ' · ' + types[g.type]}`,chosen)).join('');

export function entryRow(book, entry, selection=null) {
  const category = categoryOf(book,entry.category);
  const title = entry.note || (entry.type === 'transfer' ? '账户转账' : category.name);
  const from = accountOf(book,entry.account).name;
  const account = entry.to ? `${from} → ${accountOf(book,entry.to).name}` : from;
  const details = [fmtDate(entry.date),entry.time,entry.type === 'refund' ? `退款 · ${category.name}` : category?.name,account].filter(Boolean).join(' · ');
  const attachments=entry.attachments ?? [];
  const photos=attachments.filter(item=>item.type.startsWith('image/') ||
    ((!item.type || item.type==='application/octet-stream') && /\.(?:avif|bmp|gif|heic|heif|jpe?g|png|svg|tiff?|webp)$/i.test(item.name))).length;
  const files=attachments.length-photos;
  const attachmentLabel=[photos?`图片 ${photos}`:'',files?`文件 ${files}`:''].filter(Boolean).join(' · ');
  const badge=attachmentLabel?`<span class="entry-attachments">${icon(photos?'photo':'file')}<span>${attachmentLabel}</span></span>`:'';
  const symbol = entry.type === 'expense' ? '−' : entry.type === 'transfer' ? '' : '+';
  const mark = entry.type === 'transfer' ? icon('transfer') : esc(groupOf(book,category.group).icon);
  const body=`<span><span class="entry-title">${esc(title)}</span><span class="entry-caption">${esc(details)}</span>${badge}</span>
    <strong class="number ${symbol==='+'?'positive':''}">${symbol}${money(entry.amount)}</strong>`;
  if (selection) {
    return `<label class="transaction record-pick">
      <input type="checkbox" data-select-entry="${entry.id}" aria-label="选中 ${esc(title)}${attachmentLabel?`，${attachmentLabel}`:''}"${selection.has(entry.id)?' checked':''}>${body}</label>`;
  }
  return `<button class="transaction" type="button" data-action="entry" data-id="${entry.id}">
    <span class="tx-icon">${mark}</span>${body}</button>`;
}

const colors = ['#3e7859','#90a94b','#5076a2','#ba845a','#846c9f','#c09b49','#5a928f','#bd727a'];
function reportPeriodName(key) {
  if (key==='all') return '全部时间';
  if (key.length===4) return `${key}年`;
  if (key.length===10) return `${key.slice(0,4)}年${fmtDate(key)}`;
  return fmtMonth(key);
}
const reportAction=(type,period='',group='')=>
  `data-action="report-detail" data-id="${type}" data-report-period="${esc(period)}" data-report-group="${esc(group)}"`;

function breakdown(book, entries, period='') {
  const rows = [...spending(book,entries)].filter(([,amount]) => amount!==0).sort((a,b) => b[1]-a[1]);
  if (!rows.length) return empty('reports','暂无分类支出','记录支出后，这里会显示各分类组的金额。');
  const sum = rows.reduce((total,[,amount]) => total+Math.max(0,amount),0);
  let cursor=0;
  const stops=[];
  const sectors=[];
  const items = rows.map(([group,amount],index) => {
    const percent = sum ? Math.max(0,amount)*100/sum : 0;
    const name=groupOf(book,group).name;
    const color=colors[index % colors.length];
    if (percent) {
      stops.push(`${color} ${cursor}% ${cursor+percent}%`);
      cursor+=percent;
      sectors.push([cursor,group]);
    }
    const body=`<span><i class="category-dot" style="background:${color}"></i> ${esc(name)}</span><span>${amount<0?'净退款':Math.round(percent)+'%'}</span><strong class="number">${money(amount)}</strong>`;
    return `<li>${period?`<button type="button" class="category-line" ${reportAction('expense',period,group)}>${body}${icon('right')}</button>`:
      `<div class="category-line">${body}</div>`}</li>`;
  }).join('');
  const ring = period && stops.length ? `<button type="button" class="donut" ${reportAction('expense',period)}
    data-report-sectors="${esc(JSON.stringify(sectors))}" aria-label="查看净支出账单" style="background:conic-gradient(${stops.join(',')})"><b>支出占比</b></button>` : '';
  return ring+`<ul class="category-list">${items}</ul>`;
}

function budgetRow(book,budget,monthEntries,edit=false) {
  const spent = budget.group ? spending(book,monthEntries).get(budget.group) ?? 0 : totals(monthEntries).expense;
  const percent = spent / budget.amount * 100;
  const remaining = budget.amount - spent;
  const labelText = budget.group ? esc(groupOf(book,budget.group).name) : '月度总预算';
  return `<div class="budget-row"><div class="budget-top"><b>${labelText}</b><span class="number">${money(spent)} / ${money(budget.amount)}</span></div>
    <div class="progress${percent>100?' over':''}" role="meter" aria-label="${labelText}使用比例" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.max(0,Math.min(100,Math.round(percent)))}"><span style="width:${Math.max(0,Math.min(100,percent))}%"></span></div>
    <div class="budget-foot"><span class="${remaining<0?'negative':''} number">${remaining<0?'超出':'剩余'} ${money(Math.abs(remaining))}</span>${edit?button('编辑','budget','neutral',budget.id):`<span>${Math.round(percent)}%</span>`}</div></div>`;
}
const latest = entries => entries.sort(newestFirst);
const monthly = (book,month) => book.entries.filter(entry => entry.date.startsWith(month));

function monthOverview(book,ui) {
  const year=ui.monthOverviewYear;
  const current=today().slice(0,7);
  const groups=Array.from({length:12},()=>[]);
  for (const entry of book.entries) {
    if (entry.date.startsWith(String(year))) groups[Number(entry.date.slice(5,7))-1].push(entry);
  }
  const tiles=groups.map((entries,index)=>{
    const month=`${year}-${String(index+1).padStart(2,'0')}`;
    const {income,expense,net}=totals(entries);
    const selected=ui.month===month;
    const header=`<span class="month-tile-head"><strong>${index+1}月</strong>${month===current?'<span class="chip">本月</span>':''}</span>`;
    const figures=`<span class="month-net"><small>结余</small><b class="number">${money(net)}</b></span><span class="month-amounts"><span>收入 <b class="number">${money(income)}</b></span><span>净支出 <b class="number">${money(expense)}</b></span></span>`;
    return `<button type="button" class="panel month-tile" data-action="select-month" data-id="${month}" aria-pressed="${selected}">${header}${entries.length?figures:'<span class="muted">暂无账目</span>'}</button>`;
  }).join('');
  const yearControl=periodArrows('年',year>2000,`<time datetime="${year}">${year}年</time>`,year<2099,'month-year');
  return header('月份总览','查看全年收支，选择月份进入',yearControl) +
    `<div class="inline-actions">${button('返回','close-months','neutral')}${button('回到本月','select-month','secondary',current)}</div>
     <section class="month-grid" aria-label="${year}年各月收支">${tiles}</section>`;
}

function overview(book, ui) {
  const entries = monthly(book,ui.month);
  const {income,expense,net} = totals(entries);
  const quick = Object.entries(types).map(([key,title]) =>
    `<button type="button" data-action="new" data-id="${key}"><span class="quick-icon">${icon(key)}</span>${title}</button>`).join('');
  const assets = [...balances(book,today()).values()].reduce((sum,amount) => sum+amount,0);
  const shown = latest([...entries].reverse()).slice(0,5);
  const budgets = book.budgets.filter(b => b.month===ui.month).sort((a,b) => Number(!!a.group)-Number(!!b.group));
  const savings=savingSnapshot(book);
  const hasPlans=savings.plans.length>0;
  return header('总览','查看当月收支、预算和账户余额',period(ui.month)) + `
    <a class="saving-entry" href="#savings">
      <span class="saving-entry-icon">${icon('wallet')}</span>
      <span class="saving-entry-title"><strong>定期存款</strong><small>${hasPlans?'已存 '+money(savings.total.actual):'设置每日存款计划'}</small></span>
      ${hasPlans?`<span class="saving-entry-pending"><small>累计待存</small>${value(savings.total.pending)}</span>`:''}
      ${icon('right')}
    </a>
    <div class="top-grid">
      <section class="balance-card" aria-label="当月收支">
        <div class="balance-title">本期结余</div><div class="balance-value number">${money(net)}</div>
        <div class="balance-row"><div><span>${icon('income')}收入</span><b class="number income">${money(income)}</b></div>
        <div><span>${icon('expense')}净支出</span>${value(expense)}</div></div>
      </section>
      <section class="panel quick-panel">
        <div class="quick-heading"><h2>快速记账</h2>${button('批量记账','batch','secondary')}</div>
        <div class="quick-actions">${quick}</div>
        <a class="asset-inline" href="#accounts"><span>当前账户净余额</span>${value(assets)}</a>
      </section>
    </div>
    <div class="lower-grid">
      <section class="panel">${panelHead('最近明细','<a href="#records">查看全部</a>')}
      ${shown.length ? `<div class="transactions">${shown.map(e=>entryRow(book,e)).join('')}</div>` : empty('records','这个月还没有记录','从一笔支出或收入开始。',button('记一笔','new','primary'))}</section>
      <div class="summary-stack">
        <section class="panel">${panelHead('预算进度','<a href="#plan">查看预算</a>')}${budgets.length ? budgets.slice(0,3).map(b=>budgetRow(book,b,entries)).join('') : empty('plan','本月还没有预算','可以设置总预算，也可以单独给餐饮、交通等分类组设上限。',button('设置预算','budget','secondary'))}</section>
        <section class="panel">${panelHead('支出分布','<a href="#reports">查看统计</a>')}${breakdown(book,entries)}</section>
      </div>
    </div>`;
}

export function filtered(book, ui) {
  const f = ui.filter;
  const query = f.query.trim().toLowerCase();
  return latest([...book.entries].reverse().filter(entry =>
    (f.all || entry.date.startsWith(ui.month)) &&
    (!f.type || entry.type===f.type) &&
    (!f.account || [entry.account,entry.to].includes(f.account)) &&
    (!f.group || categoryOf(book,entry.category)?.group===f.group) &&
    (!f.attachments || entry.attachments?.length) &&
    (!query || [entry.note,categoryLabel(book,entry.category),accountOf(book,entry.account)?.name,accountOf(book,entry.to)?.name,(entry.amount/100).toFixed(2), String(entry.amount/100),dateAndTime(entry)]
      .some(item => String(item ?? '').toLowerCase().includes(query)) ||
      (entry.attachments ?? []).some(item=>item.name.toLowerCase().includes(query)))));
}

function datedRows(book,entries,selection=null) {
  const groups=new Map();
  for (const entry of entries) {
    if (!groups.has(entry.date)) groups.set(entry.date,[]);
    groups.get(entry.date).push(entry);
  }
  return [...groups].map(([day,rows]) => `<section class="date-group"><h3 class="date-heading">${day}</h3>
    <div class="transactions">${rows.map(e=>entryRow(book,e,selection)).join('')}</div></section>`).join('');
}

export function recordsList(book,ui) {
  const list = filtered(book,ui);
  const visible = list.slice(0,ui.limit);
  const selection=ui.entrySelection;
  const actions=selection ? button('退出多选','select-entries','neutral') : list.length?
    button('多选','select-entries')+button('导出当前结果','export-filter','neutral') : '';
  const toolbar=selection?`<div class="record-selection">
      <span id="selection-summary" role="status">已选 ${selection.size} 笔</span>
      <button type="button" class="button neutral" data-action="select-visible" data-focus-key="select-visible"${visible.length?'':' disabled'}>${visible.length && visible.every(entry=>selection.has(entry.id))?'取消全选':'全选已显示'}</button>
      <button type="button" class="button primary" data-action="bulk-datetime" data-focus-key="bulk-datetime"${selection.size?'':' disabled'}>批量改时间</button>
    </div>`:'';
  return `<div class="panel-head" data-count="${list.length}" data-shown="${visible.length}"><h2>账目 <span class="muted">· ${list.length} 笔</span></h2><div class="actions">${actions}</div></div>` + toolbar + (list.length
    ? datedRows(book,visible,selection)
    : empty('records','没有匹配的账目','可以换个筛选条件，或者记一笔。')) +
    (list.length>visible.length ? `<div class="section-gap">${button('显示更多','load-more','secondary')}</div>` : '');
}
function records(book,ui) {
  const {query,type,account,group,all,attachments} = ui.filter;
  return header('明细','搜索、筛选和编辑账目',period(ui.month)) +
    `<div class="inline-actions"><div class="segments" role="group" aria-label="明细时间范围"><button data-action="filter-scope" data-id="month" ${selected(all,false)}>所选月份</button><button data-action="filter-scope" data-id="all" ${selected(all,true)}>全部记录</button></div>${button('＋ 记一笔','new','primary')}${button('批量记账','batch','secondary')}${button('账户转账','new','secondary','transfer')}</div>
      <div class="filter">
        <input id="filter-query" data-filter="query" aria-label="搜索备注、金额、分类或附件名" placeholder="搜账目或附件名" value="${esc(query)}" type="search">
        <select data-filter="type" aria-label="收支类型">${option('','全部类型',type)+optionMap(types,type)}</select>
        <select data-filter="account" aria-label="账户">${option('','全部账户',account)+book.accounts.map(a=>option(a.id,a.name,account)).join('')}</select>
        <select data-filter="group" aria-label="分类组">${option('','全部分类组',group)+groupOptions(book,group)}</select>
        <button class="button neutral attachment-filter" type="button" data-action="filter-attachments" ${selected(Boolean(attachments),true)}>${icon('file')}只看有附件</button>
      </div>
      <section class="panel" id="records-list">${recordsList(book,ui)}</section>`;
}

function reportBars(book, month, range) {
  const yearly=range==='year';
  const all=range==='all';
  const end = yearly ? `${month.slice(0,4)}-12` : month;
  const count = yearly ? 12 : 6;
  const byYear=new Map();
  if (all) for (const entry of book.entries) {
    const year=entry.date.slice(0,4);
    if (!byYear.has(year)) byYear.set(year,[]);
    byYear.get(year).push(entry);
  }
  const data=all ? [...byYear.keys()].sort().map(key=>({key,...totals(byYear.get(key))})) : Array.from({length:count},(_,index)=>{
    const key=shiftMonth(end,index-count+1);
    return {key,...totals(monthly(book,key))};
  });
  if (!data.length) return empty('reports','暂无收支记录');
  const max = Math.max(1,...data.flatMap(row=>[row.income,row.expense]));
  const bar=(key,type,title,amount)=>`<button type="button" class="report-bar" ${reportAction(type,key)}
    aria-label="${reportPeriodName(key)} ${title} ${money(amount)}"><i class="bar ${type}" style="height:${Math.max(0,amount)*100/max}%"></i></button>`;
  const plot=data.map(({key,income,expense})=>
    `<div class="bar-cell"><div class="bar-area">${bar(key,'income','收入',income)}${bar(key,'expense','净支出',expense)}</div>
    <button type="button" class="report-month" ${reportAction('balance',key)} aria-label="${reportPeriodName(key)}收支明细">${all?key:`${Number(key.slice(5))}月`}</button></div>`).join('');
  const grid=all ? `class="bars all-time-bars" style="--report-years:${data.length}"` : `class="bars${yearly?' year-bars':''}"`;
  return `<div ${grid}>${plot}</div><div class="legend"><span><i class="income"></i>收入</span><span><i></i>净支出</span></div>`;
}
function dailyReportPanel(book,entries,date) {
  const rows=latest(entries.filter(entry=>entry.type!=='transfer').reverse());
  const more=rows.length>5 ? `<button type="button" class="link-button" ${reportAction('balance',date)}>查看全部</button>` : '';
  const summary=panelHead(`当日账单 <span class="muted">· ${rows.length} 笔</span>`,more);
  return summary+(rows.length
    ? `<div class="transactions">${rows.slice(0,5).map(entry=>entryRow(book,entry)).join('')}</div>`
    : empty('records','当天没有收支记录'));
}

function reports(book,ui) {
  const all=ui.reportRange==='all';
  const yearly=ui.reportRange==='year';
  const daily=ui.reportRange==='day';
  const reportDay=ui.reportDay ?? today();
  const periodKey=all ? 'all' : daily ? reportDay : yearly ? ui.month.slice(0,4) : ui.month;
  const entries=all ? book.entries : book.entries.filter(entry=>entry.date.startsWith(periodKey));
  const {income,expense,net} = totals(entries);
  const metric=(text,type,amount)=>`<button type="button" class="panel metric report-metric" ${reportAction(type,periodKey)}><span>${text}${icon('right')}</span>${value(amount)}</button>`;
  const ranges=[['day','按日'],['month','按月'],['year','按年'],['all','全部时间']].map(([id,title])=>
    `<button type="button" data-action="report-range" data-focus-key="range-${id}" data-id="${id}" ${selected(ui.reportRange,id)}>${title}</button>`).join('');
  const prefix=all?'累计':daily?'当日':'';
  const dateControl=daily ? `<div class="inline-actions report-date">
    ${periodArrows('天',reportDay!=='2000-01-01',`<input type="date" id="report-day" aria-label="统计日期" value="${reportDay}" min="2000-01-01" max="2099-12-31" required>`,reportDay!=='2099-12-31','report-day-shift')}
    ${button('今天','report-today','neutral')}</div>` : '';
  const trendTitle=all?'历年收支':yearly?'全年趋势':'近 6 个月趋势';
  const summary=daily ? dailyReportPanel(book,entries,reportDay) : panelHead(trendTitle)+reportBars(book,ui.month,ui.reportRange);
  return header('统计',daily?'日总结':all?'当前账本的全部收支':'查看收支趋势和分类支出',all||daily?'':period(ui.month,yearly)) +
    `<div class="inline-actions"><div class="segments" role="group" aria-label="统计范围">${ranges}</div></div>
     ${dateControl}
     <div class="metric-grid">${metric(prefix+'收入','income',income)}${metric('净支出','expense',expense)}${metric(prefix+'结余','balance',net)}</div>
     <div class="lower-grid"><section class="panel">${summary}</section><section class="panel">${panelHead('分类支出')}${breakdown(book,entries,periodKey)}</section></div>`;
}

function reportDetail(book,ui) {
  const back=button('返回统计','back-report','neutral');
  const scope=ui.reportDetail;
  if (!scope) return header('统计明细','',back);
  const {period,kind,group}=scope;
  const entries=latest([...book.entries].reverse().filter(entry=>(period==='all' || entry.date.startsWith(period)) &&
    (kind==='income'?entry.type==='income':kind==='expense'?['expense','refund'].includes(entry.type):entry.type!=='transfer') &&
    (!group || categoryOf(book,entry.category)?.group===group)));
  const title=groupOf(book,group)?.name ?? {income:'收入',expense:'净支出',balance:'收支'}[kind];
  const summary=totals(entries);
  const amount=summary[kind==='balance'?'net':kind];
  const rows=entries.slice(0,ui.drillLimit);
  const periodName=reportPeriodName(period);
  return header(`${esc(title)}明细`,periodName,back)+`<section class="panel">
    ${panelHead(`${periodName} · ${entries.length} 笔`,value(amount))}
    ${rows.length?datedRows(book,rows):empty('records','该范围没有账目')}
    ${entries.length>rows.length?`<div class="section-gap">${button('显示更多','more-report')}</div>`:''}</section>`;
}

function plan(book,ui) {
  const budgets=book.budgets.filter(b=>b.month===ui.month).sort((a,b)=>Number(!!a.group)-Number(!!b.group));
  const entries=monthly(book,ui.month);
  const rules=book.rules.map(rule=>{
    const date=occurrence(rule,rule.next);
    const finished=rule.count!==null && rule.next>=rule.count || rule.end && date>rule.end;
    const next=finished?'已结束':rule.paused?'已暂停':`下一笔 ${date}`;
    return `<div class="manage-row"><div><h3>${esc(rule.name)}</h3><p>${frequencies[rule.frequency]} · ${types[rule.type]} ${money(rule.amount)} · ${next}</p></div><div class="actions">${button('编辑','rule','neutral',rule.id)}</div></div>`;
  }).join('');
  return header('预算与周期','管理本期预算、订阅和固定收支',period(ui.month)) +
    `<div class="top-grid">
    <section class="panel">${panelHead('本期预算',button('新增','budget','secondary'))}
    ${budgets.length?budgets.map(b=>budgetRow(book,b,entries,true)).join(''):empty('plan','本月还没有预算','可设置总预算，也可单独限制某个分类组。')}
    </section>
    <section class="panel">${panelHead('周期账单',button('新增','rule','secondary'))}
    ${rules || empty('plan','暂无周期账单','适用于房租、会员、工资和分期。到期后打开账本时入账。')}</section></div>`;
}

function savingSummary(result) {
  return `<div class="metric-grid saving-metrics">${[
    ['今日应存',result.todayDue],['累计应存',result.due],['累计待存',result.pending],
  ].map(([title,amount])=>`<section class="panel metric"><span>${title}</span>${value(amount)}</section>`).join('')}</div>`;
}

function savingSnapshot(book) {
  const date=today();
  const byPlan=new Map();
  for (const deposit of book.savingDeposits) {
    if (!byPlan.has(deposit.plan)) byPlan.set(deposit.plan,[]);
    byPlan.get(deposit.plan).push(deposit);
  }
  const total={todayDue:0,due:0,actual:0,pending:0};
  const plans=book.savings.map(plan=>{
    const result=savingTotals(plan,byPlan.get(plan.id) ?? [],date);
    for (const key of Object.keys(total)) total[key]+=result[key];
    return {plan,result};
  });
  return {date,total,plans};
}

function savings(book) {
  const {date,total,plans}=savingSnapshot(book);
  const rows=plans.map(({plan,result})=>{
    const status=plan.start>date?'未开始':plan.end && plan.end<date?'已结束':'进行中';
    return `<div class="manage-row saving-row">
      <div><h3>${esc(plan.name)}</h3><p>${status} · 每日 ${money(plan.daily)}</p><p>已存 ${money(result.actual)} · 待存 ${money(result.pending)}</p></div>
      <div class="actions">${button('查看明细','saving-detail','neutral',plan.id)}${button('记存入','saving-deposit','secondary',plan.id)}</div></div>`;
  }).join('');
  return header('定期存款','按天累计应存和待存',button('新增计划','saving','primary'))+
    `<section class="balance-card saving-total"><div class="balance-title">存款总量（累计实存）</div><div class="balance-value number">${money(total.actual)}</div></section>`+
    savingSummary(total)+`<section class="panel section-gap">${panelHead('存款计划')}
      ${rows||empty('wallet','还没有存款计划','设置每日金额和开始日期，账本就会自动累计应存。')}</section>`;
}

function savingDetail(book,ui) {
  const plan=savingOf(book,ui.savingDetailId);
  const back=button('返回','back-saving','neutral');
  if (!plan) return header('存款明细','',back)+empty('wallet','这项存款计划已移除');
  const date=today();
  const deposits=latest(book.savingDeposits.filter(item=>item.plan===plan.id).reverse());
  const result=savingTotals(plan,deposits,date);
  const {days,more}=savingCalendar(plan,deposits,date,ui.savingDays);
  const shortDate=date=>`<time datetime="${esc(date)}">${Number(date.slice(5,7))}月${Number(date.slice(-2))}日</time>`
  const calendar=days.map(day=>`<div class="saving-day" role="row">
    <span role="cell">${shortDate(day.date)}</span><span role="cell" class="number">${money(day.due)}</span><span role="cell" class="number">${money(day.deposited)}</span>
    <span role="cell" class="number">${money(day.pending)}</span></div>`).join('');
  const history=deposits.slice(0,ui.depositLimit).map(item=>`<div class="manage-row saving-deposit-row">
    <div><strong>${shortDate(item.date)}</strong>${item.note?`<p>${esc(item.note)}</p>`:''}</div>
    <div class="actions">${value(item.amount)}${button('编辑','edit-saving-deposit','neutral',item.id)}</div></div>`).join('');
  return header(esc(plan.name),'存款明细',back)+`
    <section class="balance-card saving-total"><div class="balance-title">存款总量（累计实存）</div><div class="balance-value number">${money(result.actual)}</div></section>
    ${savingSummary(result)}
    <section class="panel section-gap">${panelHead('计划设置',button('编辑计划','saving','neutral',plan.id))}
      <p class="muted">每日存 ${money(plan.daily)} · ${plan.start} 起${plan.end?` · ${plan.end} 结束`:''}</p></section>
    <section class="panel section-gap">${panelHead('每日存款')}
      ${days.length?`<div class="saving-calendar" role="table" aria-label="每日存款"><div class="saving-day saving-day-head" role="row"><span role="columnheader">日期</span><span role="columnheader">当日应存</span><span role="columnheader">当日实存</span><span role="columnheader">累计待存</span></div>${calendar}</div>`:
        empty('plan','计划还未开始')}
      ${more?`<div class="section-gap">${button('显示更早','more-saving-days')}</div>`:''}</section>
    <section class="panel section-gap">${panelHead('实存记录',button('记存入','saving-deposit','primary',plan.id))}
      ${history||empty('wallet','还没有实存记录')}
      ${deposits.length>ui.depositLimit?`<div class="section-gap">${button('显示更多','more-saving-deposits')}</div>`:''}</section>`;
}

function settings(book,ui) {
  return header('更多','管理账户、分类与本机数据')+`
    <section class="panel">${panelHead('账本管理')}<div class="setting-grid">
    ${setting('wallet','账户','余额、期初金额和账户归档','','#accounts')}
    ${setting('transfer','借出借入','分别查看待收回和待归还的钱','','#debts')}
    ${setting('categories','分类','自定义分类组和二级分类','','#categories')}
    ${setting('plan','预算与周期','分类预算、订阅、分期和固定收支','','#plan')}
    ${setting('wallet','定期存款','设置每日存款，查看应存、待存和实存','','#savings')}
    ${setting('file','数据与备份','完整备份、CSV 和恢复','','#files')}
    ${setting('overview','页面外观','单独设置各页的颜色、图片、动图或视频','','#appearance')}
    ${setting('plan','日常记账提醒',android?(ui.root.dailyCheckIn?.enabled?'每天三次 · 可改时间':'未启用'):'导出每天三次的日历提醒','daily-check-in')}
    ${android?setting('check','自动记账','识别微信、支付宝付款通知','','#auto'):''}
    </div></section>
    <section class="panel section-gap">${panelHead('安装与帮助')}<div class="setting-grid">
    ${android?setting('save','应用信息','版本、更新和离线状态','offline-info'):setting('save','安装到桌面','手机、平板和电脑 · 支持离线','offline-info')}
    ${android?'':setting('save','下载 Android 安装包','三星及安卓 · 从桌面独立打开','', './downloads/daily-ledger-android.apk')}
    ${setting('save','华为／鸿蒙','查看适合本机的安装方式','huawei-install')}
    ${setting('records','版本更新','查看本次及历次改动','','#updates')}
    ${setting('guide','使用手册','安装、记账、预算和换机','', './guide/')}
    </div></section>
    <section class="panel section-gap">${panelHead('联系开发者')}<div class="setting-grid">
    ${setting('phone','手机号','17630276688','','tel:17630276688')}
    ${setting('mail','QQ 邮箱','xzh8868927@qq.com','','mailto:xzh8868927@qq.com')}
    </div></section>`;
}
function updates() {
  const items=releases.map(release=>`
    <section class="panel release-entry">
      <h2>${esc(release.version)} · ${esc(release.title)}</h2>
      <ul>${release.changes.map(change=>`<li>${esc(change)}</li>`).join('')}</ul>
    </section>`).join('');
  return header('版本更新')+`<div class="summary-stack">${items}</div>`;
}
function accounts(book) {
  const result=balances(book,today());
  const rows=book.accounts.map(account=>`<div class="manage-row"><div><h3>${esc(account.name)} ${account.archived?'<span class="chip">已归档</span>':''}</h3>
    <p>${accountTypes[account.type]} · 期初 ${money(account.opening)}</p></div><div class="actions">${value(result.get(account.id))}${button('编辑','account','neutral',account.id)}</div></div>`).join('');
  return header('账户','余额按今天及以前的账目累计',button('新增账户','account','primary'))+
    `<section class="panel">${panelHead('账户净余额',value([...result.values()].reduce((sum,amount)=>sum+amount,0)))}${rows}</section>`;
}
function categories(book,ui) {
  const kind=ui.categoryKind;
  const groups=book.groups.filter(group=>group.type===kind).map(group=>{
    const children=book.categories.filter(cat=>cat.group===group.id);
    return `<details class="group" data-group="${group.id}"${ui.openGroups.has(group.id)?' open':''}><summary><h2>${esc(group.icon)} ${esc(group.name)}</h2> <span class="muted">· ${children.filter(c=>!c.archived).length}</span></summary><section>
      <div class="actions">${button('新增二级分类','category-add','secondary',group.id)}${button('编辑分类组','group','neutral',group.id)}</div>
      ${children.map(cat=>`<div class="manage-row"><h3>${esc(cat.name)} ${cat.archived?'<span class="chip">已归档</span>':''}</h3>${button('编辑','category','neutral',cat.id)}</div>`).join('')}</section></details>`;
  }).join('');
  return header('分类','分类组用于预算，二级分类用于记账',button('新增分类组','group','primary'))+
    `<div class="inline-actions"><div class="segments"><button data-action="category-kind" data-id="expense" ${selected(kind,'expense')}>支出与退款</button><button data-action="category-kind" data-id="income" ${selected(kind,'income')}>收入</button></div></div><section class="panel">${groups}</section>`;
}
function files(book,ui) {
  return header('数据与备份','换机前请先保存一份完整备份')+`
    <section class="panel">${panelHead('备份与恢复')}
    <p class="muted">完整备份包含主账本、${ui.root.ledgers?.length ?? 0} 个独立账本、附件和页面背景。</p>
    <p class="muted">「只备份账目」不含附件和壁纸。恢复此类文件会移除当前附件和壁纸，换机请用完整 ZIP 或加密备份。</p>
    <div class="actions section-gap">${button('导出完整 ZIP','backup','primary')}${button('加密备份','backup-encrypted','secondary')}${button('只备份账目','backup-ledger','neutral')}
    ${button('恢复备份','pick-backup','neutral')}${button('撤销上次恢复','undo-restore','neutral')}</div></section>
    <section class="panel section-gap">${panelHead('微信与支付宝对账')}
    <p class="muted">导入原始 CSV 或 XLSX，在保存前核对缺项和疑似重复。</p>
    <div class="actions section-gap">${button('导入平台账单','pick-statement','secondary')}</div></section>
    <section class="panel section-gap">${panelHead('当前账本流水 · CSV')}
    <div class="actions">${button('导出全部流水','export','secondary')}${button('下载导入模板','csv-template','neutral')}${button('导入 CSV','pick-csv','neutral')}</div></section>
    <section class="panel section-gap"><h2>存储位置</h2><p class="muted" id="storage-usage">当前设备暂未提供容量估算。</p><p class="muted section-gap">账目保存在当前设备。换机、清理网站数据或移除应用前，请先导出完整备份到「文件」。</p></section>`;
}

function ledgers(book,ui) {
  const items=[{id:'main',name:'主账本',description:'原有日常账目',style:'jade',icon:'wallet',data:ui.root},
    ...(ui.root.ledgers ?? [])];
  return header('独立账本','各自管理账户、分类和流水',button('新建账本','edit-ledger','primary'))+
    `<div class="ledger-grid">${items.map(item=>{
      const month=totals(monthly(item.data,ui.month));
      const selected=ui.ledgerId===item.id;
      return `<article class="panel ledger-card ledger-${item.style}">
        <div class="ledger-card-head"><span class="ledger-icon">${icon(item.icon)}</span>
        <div><h2>${esc(item.name)}</h2><p>${esc(item.description || '独立账本')}</p></div></div>
        <div class="ledger-card-balance"><span>${fmtMonth(ui.month)}结余</span>${value(month.net)}</div>
        <div class="actions">
        <button class="button ${selected?'neutral':'primary'}" type="button" data-action="open-ledger" data-id="${item.id}">${selected?'打开当前账本':'打开账本'}</button>
        ${item.id==='main'?'':`<button class="button secondary" type="button" data-action="edit-ledger" data-id="${item.id}">编辑</button>`}
        </div></article>`;
    }).join('')}</div>`;
}

function appearance(book,ui) {
  const walls=ui.root.wallpapers ?? {};
  return header('页面外观','每个页面可独立设置背景')+`<section class="panel"><div class="setting-grid">
    ${Object.entries(wallpaperPageNames).map(([id,name])=>{
      const wall=walls[id];
      return `<button class="setting" data-action="wallpaper" data-id="${id}" type="button">
        <span class="ledger-icon wallpaper-swatch" style="--swatch:${wall?.color || '#e8efe9'}">${icon(wall?.media?'file':'overview')}</span>
        <span><b>${esc(name)}</b><small>${wall?.media?esc(wall.media.name):wall?.color?'自定义颜色':
          wall?.system || id==='overview'?'系统底色':wall?.transparency!==undefined?`跟随总览 · 透明度 ${wall.transparency}%`:'跟随总览'}</small></span>
      </button>`;
    }).join('')}
    </div></section>`;
}

function auto(book,ui) {
  if (!android?.paymentSettings) return header('自动记账')+'<section class="panel"><p>请使用最新版 Android 安装包。</p></section>';
  const enabled=ui.root.autoCapture?.enabled;
  const allowed=android.paymentPermission();
  const status=enabled && allowed?'已开启':enabled?'等待授权':'未开启';
  return header('自动记账','Android · 微信和支付宝')+`<section class="panel">
    <div class="panel-head"><h2>付款通知</h2><span class="chip">${status}</span></div>
    <ol class="steps"><li>点「配置自动记账」，选择目标账本及两个平台对应的账户。</li>
    <li>点「系统通知访问」，允许「日常账本自动记账」访问通知。</li>
    <li>付款后，账本会保存识别到的通知，打开账本后自动入账。请保留微信和支付宝的付款通知。</li></ol>
    <p class="muted">通知没显示金额、付款类型不明确，或付款时没有系统通知，都可能漏记。只处理这两个 App 的明确付款通知，记录留在本机。</p>
    <div class="actions section-gap">${button('配置自动记账','configure-auto','primary')}${button('系统通知访问','payment-settings','neutral')}</div>
    </section>`;
}

function debts(book) {
  const sections=[
    ['lent','借给别人','待收回','新增借出'],
    ['borrowed','向别人借','待归还','新增借入'],
  ].map(([direction,title,remainingLabel,add])=>{
    const items=book.debts.filter(debt=>debt.direction===direction)
      .map(debt=>({debt,remaining:debtRemaining(debt)}))
      .sort((a,b)=>Number(!a.remaining)-Number(!b.remaining) || newestFirst(a.debt,b.debt));
    const total=items.reduce((sum,item)=>sum+item.remaining,0);
    const rows=items.map(({debt,remaining})=>`
      <button type="button" class="debt-row" data-action="debt-detail" data-id="${esc(debt.id)}">
        <span><strong>${esc(debt.person)}</strong><small>${esc(dateAndTime(debt))} · 本金 ${money(debt.amount)}</small>
          ${remaining&&debt.reminder?`<small>提醒 · ${esc(dateAndTime(debt.reminder))}</small>`:''}</span>
        <span class="debt-row-amount"><strong class="number">${money(remaining)}</strong><small>${remaining?remainingLabel:'已结清'}</small></span>
      </button>`).join('');
    return `<section class="panel">
      ${panelHead(title,button(add,'new-debt','secondary',direction))}
      <div class="debt-total" data-debt-total="${direction}"><span>${remainingLabel}</span>${value(total)}</div>
      <div>${rows||'<p class="muted debt-empty">暂无记录</p>'}</div>
    </section>`;
  }).join('');
  return header('借出借入','')+
    '<p class="muted debt-description">此处的本金和还款仅用于核对借款进度，总账、预算及账户余额单独计算。</p>'+
    `<div class="top-grid debt-grid">${sections}</div>`;
}

export const pages = {overview,records,reports,'report-detail':reportDetail,plan,settings,accounts,categories,files,debts,updates,months:monthOverview,savings,'saving-detail':savingDetail,ledgers,appearance,auto};
