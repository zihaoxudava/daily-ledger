const iterations=600000
const headerSize=37
const invalid='密码不正确，或备份文件已损坏。'

async function deriveKey(password,header,usage) {
  if (password.length<8) throw new Error('密码至少 8 位，建议混用字母、数字和符号。')
  const rounds=new DataView(header.buffer).getUint32(5,false)
  if (rounds<100000 || rounds>4000000) throw new Error(invalid)
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:rounds,salt:header.subarray(9,25)},
    material,{name:'AES-GCM',length:256},false,[usage])
}

export async function encryptBackup(file,password) {
  const header=new Uint8Array(headerSize)
  header.set([68,76,66,75,1])
  new DataView(header.buffer).setUint32(5,iterations,false)
  crypto.getRandomValues(header.subarray(9))
  const key=await deriveKey(password,header,'encrypt')
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv:header.subarray(25)},key,await file.arrayBuffer())
  return new Blob([header,encrypted],{type:'application/octet-stream'})
}

export async function decryptBackup(file,password) {
  const header=new Uint8Array(await file.slice(0,headerSize).arrayBuffer())
  if (file.size<headerSize+16 || new TextDecoder().decode(header.subarray(0,4))!=='DLBK' || header[4]!==1) throw new Error(invalid)
  const key=await deriveKey(password,header,'decrypt')
  const data=await file.slice(headerSize).arrayBuffer()
  try {
    const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:header.subarray(25)},key,data)
    return new Blob([decrypted],{type:'application/zip'})
  } catch {
    throw new Error(invalid)
  }
}
