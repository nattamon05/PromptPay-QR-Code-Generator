/**
 * วาด "การ์ด QR" สำหรับดาวน์โหลด: หัวการ์ด + ยอดเงิน + QR + เบอร์ที่ซ่อนบางหลัก
 * คนที่ได้รับรูปทาง LINE หรือเห็นรูปที่ปริ้นท์ติดหน้าร้าน จะรู้ทันทีว่าโอนให้ใคร ยอดเท่าไร
 *
 * ใช้ <canvas> ของเบราว์เซอร์วาดทีละชิ้น แล้วแปลงเป็นไฟล์ PNG
 */

const FONT = '"IBM Plex Sans Thai", "Noto Sans Thai", "Leelawadee UI", sans-serif'
const COLORS = {
  ink: '#0b1f3a',
  muted: '#5b6b82',
  money: '#0b6b50',
  border: '#d5dce8',
}

/**
 * @param {object} options
 * @param {HTMLCanvasElement} options.qrCanvas  canvas ที่มีรูป QR อยู่แล้ว
 * @param {string|null} options.amountText     เช่น "฿100.00" หรือ null ถ้าไม่ระบุยอด
 * @param {string} options.recipientLabel       เช่น "โอนเข้าพร้อมเพย์ · เบอร์โทรศัพท์"
 * @param {string} options.recipientId          เช่น "081-xxx-5678"
 * @returns {Promise<string>} รูป PNG แบบ data URL
 */
export async function createQrCardImage({ qrCanvas, amountText, recipientLabel, recipientId }) {
  // รอฟอนต์โหลดเสร็จก่อนวาด ไม่อย่างนั้นตัวหนังสือในรูปจะเป็นฟอนต์สำรอง
  // ฟอนต์ถูกแบ่งเป็นไฟล์ตามชุดตัวอักษร (ไทย / อังกฤษ+ตัวเลข) จึงส่งตัวอย่างทั้งสองชุดไปให้โหลดครบ
  // ธีม Pixel / Fantasy ใช้ฟอนต์อื่นกับตัวเลขบนหน้าเว็บ ไฟล์ตัวเลขของ IBM Plex จึงยังไม่เคยถูกโหลด
  await Promise.all(
    ['400', '600', '700'].map((weight) =>
      document.fonts.load(`${weight} 40px ${FONT}`, 'สแกน฿ PromptPay 0123456789'),
    ),
  ).catch(() => {})

  const width = 1080
  const height = 1500
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const centerX = width / 2

  function text(value, y, { size, weight = 400, color = COLORS.ink }) {
    ctx.font = `${weight} ${size}px ${FONT}`
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(value, centerX, y)
  }

  // พื้นหลัง และแถบหัวสีกรมท่า
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = COLORS.ink
  ctx.fillRect(0, 0, width, 200)
  text('สแกนเพื่อจ่ายเงิน', 86, { size: 56, weight: 700, color: '#ffffff' })
  text('PromptPay · พร้อมเพย์', 146, { size: 32, color: 'rgba(255, 255, 255, 0.75)' })

  // ยอดเงิน (ตัวใหญ่ที่สุดในรูป)
  if (amountText) {
    text('ยอดที่ต้องชำระ', 282, { size: 34, color: COLORS.muted })
    text(amountText, 372, { size: 104, weight: 700, color: COLORS.money })
  } else {
    text('ยอดเงิน', 282, { size: 34, color: COLORS.muted })
    text('ผู้จ่ายกรอกยอดเอง', 362, { size: 60, weight: 600 })
  }

  // รูป QR (ปิดการเกลี่ยภาพ ให้ขอบจุด QR คมชัด สแกนง่าย)
  const qrSize = 700
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(qrCanvas, (width - qrSize) / 2, 460, qrSize, qrSize)

  // เส้นประคั่น
  ctx.strokeStyle = COLORS.border
  ctx.lineWidth = 3
  ctx.setLineDash([14, 12])
  ctx.beginPath()
  ctx.moveTo(80, 1215)
  ctx.lineTo(width - 80, 1215)
  ctx.stroke()

  // ผู้รับเงิน
  text(recipientLabel, 1285, { size: 32, color: COLORS.muted })
  text(recipientId, 1350, { size: 50, weight: 600 })
  text('สแกนได้กับแอปธนาคารทุกธนาคาร', 1440, { size: 28, color: COLORS.muted })

  return canvas.toDataURL('image/png')
}
