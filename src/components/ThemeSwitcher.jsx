import { useEffect, useState } from 'react'

// สไตล์ที่เลือกได้ แต่ละสไตล์มีทั้งแบบกลางวันและกลางคืน (ปุ่มเลื่อน) รวมเป็น 6 ธีม
const STYLES = [
  { id: 'normal', label: 'ปกติ' },
  { id: 'pixel', label: 'Pixel' },
  { id: 'fantasy', label: 'Fantasy' },
]

// สีแถบเบราว์เซอร์บนมือถือ ตาม "ธีม-โหมด"
const BROWSER_BAR_COLOR = {
  'light-light': '#0b1f3a',
  'dark-dark': '#070d18',
  'pixel-light': '#2d2a6e',
  'pixel-dark': '#0f0e1f',
  'fantasy-light': '#4a3f33',
  'fantasy-dark': '#07060b',
}

/**
 * ค่าที่ใส่ใน <html>:
 * - data-theme = light | dark (สไตล์ปกติ) หรือ pixel | fantasy
 * - data-mode  = light | dark (กลางวัน/กลางคืน)
 * CSS ใช้สองค่านี้เปลี่ยนสีทั้งเว็บ ส่วน index.html ตั้งค่าเดียวกันนี้ไว้ก่อนเว็บวาด กันจอกะพริบ
 */
function toThemeName(style, mode) {
  return style === 'normal' ? mode : style
}

function readStart() {
  const { theme, mode } = document.documentElement.dataset
  const style = theme === 'pixel' || theme === 'fantasy' ? theme : 'normal'
  return { style, mode: mode === 'dark' ? 'dark' : 'light' }
}

const SunIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="3.2" fill="#f5a623" />
    <path
      d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3"
      stroke="#f5a623"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
)

const MoonIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M10.5 2.2a6 6 0 1 0 3.3 9.9A5 5 0 0 1 10.5 2.2z" fill="#3a3f5c" />
  </svg>
)

/**
 * แถบเลือกธีม: แท็บเลือกสไตล์ + ปุ่มเลื่อนกลางวัน/กลางคืน
 * จำค่าที่เลือกไว้ใน localStorage ครั้งหน้าเปิดเว็บจะได้ธีมเดิม
 */
export default function ThemeSwitcher() {
  const [style, setStyle] = useState(() => readStart().style)
  const [mode, setMode] = useState(() => readStart().mode)
  const isDark = mode === 'dark'

  useEffect(() => {
    const theme = toThemeName(style, mode)
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.mode = mode
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', BROWSER_BAR_COLOR[`${theme}-${mode}`])
    try {
      localStorage.setItem('theme-style', style)
      localStorage.setItem('theme-mode', mode)
    } catch {
      // บางเบราว์เซอร์ (เช่นโหมดส่วนตัว) ไม่ให้บันทึก ก็แค่จำไม่ได้ ไม่เป็นไร
    }
  }, [style, mode])

  return (
    <div className="theme-controls">
      <div className="theme-switcher" role="group" aria-label="เลือกสไตล์">
        {STYLES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`style-${item.id}`}
            aria-pressed={style === item.id}
            onClick={() => setStyle(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ปุ่มเลื่อน: ไม่มีตัวหนังสือ ใช้ไอคอนพระอาทิตย์/พระจันทร์บนปุ่มกลมแทน */}
      <button
        type="button"
        role="switch"
        className="mode-toggle"
        aria-checked={isDark}
        aria-label="โหมดกลางคืน"
        onClick={() => setMode(isDark ? 'light' : 'dark')}
      >
        <span className="mode-knob">{isDark ? <MoonIcon /> : <SunIcon />}</span>
      </button>
    </div>
  )
}
