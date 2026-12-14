import { describe, expect, it } from 'vitest'
import {
  crc16,
  formatPromptPayId,
  generatePayload,
  isValidThaiId,
  maskPromptPayId,
  parseAmount,
  parsePromptPayId,
  tlv,
} from './promptpay.js'

// ค่าที่คาดหวังใน test นี้ถูกตรวจเทียบกับไลบรารี promptpay-qr และ promptparse แล้ว
// (ทุกช่องข้อมูลตรงกัน และ CRC ถูกต้อง)

describe('tlv', () => {
  it('ต่อ ID + ความยาว 2 หลัก + ค่า', () => {
    expect(tlv('58', 'TH')).toBe('5802TH')
    expect(tlv('00', 'A000000677010111')).toBe('0016A000000677010111')
  })
})

describe('crc16', () => {
  it('ได้ค่าตรงกับค่าอ้างอิงมาตรฐานของ CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
})

describe('generatePayload', () => {
  it('เบอร์โทร ไม่ระบุยอด', () => {
    expect(generatePayload('0812345678')).toBe(
      '000201' + //                                          00 รูปแบบข้อมูล
        '010211' + //                                        01 QR ใช้ซ้ำได้ (ไม่ระบุยอด)
        '2937' + '0016A000000677010111' + '01130066812345678' + // 29 พร้อมเพย์: AID + เบอร์โทร
        '5303764' + //                                       53 สกุลเงินบาท
        '5802TH' + //                                        58 ประเทศไทย
        '6304' + '823E', //                                  63 CRC
    )
  })

  it('เบอร์โทร ระบุยอด 100 บาท', () => {
    expect(generatePayload('0812345678', 100)).toBe(
      '000201' +
        '010212' + // 12 = ระบุยอดเงิน
        '2937' + '0016A000000677010111' + '01130066812345678' +
        '5303764' +
        '5406100.00' + // 54 จำนวนเงิน
        '5802TH' +
        '6304' + 'F142',
    )
  })

  it('เลขบัตรประชาชน ระบุยอด 99.99 บาท', () => {
    expect(generatePayload('1234567890121', 99.99)).toBe(
      '000201' +
        '010212' +
        '2937' + '0016A000000677010111' + '02131234567890121' + // ช่องย่อย 02 = เลขบัตรประชาชน
        '5303764' +
        '540599.99' +
        '5802TH' +
        '6304' + '11D8',
    )
  })

  it('เบอร์ที่มีขีด เว้นวรรค หรือขึ้นต้นด้วย +66 ได้ผลเหมือนกัน', () => {
    const expected = generatePayload('0812345678', 50)
    expect(generatePayload('081-234-5678', 50)).toBe(expected)
    expect(generatePayload('+66 81 234 5678', 50)).toBe(expected)
  })

  it('4 หลักท้ายคือ CRC ของข้อความทั้งหมดก่อนหน้า', () => {
    const payload = generatePayload('0899999999', 1234.5)
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)))
  })

  it('โยน error เมื่อข้อมูลไม่ถูกต้อง', () => {
    expect(() => generatePayload('12345')).toThrow()
    expect(() => generatePayload('0812345678', 0)).toThrow()
    expect(() => generatePayload('0812345678', -5)).toThrow()
    expect(() => generatePayload('0812345678', Number.NaN)).toThrow()
    expect(() => generatePayload('0812345678', 1e21)).toThrow() // toFixed(2) ได้ "1e+21"
  })
})

describe('parsePromptPayId', () => {
  it('แยกเบอร์โทรกับเลขบัตรประชาชนได้ และรับรูปแบบที่มีขีด/เว้นวรรค/+66', () => {
    expect(parsePromptPayId('0812345678')).toEqual({ type: 'phone', id: '0812345678' })
    expect(parsePromptPayId(' 081 234 5678 ')).toEqual({ type: 'phone', id: '0812345678' })
    expect(parsePromptPayId('+66812345678')).toEqual({ type: 'phone', id: '0812345678' })
    expect(parsePromptPayId('1-2345-67890-12-1')).toEqual({ type: 'nationalId', id: '1234567890121' })
  })

  it('แจ้ง error เมื่อกรอกไม่ถูกต้อง', () => {
    expect(parsePromptPayId('').error).toBeDefined()
    expect(parsePromptPayId('08123').error).toContain('5 หลัก')
    expect(parsePromptPayId('8812345678').error).toBeDefined() // 10 หลักแต่ไม่ขึ้นต้นด้วย 0
    expect(parsePromptPayId('1234567890122').error).toBeDefined() // หลักตรวจสอบผิด
    expect(parsePromptPayId('08l2345678').error).toBeDefined() // มีตัวอักษรปน
  })
})

describe('parsePromptPayId: เบอร์แบบ 0066', () => {
  it('บอกวิธีกรอกเบอร์ให้ถูก แทนที่จะบอกว่าเลขบัตรผิด', () => {
    expect(parsePromptPayId('0066812345678').error).toContain('0066')
    expect(parsePromptPayId('0066 81 234 5678').error).toContain('0066')
  })
})

describe('isValidThaiId', () => {
  it('ตรวจหลักตรวจสอบ (check digit) ของเลขบัตรประชาชน', () => {
    expect(isValidThaiId('1234567890121')).toBe(true)
    expect(isValidThaiId('1234567890122')).toBe(false)
    expect(isValidThaiId('123456789012')).toBe(false) // 12 หลัก
  })
})

describe('parseAmount', () => {
  it('รับยอดเงินที่ถูกต้อง', () => {
    expect(parseAmount('150')).toEqual({ amount: 150 })
    expect(parseAmount('99.5')).toEqual({ amount: 99.5 })
    expect(parseAmount('1,234.50')).toEqual({ amount: 1234.5 })
  })

  it('เว้นว่างได้ (ไม่ระบุยอด)', () => {
    expect(parseAmount('')).toEqual({ amount: null })
    expect(parseAmount('   ')).toEqual({ amount: null })
  })

  it('ปฏิเสธยอดที่ไม่ถูกต้อง', () => {
    expect(parseAmount('0').error).toBeDefined()
    expect(parseAmount('-10').error).toBeDefined()
    expect(parseAmount('10.999').error).toBeDefined() // ทศนิยมเกิน 2 ตำแหน่ง
    expect(parseAmount('abc').error).toBeDefined()
    expect(parseAmount('99999999999').error).toBeDefined() // ยาวเกิน 13 ตัวอักษรเมื่อเติม .00
  })
})

describe('formatPromptPayId', () => {
  it('จัดรูปแบบไว้แสดงผล', () => {
    expect(formatPromptPayId({ type: 'phone', id: '0812345678' })).toBe('081-234-5678')
    expect(formatPromptPayId({ type: 'nationalId', id: '1234567890121' })).toBe('1-2345-67890-12-1')
  })
})

describe('maskPromptPayId', () => {
  it('ซ่อนเลขบางหลัก เหลือแค่พอให้เจ้าของจำได้', () => {
    expect(maskPromptPayId({ type: 'phone', id: '0812345678' })).toBe('081-xxx-5678')
    expect(maskPromptPayId({ type: 'nationalId', id: '1234567890121' })).toBe('x-xxxx-xxxxx-12-1')
  })
})
