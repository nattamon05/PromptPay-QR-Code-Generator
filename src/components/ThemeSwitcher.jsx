import { useEffect, useState } from 'react'

// ธีมที่เลือกได้ ชื่อ (id) ต้องตรงกับ [data-theme='...'] ใน index.css
const THEMES = [
  { id: 'light', icon: '☀️', label: 'ขาว' },
  { id: 'dark', icon: '🌙', label: 'ดำ' },
  { id: 'pixel', icon: '👾', label: 'Pixel' },
]

// สีแถบเบราว์เซอร์บนมือถือของแต่ละธีม
const BROWSER_BAR_COLOR = { light: '#0b1f3a', dark: '#070d18', pixel: '#2d2a6e' }

/**
 * ปุ่มเลือกธีม
 * หลักการ: ใส่ data-theme="..." ไว้ที่แท็ก <html> แล้วให้ CSS เปลี่ยนค่าตัวแปรสีตามธีม
 * และจำธีมที่เลือกไว้ใน localStorage ครั้งหน้าเปิดเว็บจะได้ธีมเดิม
 */
export default function ThemeSwitcher() {
  // อ่านธีมที่สคริปต์ใน index.html ตั้งไว้แล้วตอนเปิดหน้า (กันจอกะพริบเป็นสีขาวก่อน)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR_COLOR[theme])
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // บางเบราว์เซอร์ (เช่นโหมดส่วนตัว) ไม่ให้บันทึก ก็แค่จำไม่ได้ ไม่เป็นไร
    }
  }, [theme])

  return (
    <div className="theme-switcher" role="group" aria-label="เลือกธีม">
      {THEMES.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={theme === item.id}
          onClick={() => setTheme(item.id)}
        >
          <span aria-hidden="true">{item.icon}</span> {item.label}
        </button>
      ))}
    </div>
  )
}
