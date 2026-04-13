// util.js — 通用工具函数

// 系统花卉插画配置（emoji + 背景色）
const ILLUSTRATIONS = {
  '玫瑰':   { emoji: '🌹', bg: '#FFF0F0' },
  '向日葵': { emoji: '🌻', bg: '#FFFBEC' },
  '薰衣草': { emoji: '💐', bg: '#F5F0FF' },
  '郁金香': { emoji: '🌷', bg: '#FFF0F5' },
  '兰花':   { emoji: '🌸', bg: '#FFF5FA' },
  '多肉':   { emoji: '🪴', bg: '#F0FFF4' },
  '仙人掌': { emoji: '🌵', bg: '#F0FFF0' },
  '菊花':   { emoji: '🌼', bg: '#FFFBEC' },
  '荷花':   { emoji: '🪷', bg: '#FFF0F8' },
  '百合':   { emoji: '🌺', bg: '#FFF0F0' },
  '绿萝':   { emoji: '🌿', bg: '#F0FFF4' },
  '富贵竹': { emoji: '🎋', bg: '#F0FFF0' },
  '向日葵': { emoji: '🌻', bg: '#FFFBEC' },
  '吊兰':   { emoji: '🌿', bg: '#F4FFF4' },
  '默认':   { emoji: '🌿', bg: '#FFF8F0' }
}

function getIllustration(flowerType) {
  for (const [key, val] of Object.entries(ILLUSTRATIONS)) {
    if (flowerType && flowerType.includes(key)) return val
  }
  return ILLUSTRATIONS['默认']
}

function formatDate(isoStr) {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function timeAgo(isoStr) {
  if (!isoStr) return '未知'
  const diff = Date.now() - new Date(isoStr).getTime()
  const m = Math.floor(diff / 60000)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (m < 1)  return '刚刚'
  if (m < 60) return `${m}分钟前`
  if (h < 24) return `${h}小时前`
  if (d < 30) return `${d}天前`
  return formatDate(isoStr)
}

function statusClass(status) {
  return { '健康': 'tag-green', '缺水': 'tag-orange', '过浇': 'tag-blue', '病害': 'tag-red' }[status] || 'tag-warm'
}

function healthDotClass(status) {
  return { '健康': 'dot-healthy', '缺水': 'dot-warn', '过浇': 'dot-warn', '病害': 'dot-danger' }[status] || 'dot-healthy'
}

// 图片文件转 base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target.result) // 含 data:image/...;base64, 前缀
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// 压缩图片（canvas方案，减小上传体积）
function compressImage(file, maxWidth = 800, quality = 0.7) {
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const canvas = document.createElement('canvas')
      let { width, height } = img
      if (width > maxWidth) { height = height * maxWidth / width; width = maxWidth }
      canvas.width = width; canvas.height = height
      canvas.getContext('2d').drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
    img.src = url
  })
}

// 显示Toast
function showToast(msg, duration = 2000) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = msg
  el.classList.add('show')
  setTimeout(() => el.classList.remove('show'), duration)
}

// 显示/隐藏 Loading
function showLoading(text = '处理中...') {
  const el = document.getElementById('loadingMask')
  const textEl = document.getElementById('loadingText')
  if (el) el.classList.add('show')
  if (textEl) textEl.textContent = text
}
function hideLoading() {
  const el = document.getElementById('loadingMask')
  if (el) el.classList.remove('show')
}

// 简单路由：切换显示哪个 page
function showPage(pageId) {
  document.querySelectorAll('.page-view').forEach(el => el.style.display = 'none')
  const target = document.getElementById(pageId)
  if (target) target.style.display = 'block'
  // 更新 TabBar 高亮
  document.querySelectorAll('.tab-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === pageId)
  })
  window.scrollTo(0, 0)
}
