export const maxAttachments = 6;
export const previewableImage = type => /^(image\/(jpeg|png|gif|webp|avif|heic|heif|bmp))$/.test(type);
const validType = type => typeof type === 'string' && (type === '' || /^[\w.+-]{1,64}\/[\w.+-]{1,64}$/.test(type));
const validName = name => typeof name === 'string' && name.trim() && name.length <= 180 && !/[\/\\\x00-\x1f]/.test(name);

export const maxAttachmentBytes=20*1024*1024
export const thumbnails=new WeakMap()

export function checkFileSize(file,wallType) {
  const limit=wallType?(wallType.startsWith('video/')?30:8)*1024*1024:maxAttachmentBytes
  if (file.size>limit) throw new Error(`「${file.name}」超过 ${limit/1024/1024} MB，请选择较小的文件。`)
}

export async function preparePhoto(file) {
  checkFileSize(file)
  if (!/^image\/(jpeg|png|webp|avif|bmp)$/.test(file.type) || /\.(heic|heif)$/i.test(file.name)) return file
  const image=new Image()
  const url=URL.createObjectURL(file)
  const canvas=document.createElement('canvas')
  function resize(edge) {
    const scale=Math.min(1,edge/Math.max(image.naturalWidth,image.naturalHeight))
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale))
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale))
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
    return new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82))
  }
  try {
    image.src=url
    await image.decode()
    if (file.size>400*1024) {
      const result=await resize(2000)
      if (result?.type==='image/webp' && result.size<file.size*0.9) {
        file=new File([result],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:result.type})
      }
    }
    const thumb=await resize(320)
    if (thumb) thumbnails.set(file,thumb)
  } catch {
    // 当前设备无法解码的照片保留原件。
  } finally {
    URL.revokeObjectURL(url)
    canvas.width=canvas.height=0
  }
  return file
}

export function attachmentFromFile(file,id,wallType) {
  checkFileSize(file,wallType)
  if (!Number.isSafeInteger(file.size) || file.size<1) throw new Error('请选择非空文件。');
  const name=file.name.replace(/[\/\\\x00-\x1f]/g,'_').slice(0,180).trim() || '附件';
  return {id,name,size:file.size,type:validType(file.type) ? file.type : ''};
}

export function attachmentIndex(book) {
  const index=new Map();
  function collect({attachments},wallpaper=false) {
    if (attachments===undefined) return;
    if (!Array.isArray(attachments) || attachments.length > maxAttachments) throw new Error('每笔最多保存 6 个附件。');
    for (const item of attachments) {
      if (!item || typeof item.id!=='string' || !/^[\w-]{1,100}$/.test(item.id) || index.has(item.id) ||
          !validName(item.name) || !validType(item.type) || !Number.isSafeInteger(item.size) ||
          item.size<1 ||
          wallpaper && !item.id.startsWith('wall_')) throw new Error('附件信息无效。');
      index.set(item.id,item);
    }
  }
  for (const ledger of [book,...(book.ledgers ?? []).map(item=>item.data)]) {
    for (const entry of ledger.entries) collect(entry);
    for (const debt of ledger.debts) {
      collect(debt);
      for (const payment of debt.payments) collect(payment);
    }
  }
  for (const wall of Object.values(book.wallpapers ?? {})) {
    if (wall.media) collect({attachments:[wall.media]},true);
  }
  return index;
}

export function requireAttachment(bytes,item) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength!==item.size) {
    throw new Error(`找不到完整附件「${item.name}」，请重新添加或恢复备份。`);
  }
  return bytes;
}

export function restoreAttachmentFiles(book,data) {
  const index=attachmentIndex(book);
  const files=new Map();
  if (!index.size && data===undefined) return files;
  if (!data || typeof data!=='object' || Array.isArray(data) || Object.keys(data).length!==index.size) {
    throw new Error('备份缺少附件，请选择完整的 JSON 备份。');
  }
  for (const [id,item] of index) {
    const base64=Object.hasOwn(data,id) ? data[id] : undefined;
    if (typeof base64!=='string' || base64.length!==4*Math.ceil(item.size/3) || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      throw new Error(`备份中的附件「${item.name}」不完整。`);
    }
    const binary=atob(base64);
    const bytes=new Uint8Array(binary.length);
    for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
    files.set(id,requireAttachment(bytes.buffer,item));
  }
  return files;
}
