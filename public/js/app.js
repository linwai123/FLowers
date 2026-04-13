// app.js — 主逻辑入口，管理路由、首页、通用弹窗

// ── 路由管理 ─────────────────────────────────────────────────
let currentDetailId = null  // 当前打开的花卉详情id

function navTo(pageId, data) {
  showPage(pageId)
  if (pageId === 'page-home')   renderHome()
  if (pageId === 'page-camera') initCamera()
  if (pageId === 'page-detail') renderDetail(data.id)
  if (pageId === 'page-record') renderRecord(data && data.id)
}

// ── 首页渲染 ─────────────────────────────────────────────────
function renderHome() {
  const flowers = DB.getAll()
  const container = document.getElementById('home-body')
  const titleEl    = document.getElementById('home-sub')
  if (titleEl) titleEl.textContent = `共 ${flowers.length} 株花陪伴你`

  const reminders = flowers.filter(f => f.needWater)
  const remindBar = document.getElementById('remind-bar')
  if (remindBar) {
    if (reminders.length > 0) {
      remindBar.style.display = 'flex'
      remindBar.querySelector('span').textContent = `有 ${reminders.length} 株花需要浇水啦～`
    } else {
      remindBar.style.display = 'none'
    }
  }

  if (!container) return

  if (flowers.length === 0) {
    container.innerHTML = `
      <div class="empty-wrap">
        <div class="empty-emoji">🌱</div>
        <div class="empty-title">花园还是空的</div>
        <div class="empty-desc">拍一张花的照片<br>AI帮你识别，开始养花之旅吧</div>
        <button class="btn-primary" style="max-width:280px" onclick="navTo('page-camera')">📷 拍照识别第一株花</button>
      </div>`
    return
  }

  let html = ''

  // 需要浇水
  if (reminders.length > 0) {
    html += `<div class="section-head"><div class="section-dot dot-red"></div><div class="section-title">需要浇水</div></div>`
    html += `<div class="flower-grid">`
    reminders.forEach(f => { html += flowerCardHTML(f, true) })
    html += `</div>`
  }

  // 全部花卉
  html += `<div class="section-head"><div class="section-dot dot-warm"></div><div class="section-title">全部花卉</div></div>`
  html += `<div class="flower-grid">`
  flowers.forEach(f => { html += flowerCardHTML(f, false) })
  html += `</div>`

  container.innerHTML = html
}

function flowerCardHTML(f, isWater) {
  const illus  = getIllustration(f.flowerType || '')
  const dotCls = healthDotClass(f.healthStatus)
  const lastTx = f.lastCheckTime ? timeAgo(f.lastCheckTime) : '未检测'
  return `
    <div class="flower-card ${isWater ? 'water-card' : ''}" onclick="navTo('page-detail',{id:'${f.id}'})">
      <div class="illus-wrap" style="background:${illus.bg}">
        <span class="illus-emoji">${illus.emoji}</span>
        ${isWater
          ? `<div class="water-badge">💧</div>`
          : `<div class="health-dot ${dotCls}"></div>`}
      </div>
      <div class="card-info">
        <span class="card-name">${f.nickname || f.flowerType}</span>
        <span class="card-type">${f.flowerType}</span>
        <span class="card-hint ${isWater ? 'water' : ''}">${isWater ? '缺水了' : lastTx}</span>
      </div>
    </div>`
}

// ── 全局弹窗：输入框 ─────────────────────────────────────────
function showInputModal({ title, desc, placeholder, defaultVal, onConfirm }) {
  const mask    = document.getElementById('inputModal')
  const titleEl = document.getElementById('inputModal-title')
  const descEl  = document.getElementById('inputModal-desc')
  const inputEl = document.getElementById('inputModal-input')
  const confirmBtn = document.getElementById('inputModal-confirm')

  titleEl.textContent       = title || ''
  descEl.textContent        = desc  || ''
  inputEl.placeholder       = placeholder || ''
  inputEl.value             = defaultVal  || ''
  mask.classList.add('show')
  setTimeout(() => inputEl.focus(), 100)

  confirmBtn.onclick = () => {
    mask.classList.remove('show')
    onConfirm && onConfirm(inputEl.value.trim())
  }
}

function hideInputModal() {
  document.getElementById('inputModal').classList.remove('show')
}

// ── 全局弹窗：确认框 ─────────────────────────────────────────
function showConfirmModal({ title, desc, confirmText, danger, onConfirm }) {
  const mask    = document.getElementById('confirmModal')
  const titleEl = document.getElementById('confirmModal-title')
  const descEl  = document.getElementById('confirmModal-desc')
  const confirmBtn = document.getElementById('confirmModal-confirm')

  titleEl.textContent   = title || '确认'
  descEl.textContent    = desc  || ''
  confirmBtn.textContent = confirmText || '确认'
  confirmBtn.style.background = danger
    ? 'linear-gradient(135deg,#EF5350,#E57373)'
    : 'linear-gradient(135deg,#D4845A,#E8A87C)'
  mask.classList.add('show')

  confirmBtn.onclick = () => {
    mask.classList.remove('show')
    onConfirm && onConfirm()
  }
}

function hideConfirmModal() {
  document.getElementById('confirmModal').classList.remove('show')
}

// ── 初始化 ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Tab 切换
  document.querySelectorAll('.tab-item').forEach(item => {
    item.addEventListener('click', () => {
      const page = item.dataset.page
      navTo(page, {})
    })
  })

  // 首页加号按钮
  const addBtn = document.getElementById('home-add-btn')
  if (addBtn) addBtn.addEventListener('click', () => navTo('page-camera'))

  // 弹窗关闭（点遮罩）
  document.getElementById('inputModal').addEventListener('click', function(e) {
    if (e.target === this) hideInputModal()
  })
  document.getElementById('confirmModal').addEventListener('click', function(e) {
    if (e.target === this) hideConfirmModal()
  })

  // 默认显示首页
  navTo('page-home')
})
