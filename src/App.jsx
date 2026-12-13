import { useEffect, useRef, useState } from 'react'
import QrResult from './components/QrResult.jsx'
import ThemeSwitcher from './components/ThemeSwitcher.jsx'
import WallMonster from './components/WallMonster.jsx'
import {
  ID_TYPE_LABEL,
  formatPromptPayId,
  generatePayload,
  parseAmount,
  parsePromptPayId,
} from './lib/promptpay.js'

// ยอดที่ร้านค้าใช้บ่อย กดแล้วใส่ยอดให้ทันที ไม่ต้องพิมพ์
const QUICK_AMOUNTS = [20, 50, 100, 500]

export default function App() {
  // ค่าที่ผู้ใช้พิมพ์ในฟอร์ม
  const [idInput, setIdInput] = useState('')
  const [amountInput, setAmountInput] = useState('')
  // ข้อความ error ของแต่ละช่อง (แสดงหลังกดปุ่ม)
  const [errors, setErrors] = useState({})
  // QR ที่สร้างล่าสุด (null = ยังไม่ได้สร้าง)
  const [result, setResult] = useState(null)
  const resultRef = useRef(null)

  function handleSubmit(event) {
    event.preventDefault() // ไม่ให้เบราว์เซอร์รีโหลดหน้าเวลาส่งฟอร์ม

    const target = parsePromptPayId(idInput)
    const money = parseAmount(amountInput)
    setErrors({ id: target.error, amount: money.error })

    if (target.error || money.error) {
      setResult(null)
      return
    }

    setResult({
      payload: generatePayload(target.id, money.amount),
      target,
      amount: money.amount,
      // จำค่าในฟอร์มตอนกดสร้างไว้ เพื่อเช็กว่าผู้ใช้แก้ฟอร์มหลังจากนั้นหรือไม่
      idInput,
      amountInput,
    })
  }

  function changeAmount(value) {
    setAmountInput(value)
    setErrors((prev) => ({ ...prev, amount: undefined }))
  }

  // ถ้าแก้ฟอร์มหลังสร้าง QR แล้ว QR เดิมจะไม่ตรงกับฟอร์ม → เบลอ QR ไว้ กันคนสแกนผิดยอด
  const isStale =
    result !== null && (result.idInput !== idInput || result.amountInput !== amountInput)

  // บนมือถือ QR อยู่ใต้ฟอร์ม → เลื่อนจอลงไปให้เห็นหลังสร้างเสร็จ
  useEffect(() => {
    if (result && window.matchMedia('(max-width: 767px)').matches) {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [result])

  const idHint = getIdHint(idInput)
  const currentAmount = parseAmount(amountInput).amount

  return (
    <div className="app">
      <header className="hero">
        <div className="topbar">
          <ThemeSwitcher />
        </div>
        <p className="trust">
          <LockIcon /> ข้อมูลไม่ออกจากเครื่องของคุณ
        </p>
        <h1>
          สร้าง QR <span className="nowrap">รับเงินพร้อมเพย์</span>
        </h1>
        <p className="hero-sub">ใส่เบอร์โทรหรือเลขบัตรประชาชน ระบุยอด แล้วให้ผู้จ่ายสแกนด้วยแอปธนาคาร</p>
      </header>

      <main className="layout">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <WallMonster shout={getMonsterShout(idInput, amountInput, errors)} />
          <h2 className="card-title">ข้อมูลผู้รับเงิน</h2>

          <div className="field">
            <label htmlFor="promptpay-id">เบอร์โทรศัพท์ หรือ เลขบัตรประชาชน</label>
            <input
              id="promptpay-id"
              inputMode="numeric"
              autoComplete="off"
              placeholder="เช่น 0812345678"
              value={idInput}
              onChange={(event) => {
                setIdInput(event.target.value)
                setErrors((prev) => ({ ...prev, id: undefined }))
              }}
              aria-invalid={Boolean(errors.id)}
              aria-describedby="promptpay-id-message"
            />
            <p
              id="promptpay-id-message"
              className={`message ${errors.id ? 'error' : idHint.ok ? 'ok' : ''}`}
            >
              {errors.id ?? idHint.text}
            </p>
          </div>

          <div className="field">
            <label htmlFor="amount">
              จำนวนเงิน <span className="optional">ไม่บังคับ</span>
            </label>
            <div className="input-prefix">
              <span aria-hidden="true">฿</span>
              <input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amountInput}
                onChange={(event) => changeAmount(event.target.value)}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby="amount-message"
              />
            </div>

            <div className="chips" role="group" aria-label="ยอดด่วน">
              {QUICK_AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="chip"
                  aria-pressed={currentAmount === value}
                  onClick={() => changeAmount(String(value))}
                >
                  ฿{value}
                </button>
              ))}
            </div>

            <p id="amount-message" className={`message ${errors.amount ? 'error' : ''}`}>
              {errors.amount ?? 'เว้นว่างได้ ผู้จ่ายจะกรอกยอดเองในแอปธนาคาร'}
            </p>
          </div>

          <button type="submit" className="button">
            สร้าง QR Code
          </button>
        </form>

        <section className="result" ref={resultRef} aria-live="polite">
          {result ? <QrResult result={result} isStale={isStale} /> : <EmptyState />}
        </section>
      </main>

      <footer className="footer">
        ทำงานในเบราว์เซอร์ทั้งหมด ไม่มีการส่งเบอร์หรือยอดเงินไปที่เซิร์ฟเวอร์
      </footer>
    </div>
  )
}

/** ข้อความช่วยใต้ช่องเลขพร้อมเพย์ บอกระหว่างพิมพ์ว่าระบบเข้าใจว่าเป็นเลขประเภทไหน */
function getIdHint(input) {
  const parsed = parsePromptPayId(input)
  if (parsed.type) {
    return { ok: true, text: `✓ ${ID_TYPE_LABEL[parsed.type]} ${formatPromptPayId(parsed)}` }
  }
  const count = input.replace(/\D/g, '').length
  if (count > 0) {
    return { ok: false, text: `พิมพ์แล้ว ${count} หลัก (เบอร์โทร 10 หลัก / เลขบัตร 13 หลัก)` }
  }
  return { ok: false, text: 'เบอร์มือถือ 10 หลัก หรือเลขบัตรประชาชน 13 หลัก' }
}

/**
 * คำที่ยักษ์ในธีม Pixel ตะโกนเมื่อกรอกผิด (null = ไม่มีอะไรผิด)
 * เช็กระหว่างพิมพ์เฉพาะสิ่งที่ผิดแน่ๆ เช่นพิมพ์ตัวอักษร หรือเลขเกิน ส่วนที่ยังพิมพ์ไม่จบ (เช่น 9 หลัก) จะรอให้กดปุ่มก่อน
 */
function getMonsterShout(idInput, amountInput, errors) {
  if (/[^\d\s()+-]/.test(idInput)) return 'ตัวเลขเท่านั้น!!'
  if (idInput.replace(/\D/g, '').length > 13) return 'เกิน 13 หลักแล้ว!!'
  if (/[^\d.,\s]/.test(amountInput)) return 'ยอดเงินต้องเป็นตัวเลข!!'
  if (/\.\d{3}/.test(amountInput) || amountInput.split('.').length > 2) return 'ทศนิยมแค่ 2 ตำแหน่ง!!'
  if (errors.id || errors.amount) return 'ตรวจอีกทีซิ!!'
  return null
}

/** แสดงก่อนสร้าง QR: บอกวิธีใช้ 3 ขั้นแทนกล่องว่าง */
function EmptyState() {
  return (
    <div className="card empty">
      <h2 className="card-title">ใช้งานง่าย 3 ขั้นตอน</h2>
      <ol className="steps">
        <li>
          <strong>ใส่เบอร์พร้อมเพย์</strong>
          <span>เบอร์มือถือหรือเลขบัตรประชาชนที่ผูกพร้อมเพย์ไว้</span>
        </li>
        <li>
          <strong>ระบุยอดเงิน</strong>
          <span>พิมพ์เอง กดปุ่มยอดด่วน หรือเว้นว่างให้ผู้จ่ายกรอก</span>
        </li>
        <li>
          <strong>ให้ผู้จ่ายสแกน</strong>
          <span>แอปธนาคารจะแสดงชื่อบัญชีและยอดให้ตรวจก่อนโอน</span>
        </li>
      </ol>
    </div>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}
