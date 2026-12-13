// ยักษ์ pixel ที่โผล่ขึ้นมาจากหลังการ์ดฟอร์มเวลากรอกผิด (แสดงเฉพาะธีม Pixel ซ่อนด้วย CSS)
// ตัวละครวาดเองด้วยตัวอักษร: 1 ตัวอักษร = 1 พิกเซล แก้หน้าตาได้โดยแก้ตัวอักษรในตาราง

const COLORS = {
  k: '#1b1a2e', // เส้นขอบ
  g: '#6abe30', // ผิวเขียว
  w: '#ffffff', // ตาขาว / ฟัน
  r: '#e4572e', // ตาแดง / แก้มแดงเพราะโกรธ
  b: '#1b1a2e', // คิ้วและปาก
  s: '#ffffff', // ควันพุ่งออกจากหัว
}

// สูง 17 แถว กว้าง 16 คอลัมน์ ('.' = โปร่งใส)
const BODY = [
  '..ss........ss..', // ควัน
  '.s..s......s..s.',
  '..ss........ss..',
  '...kkkkkkkkkk...', // หัว
  '..kggggggggggk..',
  '.kggggggggggggk.',
  '.kgbbggggggbbgk.', // คิ้วขมวด ด้านนอกสูง
  '.kgggbbggbbgggk.', // ด้านในต่ำ = หน้าโกรธ
  '.kggwwwggwwwggk.', // ตา
  '.kggwrwggwrwggk.',
  '.kgrggggggggrgk.', // แก้มแดง
  '.kggbbbbbbbbggk.', // ปากกัดฟัน
  '.kggbwbwwbwbggk.',
  '.kggbbbbbbbbggk.',
  '.kggggggggggggk.',
  'kggggggggggggggk', // ไหล่ (จมอยู่หลังการ์ด)
  'kggggggggggggggk',
]

// มือที่เกาะขอบการ์ด
const HAND = ['.kkkkk.', 'kgkgkgk', 'kgkgkgk', '.kkkkk.']

function PixelSprite({ rows, className }) {
  const width = rows[0].length
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges" // ไม่ให้ขอบพิกเซลเบลอ
      aria-hidden="true"
    >
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '.' ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1"
              height="1"
              fill={COLORS[cell]}
              className={cell === 's' ? 'steam' : undefined}
            />
          ),
        ),
      )}
    </svg>
  )
}

/**
 * @param {{ shout: string | null }} props ข้อความที่ยักษ์ตะโกน, null = ไม่โกรธ (หลบลงไป)
 * ข้อความ error จริงยังอยู่ใต้ช่องกรอกเหมือนเดิม ยักษ์เป็นแค่ของตกแต่ง (aria-hidden)
 */
export default function WallMonster({ shout }) {
  const angry = Boolean(shout)
  return (
    <>
      {/* ตัวยักษ์อยู่ "หลัง" การ์ด */}
      <div className={`wall-monster ${angry ? 'is-angry' : ''}`} aria-hidden="true">
        <PixelSprite rows={BODY} className="monster-body" />
      </div>
      {/* มือและคำพูดอยู่ "หน้า" การ์ด เหมือนเกาะขอบกำแพงอยู่ */}
      <div className={`wall-monster-front ${angry ? 'is-angry' : ''}`} aria-hidden="true">
        <PixelSprite rows={HAND} className="monster-hand" />
        <PixelSprite rows={HAND} className="monster-hand" />
        {angry && <p className="monster-shout">{shout}</p>}
      </div>
    </>
  )
}
