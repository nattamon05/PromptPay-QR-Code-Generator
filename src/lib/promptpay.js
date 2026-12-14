/**
 * สร้างข้อความ (payload) สำหรับ QR Code พร้อมเพย์
 *
 * QR พร้อมเพย์ไม่ได้เก็บแค่เบอร์โทร แต่เก็บข้อความตามมาตรฐาน EMVCo QR Code
 * แบบเดียวกับที่ธนาคารไทยใช้ (Thai QR Payment) ข้อความนี้คือ "ช่องข้อมูล" หลายช่องต่อกัน
 * แต่ละช่องอยู่ในรูปแบบ TLV = ID (2 หลัก) + ความยาว (2 หลัก) + ค่า
 *
 *   ตัวอย่าง  "5802TH"  →  ID "58" (ประเทศ), ยาว "02" ตัวอักษร, ค่า "TH"
 *
 * ช่องที่ใช้ในงานนี้ (เรียงตาม ID)
 *   00  รูปแบบข้อมูล (Payload Format)     "01" เสมอ
 *   01  ประเภท QR (Point of Initiation)   "11" = ไม่ระบุยอด ใช้ซ้ำได้, "12" = ระบุยอดเงิน
 *   29  ข้อมูลบัญชีพร้อมเพย์ — ข้างในเป็น TLV อีกชั้น
 *         00  รหัสแอปพร้อมเพย์ (AID)    "A000000677010111"
 *         01  เบอร์โทร → "0066" + เบอร์ที่ตัด 0 ตัวแรกออก (รวม 13 หลัก)
 *         02  เลขบัตรประชาชน / เลขผู้เสียภาษี 13 หลัก
 *   53  สกุลเงิน                           "764" = บาท (ตามมาตรฐาน ISO 4217)
 *   54  จำนวนเงิน (ใส่เฉพาะตอนระบุยอด)     เช่น "100.00" ยาวได้ไม่เกิน 13 ตัวอักษร
 *   58  ประเทศ                             "TH"
 *   63  CRC — เลขตรวจสอบ 4 หลัก ต้องอยู่ท้ายสุดเสมอ
 */

const PROMPTPAY_AID = 'A000000677010111'
const CURRENCY_THB = '764'
const COUNTRY_TH = 'TH'
const MAX_AMOUNT = 9999999999.99 // ช่อง 54 ยาวได้ไม่เกิน 13 ตัวอักษร = เลข 10 หลัก + จุด + ทศนิยม 2 หลัก

export const ID_TYPE_LABEL = {
  phone: 'เบอร์โทรศัพท์',
  nationalId: 'เลขบัตรประชาชน',
}

/** สร้างช่องข้อมูลแบบ TLV เช่น tlv('58', 'TH') → '5802TH' */
export function tlv(id, value) {
  const length = String(value.length).padStart(2, '0')
  return id + length + value
}

/**
 * คำนวณ CRC-16/CCITT-FALSE (polynomial 0x1021, ค่าเริ่มต้น 0xFFFF) ได้เลขฐาน 16 จำนวน 4 หลัก
 * แอปธนาคารจะคำนวณ CRC ของข้อความซ้ำแล้วเทียบกับ 4 หลักท้ายของ QR
 * ถ้าไม่ตรง แอปจะถือว่า QR เสียและไม่ยอมโอน
 */
export function crc16(text) {
  let crc = 0xffff
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff // เก็บไว้แค่ 16 bit
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/**
 * ตรวจเลขบัตรประชาชนด้วยหลักตรวจสอบ (check digit) ซึ่งคือหลักที่ 13
 * นำหลักที่ 1–12 คูณด้วย 13, 12, …, 2 แล้วรวมกัน → หลักตรวจสอบ = (11 − ผลรวม mod 11) mod 10
 * ช่วยจับเลขที่พิมพ์ผิดได้ตั้งแต่ก่อนสร้าง QR
 */
export function isValidThaiId(id) {
  if (!/^\d{13}$/.test(id)) return false
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += Number(id[i]) * (13 - i)
  }
  return (11 - (sum % 11)) % 10 === Number(id[12])
}

/**
 * แปลงเลขพร้อมเพย์ที่ผู้ใช้กรอกให้เป็นตัวเลขล้วน และบอกว่าเป็นเบอร์โทรหรือเลขบัตร
 * รับได้ทั้ง "0812345678", "081-234-5678", "+66 81 234 5678", "1-2345-67890-12-1"
 *
 * คืนค่า { type: 'phone' | 'nationalId', id: '0812345678' }  หรือ  { error: 'ข้อความแจ้งผู้ใช้' }
 */
export function parsePromptPayId(input) {
  const text = input.trim()
  if (text === '') {
    return { error: 'กรุณากรอกเบอร์โทรศัพท์หรือเลขบัตรประชาชน' }
  }
  if (/[^\d\s()+-]/.test(text)) {
    return { error: 'กรอกได้เฉพาะตัวเลข (ใส่ขีดหรือเว้นวรรคได้)' }
  }

  let digits = text.replace(/\D/g, '')
  // +66 81 234 5678 → 0812345678
  if (digits.length === 11 && digits.startsWith('66')) {
    digits = '0' + digits.slice(2)
  }

  if (digits.length === 10) {
    if (!digits.startsWith('0')) {
      return { error: 'เบอร์โทรศัพท์ต้องขึ้นต้นด้วย 0' }
    }
    return { type: 'phone', id: digits }
  }

  if (digits.length === 13) {
    if (!isValidThaiId(digits)) {
      // เบอร์แบบสากล 0066… มี 13 หลักเท่าเลขบัตร บอกวิธีกรอกที่ถูก แทนที่จะบอกว่าเลขบัตรผิด
      if (digits.startsWith('0066')) {
        return { error: 'ถ้าเป็นเบอร์โทร กรอกแบบ 0812345678 หรือ +66 81 234 5678 (ไม่ต้องขึ้นต้นด้วย 0066)' }
      }
      return { error: 'เลขบัตรประชาชนไม่ถูกต้อง (หลักสุดท้ายไม่ตรงกับเลขตรวจสอบ) กรุณาตรวจสอบอีกครั้ง' }
    }
    return { type: 'nationalId', id: digits }
  }

  return {
    error: `ต้องเป็นเบอร์โทร 10 หลัก หรือเลขบัตรประชาชน 13 หลัก (ตอนนี้มี ${digits.length} หลัก)`,
  }
}

/**
 * เทียบเป็นตัวเลข ไม่ใช่นับความยาวข้อความ เพราะยอดตั้งแต่ 1e21 ขึ้นไป toFixed(2) จะคืน "1e+21"
 * ซึ่งสั้นพอจะผ่านการนับความยาว แต่เป็นยอดที่แอปธนาคารอ่านไม่ได้
 */
function isValidAmount(amount) {
  return Number.isFinite(amount) && amount > 0 && amount <= MAX_AMOUNT
}

/**
 * ตรวจยอดเงินที่ผู้ใช้กรอก (เว้นว่างได้)
 * คืนค่า { amount: 150.5 }  หรือ  { amount: null } เมื่อไม่ระบุยอด  หรือ  { error: 'ข้อความ' }
 */
export function parseAmount(input) {
  const text = input.replace(/,/g, '').trim()
  if (text === '') {
    return { amount: null } // ไม่ระบุยอด → ผู้จ่ายพิมพ์ยอดเองในแอปธนาคาร
  }
  if (!/^\d+(\.\d{0,2})?$/.test(text)) {
    return { error: 'กรอกเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง เช่น 150 หรือ 99.50' }
  }

  const amount = Number(text)
  if (amount <= 0) {
    return { error: 'ยอดเงินต้องมากกว่า 0 บาท' }
  }
  if (!isValidAmount(amount)) {
    return { error: 'ยอดเงินสูงเกินไป (สูงสุด 9,999,999,999.99 บาท)' }
  }
  return { amount }
}

/**
 * สร้าง payload (ข้อความที่จะนำไปทำเป็น QR Code)
 *
 * @param {string} promptPayId   เบอร์โทร หรือ เลขบัตรประชาชน
 * @param {number|null} [amount] ยอดเงิน (บาท) — ไม่ใส่ = ให้ผู้จ่ายกรอกยอดเอง
 * @returns {string}
 */
export function generatePayload(promptPayId, amount = null) {
  const target = parsePromptPayId(promptPayId)
  if (target.error) throw new Error(target.error)

  const hasAmount = amount !== null
  if (hasAmount && !isValidAmount(amount)) throw new Error('ยอดเงินไม่ถูกต้อง')

  // ช่องย่อยในช่อง 29: เบอร์โทรใช้ช่องย่อย 01 (0812345678 → 0066812345678), เลขบัตรใช้ช่องย่อย 02
  const account =
    target.type === 'phone'
      ? tlv('01', '0066' + target.id.slice(1))
      : tlv('02', target.id)

  const payload =
    tlv('00', '01') +
    tlv('01', hasAmount ? '12' : '11') +
    tlv('29', tlv('00', PROMPTPAY_AID) + account) +
    tlv('53', CURRENCY_THB) +
    (hasAmount ? tlv('54', amount.toFixed(2)) : '') +
    tlv('58', COUNTRY_TH) +
    '6304' // ID และความยาวของช่อง CRC ต้องรวมอยู่ในข้อความที่นำไปคำนวณ CRC ด้วย

  return payload + crc16(payload)
}

/** จัดรูปแบบไว้แสดงผล: 081-234-5678 หรือ 1-2345-67890-12-1 */
export function formatPromptPayId({ type, id }) {
  if (type === 'phone') {
    return `${id.slice(0, 3)}-${id.slice(3, 6)}-${id.slice(6)}`
  }
  return `${id[0]}-${id.slice(1, 5)}-${id.slice(5, 10)}-${id.slice(10, 12)}-${id[12]}`
}

/**
 * ซ่อนเลขบางหลักก่อนแสดงให้คนอื่นเห็น (เช่น ตอนส่งรูป QR ให้ลูกค้า)
 * 0812345678 → 081-xxx-5678,  1234567890121 → x-xxxx-xxxxx-12-1
 *
 * หมายเหตุ: ซ่อนแค่ตัวหนังสือที่แสดง ข้อมูลข้างใน QR ยังต้องมีเลขเต็ม เพราะธนาคารต้องใช้หาบัญชีผู้รับ
 */
export function maskPromptPayId({ type, id }) {
  if (type === 'phone') {
    return `${id.slice(0, 3)}-xxx-${id.slice(6)}`
  }
  return `x-xxxx-xxxxx-${id.slice(10, 12)}-${id[12]}`
}
