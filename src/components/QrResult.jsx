import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { ID_TYPE_LABEL, maskPromptPayId } from '../lib/promptpay.js'
import { createQrCardImage } from '../lib/shareImage.js'

const bahtFormat = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' })

/**
 * แสดง QR ที่สร้างแล้วในรูปแบบ "สลิป": ยอดเงินตัวใหญ่ → QR → ผู้รับเงิน → ปุ่มดาวน์โหลด
 * props.result = { payload, target: { type, id }, amount }
 * props.isStale = true เมื่อผู้ใช้แก้ฟอร์มหลังสร้าง QR (QR นี้ไม่ตรงกับฟอร์มแล้ว)
 */
export default function QrResult({ result, isStale }) {
  const { payload, target, amount } = result
  const canvasRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)

  // แสดงเบอร์แบบซ่อนบางหลัก เพราะการ์ดนี้มักถูกส่งต่อให้คนอื่น
  const maskedId = maskPromptPayId(target)
  const recipientLabel = `โอนเข้าพร้อมเพย์ · ${ID_TYPE_LABEL[target.type]}`
  const displayAmount = amount === null ? null : bahtFormat.format(amount)

  async function handleDownload() {
    setSaving(true)
    try {
      const image = await createQrCardImage({
        qrCanvas: canvasRef.current,
        amountText: displayAmount,
        recipientLabel,
        recipientId: maskedId,
      })
      const link = document.createElement('a')
      link.href = image
      // ชื่อไฟล์ใช้แค่ 4 หลักท้าย ไม่ให้เบอร์เต็มติดไปกับไฟล์
      link.download = `promptpay-${target.id.slice(-4)}${amount === null ? '' : `-${amount.toFixed(2)}`}.png`
      link.click()
    } finally {
      setSaving(false)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(payload)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // เบราว์เซอร์ไม่อนุญาตให้คัดลอก ผู้ใช้ยังเลือกข้อความเองได้
    }
  }

  return (
    <article className="slip">
      <header className="slip-head">
        <h2>สแกนเพื่อจ่ายเงิน</h2>
        <p>PromptPay · พร้อมเพย์</p>
      </header>

      <div className="slip-section">
        {/* ยอดเงินอยู่บนสุดและตัวใหญ่ที่สุด เพราะผู้จ่ายดูยอดก่อนอย่างอื่น */}
        <p className="amount-label">{displayAmount ? 'ยอดที่ต้องชำระ' : 'ยอดเงิน'}</p>
        <p className={displayAmount ? 'amount' : 'amount amount-open'}>
          {displayAmount ?? 'ผู้จ่ายกรอกยอดเอง'}
        </p>

        {/* key = payload: สร้าง QR ใหม่เมื่อไร เอฟเฟกต์ตอนโผล่ (ตามธีม) จะเล่นใหม่ */}
        <div key={payload} className={`qr-frame ${isStale ? 'is-stale' : ''}`}>
          {/* qr-mover: ธีม Pixel ให้มือยักษ์ดัน QR เข้ามาจากขวา (ธีมอื่นอยู่นิ่ง) */}
          <div className="qr-mover">
            <QRCodeCanvas
              ref={canvasRef}
              value={payload}
              size={512} // วาดใหญ่ไว้ให้รูปที่ดาวน์โหลดคมชัด แต่แสดงผลตามขนาดกรอบ
              level="M"
              marginSize={4} // ขอบขาวรอบ QR (quiet zone) ช่วยให้กล้องอ่านง่าย
              style={{ width: '100%', height: 'auto' }}
              role="img"
              aria-label={`QR Code พร้อมเพย์ ${maskedId}${displayAmount ? ` ยอด ${displayAmount}` : ''}`}
            />
            <span className="qr-push-hand" aria-hidden="true" />
          </div>
          {/* ธีม Dark fantasy: ผ้าดำคลุม QR แล้วไหม้หายจากล่างขึ้นบน */}
          <span className="qr-cloth" aria-hidden="true" />
          {isStale && (
            <p className="stale-overlay" role="status">
              ข้อมูลในฟอร์มเปลี่ยนไปแล้ว
              <br />
              กด “สร้าง QR Code” อีกครั้ง
            </p>
          )}
        </div>
      </div>

      <div className="slip-divider" aria-hidden="true" />

      <div className="slip-section slip-recipient">
        <p className="recipient-label">{recipientLabel}</p>
        <p className="recipient-id" data-type={target.type}>
          {maskedId}
        </p>
        <p className="scan-tip">แอปธนาคารจะแสดงชื่อบัญชีจริงให้ผู้จ่ายตรวจก่อนกดยืนยัน</p>

        <button
          type="button"
          className="button"
          onClick={handleDownload}
          disabled={isStale || saving}
        >
          {saving ? 'กำลังสร้างรูป…' : 'ดาวน์โหลดรูปการ์ด QR'}
        </button>

        <details className="payload">
          <summary>ดูข้อมูลดิบใน QR (payload)</summary>
          <code>{payload}</code>
          <button type="button" className="link-button" onClick={handleCopy} disabled={isStale}>
            {copied ? 'คัดลอกแล้ว ✓' : 'คัดลอก'}
          </button>
        </details>
      </div>
    </article>
  )
}
