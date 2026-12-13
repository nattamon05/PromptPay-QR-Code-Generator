// ตัวละครที่โผล่จากหลังการ์ดฟอร์มเวลากรอกผิด
// - ธีม Pixel: ออร์คยักษ์ ตัวใหญ่จนเห็นแค่ครึ่งหัว มือเกาะขอบการ์ด มีไอน้ำ
// - ธีม Fantasy: อัศวินเกราะดำขนนกปลิว ลุกขึ้นมายืนเต็มตัวบนขอบการ์ด สองมือจับดาบที่ปักพื้น
// ทั้งสองตัววาดไว้พร้อมกัน แล้วให้ CSS เลือกแสดงตามธีม (ธีมอื่นไม่แสดงเลย)

// ---------- ออร์คยักษ์: วาดด้วยสี่เหลี่ยม [x, y, กว้าง, สูง, สี, class] หน่วยละ 1 พิกเซล ----------
const SKIN = '#8cbf54'
const SKIN_DARK = '#5e8a35'
const OUTLINE = '#1b1a2e'
const TUSK = '#f4efe1'
const BAND = '#e8742c' // ปลอกแขนสีส้ม
const GIANT = [
  [6, 0, 20, 22, OUTLINE], // เส้นขอบหัว
  [3, 8, 4, 6, OUTLINE], // หูซ้าย
  [25, 8, 4, 6, OUTLINE], // หูขวา
  [4, 9, 3, 4, SKIN],
  [25, 9, 3, 4, SKIN],
  [7, 1, 18, 21, SKIN],
  [7, 1, 18, 2, '#a6d46c'], // แสงบนหัวโล้น
  [8, 9, 7, 2, SKIN_DARK], // คิ้วหนา
  [17, 9, 7, 2, SKIN_DARK],
  [13, 11, 2, 1, SKIN_DARK], // หัวคิ้วกดต่ำ = หน้าโกรธ
  [17, 11, 2, 1, SKIN_DARK],
  [9, 11, 4, 2, '#ffd23f', 'eye'], // ตาเหลือง
  [19, 11, 4, 2, '#ffd23f', 'eye'],
  [11, 11, 1, 2, OUTLINE], // ลูกตาเหลือบเข้ากลาง
  [20, 11, 1, 2, OUTLINE],
  [15, 12, 2, 4, SKIN_DARK], // จมูก
  [10, 17, 12, 2, OUTLINE], // ปาก
  [11, 15, 2, 3, TUSK], // เขี้ยวงอกขึ้นจากกรามล่าง
  [19, 15, 2, 3, TUSK],
  [7, 20, 18, 2, SKIN_DARK], // เงาใต้คาง
  [0, 22, 32, 4, OUTLINE], // ไหล่ (จมอยู่หลังการ์ด)
  [1, 23, 30, 3, SKIN],
]
// ไอน้ำ (อยู่เหนือหัว ค่า y ติดลบ)
const STEAM = [
  [0, -4, 2, 2],
  [1, -7, 2, 2],
  [30, -5, 2, 2],
  [29, -8, 2, 2],
]
const ORC_HAND = [
  [0, 0, 8, 5, OUTLINE],
  [0, 0, 8, 4, SKIN],
  [1, 3, 1, 2, OUTLINE], // ร่องนิ้ว
  [3, 3, 1, 2, OUTLINE],
  [5, 3, 1, 2, OUTLINE],
  [0, 4, 8, 1, BAND],
]

// ---------- อัศวินขนนกดำปลิว: สร้างรายการสี่เหลี่ยมด้วยฟังก์ชัน จะได้อ่านเป็นส่วนๆ ----------
// ภาพกว้าง 37 สูง 59 ช่อง วาดจากหลังไปหน้า (ผ้าคลุม → ขา → ดาบ → ตัว → แขน → หมวก → ขนนก)
// ส่วนที่ขยับ (ขนนกปลิว ชายผ้าคลุมสะบัด) วาดไว้ 2 ท่า: frame-a กับ frame-b แล้วให้ CSS สลับกันแสดง
const K = '#08080c' // เส้นขอบ
const STEEL = '#3d4055' // เกราะ
const STEEL_LIT = '#6b7090' // เกราะด้านที่โดนแสง
const STEEL_BRIGHT = '#8f95b3' // ถุงมือเหล็ก
const SHINE = '#c9d0dc' // สันเหล็กเงา
const SHADE = '#262838'
const TRIM = '#7a7f8c' // ขอบเกราะ
const BLADE = '#e6e9ee'
const BLADE_SHADE = '#9aa0aa'
const GOLD = '#d4a82a' // ด้ามจับและโกร่งดาบ
const GRIP = '#3a2a1a'
const CAPE = '#18161f'
const CAPE_DARK = '#0d0c12'
const CAPE_LIT = '#3a3646' // ขอบผ้าคลุม ให้มองเห็นบนพื้นมืด
const PLUME = '#26262e'
const PLUME_LIT = '#4d4d5c'
const RED_EYE = '#ff2e2e'

function buildKnight() {
  const rects = []
  const r = (x, y, w, h, fill, cls) => rects.push([x, y, w, h, fill, cls])
  // สี่เหลี่ยมที่มีเส้นขอบดำรอบ 1 ช่อง
  const o = (x, y, w, h, fill) => {
    r(x - 1, y - 1, w + 2, h + 2, K)
    r(x, y, w, h, fill)
  }
  const capeEdges = (y) => {
    const s = y < 19 ? 0 : Math.floor((y - 19) / 5)
    return y < 19 ? [9, 28] : [7 - s, 29 + s]
  }

  // ผ้าคลุม: คอตั้งสูงด้านหลังหมวก แล้วบานออกถึงพื้น
  for (let y = 15; y < 54; y++) {
    const [L, R] = capeEdges(y)
    r(L, y, R - L, 1, K)
    r(L + 1, y, R - L - 2, 1, CAPE)
    r(L + 1, y, 1, 1, CAPE_LIT)
    r(R - 2, y, 1, 1, CAPE_LIT)
    r(L + 4, y, 1, 1, CAPE_DARK)
    r(R - 6, y, 1, 1, CAPE_DARK)
  }
  // ชายผ้าขาดรุ่ย สลับ 2 ท่าให้ดูเหมือนโดนลม
  for (const frame of [0, 1]) {
    for (let y = 54; y < 58; y++) {
      const [L, R] = capeEdges(y)
      for (let x = L; x < R; x += 3) {
        if ((Math.floor(x / 3) + y + frame) % 3 !== 0) r(x, y, 2, 1, CAPE, frame ? 'frame-b' : 'frame-a')
      }
    }
  }

  // ขาและรองเท้าเหล็ก
  for (const x of [13, 21]) {
    o(x, 44, 3, 12, STEEL)
    r(x, 44, 1, 12, STEEL_LIT)
    r(x, 48, 3, 2, SHINE) // สนับเข่า
    o(x - 1, 56, 5, 2, SHADE)
  }

  // กระโปรงเกราะซ้อนเป็นชั้น
  for (let i = 0; i < 5; i++) {
    const w = 11 + i * 2
    const x = 18 - Math.floor(w / 2)
    r(x, 34 + i * 2, w, 2, K)
    r(x + 1, 34 + i * 2, w - 2, 1, i % 2 ? STEEL : STEEL_LIT)
  }

  // ดาบปักพื้นอยู่ด้านหน้า
  r(16, 39, 5, 20, K)
  r(17, 39, 3, 19, BLADE)
  r(19, 39, 1, 19, BLADE_SHADE)
  r(18, 41, 1, 15, BLADE_SHADE) // ร่องกลางใบดาบ
  o(12, 37, 13, 1, GOLD) // โกร่งดาบ
  r(11, 38, 2, 1, K)
  r(24, 38, 2, 1, K)
  o(17, 35, 3, 2, GRIP)

  // ลำตัว: อกกว้าง เอวคอด
  o(12, 19, 13, 8, STEEL)
  o(13, 27, 11, 7, STEEL)
  r(12, 19, 3, 8, STEEL_LIT)
  r(13, 27, 2, 7, STEEL_LIT)
  r(18, 19, 1, 14, SHINE)
  r(12, 23, 13, 1, K)
  r(14, 24, 9, 1, STEEL_LIT)

  // เกราะไหล่ซ้อน 4 ชั้น
  for (const x of [4, 24]) {
    r(x, 17, 9, 10, K)
    for (let i = 0; i < 4; i++) {
      r(x + 1, 18 + i * 2, 7, 1, i === 0 ? STEEL_BRIGHT : STEEL_LIT)
      r(x + 1, 19 + i * 2, 7, 1, SHADE)
    }
    r(x + 1, 25, 7, 1, TRIM)
  }

  // แขน: ต้นแขนลงข้างตัว แล้วแขนท่อนล่างเฉียงเข้ามาจับด้ามดาบ
  o(6, 27, 4, 4, STEEL)
  o(28, 27, 4, 4, STEEL)
  o(7, 31, 4, 2, STEEL_LIT)
  o(9, 32, 4, 2, STEEL_LIT)
  o(11, 33, 4, 2, STEEL)
  o(27, 31, 4, 2, STEEL)
  o(25, 32, 4, 2, STEEL)
  o(23, 33, 4, 2, STEEL)

  // หัวด้ามดาบเหนือมือ + ถุงมือเหล็กสองข้างกำด้าม
  r(16, 27, 5, 5, K)
  r(17, 28, 3, 3, GOLD)
  r(17, 28, 1, 1, '#fff2b0')
  for (const x of [14, 19]) {
    o(x, 31, 4, 4, STEEL_BRIGHT)
    r(x, 31, 4, 1, SHINE)
    r(x + 1, 33, 1, 2, K) // ร่องนิ้ว
    r(x + 3, 33, 1, 2, K)
  }

  // คอเกราะ + หมวก (ขอบบนมน คางสอบลง)
  o(14, 16, 9, 3, STEEL)
  r(14, 5, 9, 1, K)
  r(13, 6, 11, 1, K)
  r(12, 7, 13, 9, K)
  r(13, 16, 11, 1, K)
  r(14, 17, 9, 1, K)
  r(14, 6, 9, 1, STEEL_LIT)
  r(13, 7, 11, 9, STEEL)
  r(14, 16, 9, 1, STEEL)
  r(13, 7, 3, 9, STEEL_LIT)
  r(18, 5, 1, 6, SHINE) // สันหมวก
  r(13, 10, 11, 2, K) // ช่องมอง
  r(14, 11, 3, 1, RED_EYE, 'eye')
  r(20, 11, 3, 1, RED_EYE, 'eye')
  for (const x of [16, 18, 20]) r(x, 13, 1, 2, K) // รูหายใจ

  // ขนนกบนยอดหมวก ปลิวไปทางขวา (2 ท่า)
  for (const frame of [0, 1]) {
    const cls = frame ? 'frame-b' : 'frame-a'
    const rows = [
      [19, 2, 6],
      [19, 3, 10],
      [20, 4, 13],
      [22, 5, 13],
      [25, 6 + frame, 10],
      [29, 7 + frame, 6],
    ]
    r(17, 2, 3, 4, K, cls)
    r(18, 3, 1, 2, PLUME, cls)
    rows.forEach(([x, y, w]) => r(x, y - 1, w + 1, 3, K, cls))
    rows.forEach(([x, y, w], j) => r(x, y, w, 1, j % 2 ? PLUME : PLUME_LIT, cls))
  }
  return rects
}
const KNIGHT = buildKnight()

function RectSprite({ rects, viewBox, className }) {
  return (
    <svg className={className} viewBox={viewBox} shapeRendering="crispEdges" aria-hidden="true">
      {rects.map(([x, y, w, h, fill, cls], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={fill} className={cls} />
      ))}
    </svg>
  )
}

/**
 * @param {{ shout: string | null }} props ข้อความที่ตัวละครตะโกน, null = ไม่มีอะไรผิด (หลบลงไป)
 * ข้อความ error จริงยังอยู่ใต้ช่องกรอกเหมือนเดิม ตัวละครเป็นแค่ของตกแต่ง (aria-hidden)
 */
export default function WallMonster({ shout }) {
  const angry = shout ? 'is-angry' : ''
  const steam = STEAM.map(([x, y, w, h]) => [x, y, w, h, '#ffffff', 'steam'])
  return (
    <>
      {/* ตัวละครอยู่ "หลัง" การ์ด */}
      <div className={`wall-monster ${angry}`} aria-hidden="true">
        <RectSprite rects={[...GIANT, ...steam]} viewBox="0 -8 32 34" className="monster-giant" />
        <RectSprite rects={KNIGHT} viewBox="0 0 37 59" className="monster-knight" />
      </div>
      {/* มือออร์คและคำพูดอยู่ "หน้า" การ์ด เหมือนเกาะขอบกำแพงอยู่ */}
      <div className={`wall-monster-front ${angry}`} aria-hidden="true">
        <RectSprite rects={ORC_HAND} viewBox="0 0 8 5" className="monster-hand" />
        <RectSprite rects={ORC_HAND} viewBox="0 0 8 5" className="monster-hand" />
        {shout && <p className="monster-shout">{shout}</p>}
      </div>
    </>
  )
}
