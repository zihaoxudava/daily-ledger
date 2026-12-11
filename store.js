import { defaultGroups, defaultCategories, defaultAccounts, debtDirections, accountTypes, frequencies, tobaccoCategory } from './catalog.js';
import { occurrence } from './schedule.js';
import { attachmentIndex, requireAttachment, thumbnails } from './attachments.js'
import { android, readNativeBook, writeNativeBook, readNativeAttachment, readNativeUndo, undoNativeRestore } from './native.js';

export const MAX_AMOUNT = 9_999_999_999;
const DB = 'daily-ledger';
const STORE = 'book';
const KEY = 'ledger';
const PATHS = 'attachment-paths';
const UNDO = 'restore-undo';
const attachmentKey = id => `attachment:${id}`;
export const MAX_CATEGORIES = 2000
let opening;
let nativeWrite=Promise.resolve();

export const initial = () => ({
  version:1, groups:structuredClone(defaultGroups), categories:structuredClone(defaultCategories),
  accounts:structuredClone(defaultAccounts), entries:[], budgets:[], rules:[], debts:[],
  savings:[], savingDeposits:[],
});

export const ledgerStyles = ['jade','ocean','orchid','sand','rose','slate'];
export const ledgerIcons = ['wallet','reports','overview','guide','plan','savings'];
export const wallpaperPages = ['overview','records','reports','report-detail','plan','debts','settings',
  'accounts','categories','files','updates','months','savings','saving-detail','ledgers','appearance','auto'];
export const wallpaperVideos = ['video/mp4','video/webm','video/quicktime'];
export const wallpaperImages = ['image/jpeg','image/png','image/gif','image/webp','image/avif','image/bmp','image/heic','image/heif'];
export const defaultWallpaperTransparency = 25;
export const defaultDailyCheckInTimes = ['09:00','13:00','20:30'];
export const ledgerFor = (root,id) => root.ledgers?.find(item=>item.id===id)?.data ?? root;
export function wallpaperFor(root,page) {
  const walls=root?.wallpapers;
  const wall=walls?.[page];
  if (wall?.system) return undefined;
  if (wall?.media || wall?.color || page==='overview') return wall;
  const overview=walls?.overview;
  if (overview && wall?.positionX!==undefined) return {...overview,
    fit:wall.fit,position:wall.position,positionX:wall.positionX,shade:wall.shade,transparency:wall.transparency};
  if (overview && wall?.transparency!==undefined) return {...overview,transparency:wall.transparency};
  return overview;
}

function withDefaults(book) {
  if (book.debts===undefined) book={...book,debts:[]};
  if (book.savings===undefined) book={...book,savings:[]};
  if (book.savingDeposits===undefined) book={...book,savingDeposits:[]};
  if (!Array.isArray(book.categories) || !Array.isArray(book.groups) || book.categories.length>=MAX_CATEGORIES) return book;
  const expenseGroups=new Set(book.groups.filter(group=>group?.type==='expense').map(group=>group.id));
  const alreadyPresent=book.categories.some(category=>category?.id===tobaccoCategory.id ||
    category?.name===tobaccoCategory.name && expenseGroups.has(category.group));
  if (expenseGroups.has(tobaccoCategory.group) && !alreadyPresent) {
    return {...book,categories:[...book.categories,{...tobaccoCategory}]};
  }
  return book;
}
export const debtOf = (book,id) => book.debts.find(item=>item.id===id);
export const debtRepaid = debt => debt.payments.reduce((sum,payment)=>sum+payment.amount,0);
export const debtRemaining = debt => debt.amount-debtRepaid(debt);
export const savingOf = (book,id) => book.savings.find(plan=>plan.id===id);
const dayMs=86_400_000;
const dayStamp=date=>Date.parse(`${date}T00:00:00Z`);

function scheduledSaving(plan,date) {
  const end=plan.end && plan.end<date ? plan.end : date;
  return end<plan.start ? 0 : (Math.round((dayStamp(end)-dayStamp(plan.start))/dayMs)+1)*plan.daily;
}

export function savingTotals(plan,deposits,date) {
  const due=scheduledSaving(plan,date);
  const actual=deposits.reduce((sum,item)=>sum+(item.date<=date?item.amount:0),0);
  const todayDue=date>=plan.start && (!plan.end || date<=plan.end) ? plan.daily : 0;
  return {todayDue,due,actual,pending:Math.max(0,due-actual)};
}

export function savingCalendar(plan,deposits,date,limit) {
  const amounts=new Map();
  let end=plan.end && plan.end<date ? plan.end : date;
  let actual=0;
  for (const item of deposits) {
    if (item.date>date) continue;
    amounts.set(item.date,(amounts.get(item.date) ?? 0)+item.amount);
    actual+=item.amount;
    if (item.date>end) end=item.date;
  }
  const days=[];
  const start=dayStamp(plan.start);
  let mark=dayStamp(end);
  while (mark>=start && days.length<limit) {
    const date=new Date(mark).toISOString().slice(0,10);
    const deposited=amounts.get(date) ?? 0;
    days.push({date,deposited,due:!plan.end || date<=plan.end?plan.daily:0,
      pending:Math.max(0,scheduledSaving(plan,date)-actual)});
    actual-=deposited;
    mark-=dayMs;
  }
  return {days,more:mark>=start};
}

export function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(v => String(v).padStart(2,'0')).join('-');
}

export function shiftMonth(iso, delta) {
  const [year, month] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0,7);
}

const formatMoney = new Intl.NumberFormat('zh-CN', {style:'currency', currency:'CNY'});
export const money = cents => formatMoney.format(cents / 100);

export function parseMoney(value, signed = false) {
  const clean = String(value).trim().replace(/^[¥￥]\s*/, '').replaceAll(',','');
  if (!(signed ? /^-?\d{1,8}(\.\d{1,2})?$/ : /^\d{1,8}(\.\d{1,2})?$/).test(clean)) {
    throw new Error('金额请填数字，最多保留两位小数。');
  }
  const [integer, fraction=''] = clean.replace(/^-/, '').split('.');
  const cents = (Number(integer) * 100 + Number(fraction.padEnd(2, '0'))) * (clean.startsWith('-') ? -1 : 1);
  if (!validAmount(cents, signed)) throw new Error(signed ? '期初余额超出可记账范围。' : '金额必须大于零。');
  return cents;
}

export const uid = () => crypto.randomUUID();
export const groupOf = (book, id) => book.groups.find(item => item.id === id);
export const categoryOf = (book, id) => book.categories.find(item => item.id === id);
export const accountOf = (book, id) => book.accounts.find(item => item.id === id);
export const categoryLabel = (book, id) => {
  const category = categoryOf(book, id);
  return category ? `${groupOf(book, category.group).name} · ${category.name}` : '';
};
export const validDate = date => typeof date === 'string' && /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date) &&
  new Date(`${date}T00:00:00Z`).toISOString().slice(0,10) === date;
export const validMonth = month => typeof month === 'string' && validDate(`${month}-01`);
export const validTime = time => time === undefined || time === '' ||
  typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export const validDailyCheckInTimes = times=>Array.isArray(times) && times.length===3 &&
  times.every((time,index)=>typeof time==='string' && time!=='' && validTime(time) && (!index || time>times[index-1]));
export const newestFirst = (a,b) => b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? '');
export const dateAndTime = ({date,time}) => time ? `${date} ${time}` : date;
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
const validAmount = (cents, signed = false) => Number.isSafeInteger(cents) && Math.abs(cents) <= MAX_AMOUNT && (signed || cents > 0);
const validText = (value, max, allowEmpty = false) => typeof value === 'string' && value.length <= max && (allowEmpty || value.trim().length > 0);

function indexList(items, predicate, limit) {
  if (!Array.isArray(items) || items.length > limit) throw new Error('备份内容缺失或超过容量限制。');
  const map = new Map();
  for (const item of items) {
    if (!item || !validId(item.id) || map.has(item.id) || !predicate(item)) throw new Error('备份含重复编号、无效字段或失效的引用。');
    map.set(item.id, item);
  }
  return map;
}

export function validate(book) {
  book=validateLedger(book);
  if (book.dailyCheckIn!==undefined && (!book.dailyCheckIn ||
      typeof book.dailyCheckIn.enabled!=='boolean' || !validDailyCheckInTimes(book.dailyCheckIn.times))) {
    throw new Error('日常提醒需要三个不同的时间，按早到晚排列。');
  }
  const ledgers=indexList(book.ledgers ?? [],item=>item.id!=='main' && validText(item.name,28) &&
    validText(item.description,100,true) && ledgerStyles.includes(item.style) && ledgerIcons.includes(item.icon),20);
  for (const item of ledgers.values()) {
    if (item.data?.ledgers!==undefined || item.data?.wallpapers!==undefined || item.data?.autoCapture!==undefined ||
        item.data?.dailyCheckIn!==undefined) {
      throw new Error('独立账本结构无效。');
    }
    item.data=validateLedger(item.data);
  }
  const wallpapers=book.wallpapers ?? {};
  if (typeof wallpapers!=='object' || Array.isArray(wallpapers) ||
      Object.entries(wallpapers).some(([page,wall])=>!wallpaperPages.includes(page) || !wall ||
        (wall.system!==undefined && (wall.system!==true || page==='overview' || wall.color || wall.media!==undefined || wall.transparency!==undefined)) ||
        !(wall.color==='' || /^#[a-fA-F0-9]{6}$/.test(wall.color)) ||
        !Number.isInteger(wall.shade) || wall.shade<0 || wall.shade>85 || !['cover','contain'].includes(wall.fit) ||
        !['center','top','bottom'].includes(wall.position) ||
        (wall.positionX!==undefined && !['left','center','right'].includes(wall.positionX)) ||
        (wall.transparency!==undefined && (!Number.isInteger(wall.transparency) || wall.transparency<0 || wall.transparency>100)) ||
        (wall.media!==undefined && ![...wallpaperVideos,...wallpaperImages].includes(wall.media?.type)))) {
    throw new Error('页面背景设置无效。');
  }
  if (book.autoCapture!==undefined) {
    const config=book.autoCapture;
    if (!config || typeof config.enabled!=='boolean' || !['main',...ledgers.keys()].includes(config.ledger) ||
        !['wechat','alipay'].every(source=>typeof config[source]==='string' && (config[source]==='' || validId(config[source])))) {
      throw new Error('自动记账设置无效。');
    }
  }
  return book;
}

const ledgerKeys=new Set(['version','groups','categories','accounts','entries','budgets','rules','debts',
  'savings','savingDeposits','ledgers','wallpapers','autoCapture','dailyCheckIn'])
const entryKeys=new Set(['id','date','time','type','amount','account','to','category','note','attachments','statement'])

function pickKnown(value,keys) {
  for (const key of Object.keys(value)) {
    if (!keys.has(key)) return Object.fromEntries(Object.entries(value).filter(([name])=>keys.has(name)))
  }
  return value
}

function validateLedger(book) {
  if (!book || book.version !== 1) throw new Error('请选择日常账本格式的 JSON 备份。');
  book=withDefaults(book);
  const groups = indexList(book.groups, group => ['expense','income'].includes(group.type) && validText(group.name,28) && validText(group.icon,12), 300);
  const categories = indexList(book.categories, cat => groups.has(cat.group) && validText(cat.name,28) && typeof cat.archived === 'boolean', MAX_CATEGORIES);
  const accounts = indexList(book.accounts, acc => Object.hasOwn(accountTypes, acc.type) && validText(acc.name,28) && validAmount(acc.opening, true) && typeof acc.archived === 'boolean', 300);
  const matches = (cat, type) => categories.has(cat) && groups.get(categories.get(cat).group).type === (type === 'income' ? 'income' : 'expense');
  if (!book.accounts.some(acc => !acc.archived) || !groups.size) throw new Error('备份需要至少一个使用中的账户和分类组。');
  indexList(book.entries, entry => validAmount(entry.amount) && validDate(entry.date) && validTime(entry.time) && accounts.has(entry.account) && validText(entry.note,160,true) &&
    (entry.statement===undefined || (entry.statement && ['wechat','alipay'].includes(entry.statement.provider) &&
      ['expense','income','refund'].includes(entry.statement.flow) && validText(entry.statement.reference,160,true))) &&
    (entry.type === 'transfer' ? accounts.has(entry.to) && entry.to !== entry.account && entry.category === '' :
      ['expense','income','refund'].includes(entry.type) && matches(entry.category, entry.type) && entry.to === ''),
  60000);
  const budgetKeys = new Set();
  indexList(book.budgets, b => {
    const key = `${b.month}:${b.group}`;
    if (budgetKeys.has(key) || !validMonth(b.month) || !validAmount(b.amount) ||
      (b.group !== '' && groups.get(b.group)?.type !== 'expense')) return false;
    budgetKeys.add(key);
    return true;
  }, 6000);
  const savings=indexList(book.savings, plan=>validText(plan.name,40) && validAmount(plan.daily) &&
    validDate(plan.start) && (plan.end==='' || validDate(plan.end) && plan.end>=plan.start),20);
  indexList(book.savingDeposits, item=>savings.has(item.plan) && validDate(item.date) &&
    item.date>=savings.get(item.plan).start && validAmount(item.amount) && validText(item.note,160,true),60000);
  indexList(book.rules, r => r.id.length <= 80 && validText(r.name,60) && ['expense','income'].includes(r.type) && validAmount(r.amount) &&
    validDate(r.start) && (!r.end || validDate(r.end) && r.end >= r.start) && accounts.has(r.account) && matches(r.category,r.type) &&
    Object.hasOwn(frequencies, r.frequency) && Number.isSafeInteger(r.next) && r.next >= 0 && r.next < 5400 && typeof r.paused === 'boolean' &&
    (r.count === null || Number.isInteger(r.count) && r.count > 0 && r.count <= 600), 500);
  indexList(book.debts, debt=>{
    if (!Object.hasOwn(debtDirections,debt.direction) || !validText(debt.person,40) ||
      !validAmount(debt.amount) || !validDate(debt.date) || !validTime(debt.time) || !validText(debt.note,160,true)) return false;
    if (debt.reminder!==undefined && (!debt.reminder || !validDate(debt.reminder.date) ||
      !debt.reminder.time || !validTime(debt.reminder.time))) return false;
    indexList(debt.payments,payment=>validAmount(payment.amount) && validDate(payment.date) && validTime(payment.time) &&
      payment.date>=debt.date && validText(payment.note,160,true),60000);
    return debtRemaining(debt)>=0;
  },60000);
  book=pickKnown(book,ledgerKeys)
  book.entries=book.entries.map(entry=>pickKnown(entry,entryKeys))
  return book
}

function connect() {
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB, 2);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          opening = undefined;
        };
        resolve(request.result);
        reclaimAbandonedAssets(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('请关闭其他打开的日常账本页面后重试。'));
    }).catch(error => { opening = undefined; throw error; });
  }
  return opening;
}

export async function readBook() {
  if (android) return withDefaults(readNativeBook() ?? initial());
  const database = await connect();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE).objectStore(STORE).get(KEY);
    request.onsuccess = () => resolve(withDefaults(request.result ?? initial()));
    request.onerror = () => reject(request.error);
  });
}

export async function readAttachment(item) {
  if (android) return readNativeAttachment(item);
  const database=await connect();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(STORE);
    const store=transaction.objectStore(STORE);
    readKeys(store,[PATHS],paths=>{
      const request=store.get(pathFor(paths,item.id));
      request.onsuccess=()=>{
        try { resolve(new Blob([requireAttachment(request.result,item)],{type:item.type})); }
        catch (error) { reject(error); }
      };
    });
    transaction.onabort=()=>reject(transaction.error);
  });
}

function openForExport() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB)
    request.onupgradeneeded=()=>request.transaction.abort()
    request.onerror=()=>reject(new Error('无法只读打开原账本。请保留本机数据，并用最新版本重试。'))
    request.onsuccess=()=>{
      const database=request.result
      if (!database.objectStoreNames.contains(STORE)) {
        database.close()
        reject(new Error('当前版本无法识别原账本，请更新应用后再导出。'))
        return
      }
      database.onversionchange=()=>database.close()
      resolve(database)
    }
  })
}

export async function readBackup(recovery=false) {
  if (android) {
    const snapshot=nativeWrite.then(async()=>{
      const book=await readBook();
      const files=new Map();
      for (const [id,item] of attachmentIndex(book)) files.set(id,await readNativeAttachment(item));
      return {book,files};
    });
    nativeWrite=snapshot.catch(()=>{});
    return snapshot;
  }
  const database=recovery?await openForExport():await connect()
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(STORE,'readonly')
    const store=transaction.objectStore(STORE);
    const files=new Map();
    let book;
    let error;
    readKeys(store,[KEY,PATHS],(stored,paths)=>{
      try {
        if (recovery && (!stored || stored.version!==1 || !Array.isArray(stored.entries))) {
          throw new Error('没有读到可识别的原账本，已停止导出。请保留本机数据并更新应用。')
        }
        book=recovery?stored:withDefaults(stored ?? initial())
        for (const [id,item] of attachmentIndex(book)) {
          const attachment=store.get(pathFor(paths,id));
          attachment.onsuccess=()=>{
            try { files.set(id,new Blob([requireAttachment(attachment.result,item)],{type:item.type})); }
            catch (cause) { error=cause; transaction.abort(); }
          };
        }
      } catch (cause) { error=cause; transaction.abort(); }
    });
    transaction.oncomplete=()=>resolve({book,files});
    transaction.onabort=()=>reject(error ?? transaction.error ?? new Error('读取备份中断，请重试。'));
  }).finally(()=>{ if (recovery) database.close() })
}

export async function withBackupReader(run,recovery=false) {
  if (!android) {
    const {book,files}=await readBackup(recovery)
    return run(book,item=>files.get(item.id));
  }
  const operation=nativeWrite.then(async()=>run(await readBook(),readNativeAttachment));
  nativeWrite=operation.catch(()=>{});
  return operation;
}

const pathFor=(paths,id)=>paths && Object.hasOwn(paths,id)?paths[id]:attachmentKey(id);
function readKeys(store,keys,read) {
  const values=[];
  let pending=keys.length;
  keys.forEach((key,index)=>{
    const request=store.get(key);
    request.onsuccess=()=>{
      values[index]=request.result;
      if (!--pending) read(...values);
    };
  });
}

function reclaimAbandonedAssets(database) {
  const store=database.transaction(STORE,'readwrite').objectStore(STORE);
  const cutoff=Date.now()-86_400_000;
  readKeys(store,[PATHS,UNDO],(paths,undo)=>{
    const live=new Set([...Object.values(paths ?? {}),...Object.values(undo?.paths ?? {})]);
    const request=store.openKeyCursor(IDBKeyRange.bound('asset:',`asset:${cutoff}:`));
    request.onsuccess=()=>{
      const cursor=request.result;
      if (!cursor) return;
      if (!live.has(cursor.primaryKey)) store.delete(cursor.primaryKey);
      cursor.continue();
    };
  });
}

export async function readRestoreUndo() {
  if (android) return readNativeUndo();
  const database=await connect();
  return new Promise((resolve,reject)=>{
    const request=database.transaction(STORE).objectStore(STORE).get(UNDO);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

const checkRestoreBase=(current,expected)=>{
  if (expected!==undefined && JSON.stringify(current)!==expected) throw new Error('本机账本在预览后有改动，请重新核对。');
};

export async function restoreBook(next,files,expected) {
  if (android) {
    const write=nativeWrite.then(async()=>{
      const current=await readBook();
      checkRestoreBase(current,expected);
      await writeNativeBook(next,attachmentIndex(next),files,{book:current,id:uid()});
      updateThumbnails(next,files,true).catch(()=>{})
      return next;
    });
    nativeWrite=write.catch(()=>{});
    return write;
  }
  return writeWebBook(()=>next,files,{expected,restore:true});
}

export async function undoRestore(id,expected) {
  if (android) {
    const write=nativeWrite.then(async()=>{
      const current=await readBook();
      checkRestoreBase(current,expected);
      undoNativeRestore(id,uid(),current);
      thumbnailStore('readwrite',store=>store.clear()).catch(()=>{})
      return readBook();
    });
    nativeWrite=write.catch(()=>{});
    return write;
  }
  return writeWebBook(null,new Map(),{id,expected,restore:true});
}

export async function writeBook(change,files=new Map()) {
  if (android) {
    const write=nativeWrite.then(async()=>{
      const current=await readBook();
      const next=validate(change(current) ?? current);
      await writeNativeBook(next,attachmentIndex(next),files);
      updateThumbnails(next,files,false).catch(()=>{})
      return next;
    });
    nativeWrite=write.catch(()=>{});
    return write;
  }
  return writeWebBook(change,files);
}

const webWriteError=cause=>cause?.name==='QuotaExceededError'?
  new Error('本机空间不足，请释放存储后重试。'):cause ?? new Error('保存中断，请重试。');

function writeFiles(database,write) {
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction(STORE,'readwrite');
    write(transaction.objectStore(STORE));
    transaction.oncomplete=resolve;
    transaction.onabort=()=>reject(webWriteError(transaction.error));
  });
}

export async function storageEstimate() {
  try {
    const info=await navigator.storage?.estimate?.()
    if (Number.isFinite(info?.usage) && Number.isFinite(info.quota) && info.quota>0) return info
  } catch {
    // 浏览器可能禁用容量查询。
  }
}

function thumbnailStore(mode,run) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB+'-previews',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('thumbs')
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      const tx=db.transaction('thumbs',mode)
      const result=run(tx.objectStore('thumbs'))
      tx.oncomplete=()=>resolve(result?.result)
      tx.onabort=()=>reject(tx.error)
      db.close()
    }
  })
}

export function readThumbnail(id) {
  return thumbnailStore('readonly',store=>store.get(id))
}

function updateThumbnails(book,files,restore) {
  const index=attachmentIndex(book)
  return thumbnailStore('readwrite',store=>{
    if (restore) store.clear()
    else {
      const keys=store.getAllKeys()
      keys.onsuccess=()=>{
        for (const id of keys.result) if (!index.has(id)) store.delete(id)
      }
    }
    if (files instanceof Map) for (const [id,file] of files) {
      const thumb=thumbnails.get(file)
      if (thumb && index.has(id)) store.put(thumb,id)
    }
  })
}

async function writeWebBook(change,files,mode={}) {
  const info=await storageEstimate()
  if (info && info.usage>info.quota*0.85 && !mode.id) {
    const warning=new Error('本机存储空间已接近上限，请先删除旧附件再保存。')
    if (files.size!==0 || mode.restore) throw warning
    const edit=change
    change=current=>{
      const count=attachmentIndex(current).size
      const next=edit(current) ?? current
      if (attachmentIndex(next).size>=count) throw warning
      return next
    }
  }
  const database=await connect();
  const staged=new Map();
  const stagingToken=`asset:${Date.now()}:${uid()}:`;
  try {
    for await (const [id,file] of files) {
      const buffer=file instanceof Blob?await file.arrayBuffer():file;
      let item=staged.get(id);
      if (!item) {
        item={key:stagingToken+staged.size,size:buffer.byteLength};
        staged.set(id,item);
      }
      await writeFiles(database,store=>store.put(buffer,item.key));
    }
    const result=await finishWebWrite(database,change,staged,mode)
    updateThumbnails(result,files,mode.restore).catch(()=>{})
    return result
  } catch (error) {
    if (staged.size) await writeFiles(database,store=>{
      for (const item of staged.values()) store.delete(item.key);
    }).catch(()=>{});
    throw error;
  }
}

function finishWebWrite(database,change,staged,mode) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE,'readwrite');
    const store = transaction.objectStore(STORE);
    let result, error;
    readKeys(store,[KEY,PATHS,UNDO],(stored,storedPaths,oldUndo)=>{
      try {
        const current = withDefaults(stored ?? initial());
        checkRestoreBase(current,mode.expected);
        const before = attachmentIndex(current);
        const previous=Object.fromEntries([...before.keys()].map(id=>[id,pathFor(storedPaths,id)]));
        const undo=mode.restore?{id:uid(),book:structuredClone(current),paths:previous}:oldUndo;
        if (mode.id && mode.id!==oldUndo?.id) throw new Error('恢复记录已变化，请重新查看。');
        result = validate(mode.id?oldUndo.book:change(current) ?? current);
        const after = attachmentIndex(result);
        const paths=Object.create(null);
        const retained=new Set(Object.values(undo?.paths ?? {}));
        for (const [id,item] of after) {
          const source=staged.get(id);
          const key=mode.id?oldUndo.paths[id]:source ? source.key : !mode.restore && before.has(id)?previous[id]:null;
          if (!key || (source && source.size!==item.size)) throw new Error(`找不到完整附件「${item.name}」。`);
          paths[id]=key;
          retained.add(key);
          if (source || mode.id) {
            const check=store.count(key);
            check.onsuccess=()=>{
              if (check.result!==1) {
                error=new Error(`找不到完整附件「${item.name}」。`);
                transaction.abort();
              }
            };
          }
        }
        for (const key of [...Object.values(previous),...Object.values(oldUndo?.paths ?? {}),...Array.from(staged.values(),item=>item.key)]) {
          if (!retained.has(key)) store.delete(key);
        }
        store.put(paths,PATHS);
        if (mode.restore) store.put(undo,UNDO);
        store.put(result, KEY);
      } catch (cause) {
        error = cause;
        transaction.abort();
      }
    });
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => {
      reject(webWriteError(error ?? transaction.error));
    };
  });
}

function nextDue(rule, through) {
  if (rule.paused || (rule.count !== null && rule.next >= rule.count)) return;
  const date = occurrence(rule, rule.next);
  if (date <= through && (!rule.end || date <= rule.end)) return date;
}

export const hasDueRecurring = (book,date) => book.rules.some(rule => nextDue(rule,date));

export function applyRecurring(book, date) {
  const recorded = new Set(book.entries.map(entry => entry.id));
  for (const rule of book.rules) {
    let due;
    while ((due = nextDue(rule,date))) {
      const id = `${rule.id}_${due}`;
      if (!recorded.has(id)) {
        const note = rule.count === null ? rule.name : `${rule.name}（${rule.next+1}/${rule.count}）`;
        book.entries.push({id, date:due, type:rule.type, amount:rule.amount, account:rule.account, to:'', category:rule.category, note});
        recorded.add(id);
      }
      rule.next++;
    }
  }
}

export function totals(entries) {
  let income=0, expense=0;
  for (const entry of entries) {
    if (entry.type === 'income') income += entry.amount;
    if (entry.type === 'expense') expense += entry.amount;
    if (entry.type === 'refund') expense -= entry.amount;
  }
  return {income, expense, net:income-expense};
}

export function balances(book, date) {
  const result = new Map(book.accounts.map(account => [account.id, account.opening]));
  for (const entry of book.entries) {
    if (entry.date > date) continue;
    const signed = ['income','refund'].includes(entry.type) ? entry.amount : -entry.amount;
    result.set(entry.account, result.get(entry.account) + signed);
    if (entry.type === 'transfer') result.set(entry.to, result.get(entry.to) + entry.amount);
  }
  return result;
}

export function spending(book, entries) {
  const byGroup = new Map();
  const categories = new Map(book.categories.map(cat => [cat.id, cat.group]));
  for (const entry of entries) {
    if (entry.type !== 'expense' && entry.type !== 'refund') continue;
    const group = categories.get(entry.category);
    const amount = entry.type === 'expense' ? entry.amount : -entry.amount;
    byGroup.set(group, (byGroup.get(group) ?? 0) + amount);
  }
  return byGroup;
}
