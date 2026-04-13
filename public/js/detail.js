// detail.js — 花卉详情页逻辑

function renderDetail(flowerId) {
  currentDetailId = flowerId
  const flower = DB.getById(flowerId)
  const wrap = document.getElementById('detail-body')
  if (!wrap) return

  if (!flower) {
    wrap.innerHTML = `<div class="empty-wrap"><div class="empty-emoji">🌿</div><div class="empty-title">找不到该花卉</div></div>`
    return
  }

  const illus   = getIllustration(flower.flowerType || '')
  const scls    = statusClass(flower.healthStatus)
  const lastTx  = flower.lastCheckTime ? timeAgo(flower.lastCheckTime) : '未检测'
  const createD = flower.createTime ? formatDate(flower.createTime) : ''
  const photos  = (flower.photos || []).slice().reverse().slice(0, 8)

  const coverHTML = flower.coverImage
    ? `<img src="${flower.coverImage}" alt="${flower.flowerType}">`
    : `<div class="detail-cover-illus" style="background:${illus.bg}">${illus.emoji}</div>`

  const albumHTML = photos.length > 0
    ? `<div class="album-card">
        <div class="album-head">
          <span class="album-title">📸 成长相册</span>
          <span class="view-all" onclick="navTo('page-record',{id:'${flowerId}'})">全部 ›</span>
        </div>
        <div class="album-scroll">
          ${photos.map((p, i) => `
            <div class="thumb-item" onclick="previewDetailPhoto(${i})">
              <img class="thumb-img" src="${p.url}" alt="照片">
              <span class="thumb-date">${p.time ? formatDate(p.time) : ''}</span>
              <div class="thumb-status tag ${statusClass(p.healthStatus)}">${p.healthStatus || ''}</div>
            </div>`).join('')}
        </div>
      </div>`
    : ''

  wrap.innerHTML = `
    <div class="detail-cover">${coverHTML}
      <div class="del-btn" onclick="deleteFlower('${flowerId}')">🗑️</div>
    </div>

    <div class="name-card">
      <div class="name-row">
        <span class="flower-nickname" id="detail-nickname">${flower.nickname || flower.flowerType}</span>
        <span class="edit-btn-sm" onclick="editNickname('${flowerId}')">✏️</span>
      </div>
      <span class="flower-type-tag">${flower.flowerType}</span>
    </div>

    <div class="status-card">
      <div class="s-item">
        <span class="s-key">健康状态</span>
        <span class="tag ${scls}">${flower.healthStatus || '未检测'}</span>
      </div>
      <div class="divider"></div>
      <div class="s-item">
        <span class="s-key">浇水需求</span>
        <span class="water-pill ${flower.needWater ? 'need' : 'ok'}">
          ${flower.needWater ? '💧 需要浇水' : '✅ 水分充足'}
        </span>
      </div>
      <div class="divider"></div>
      <div class="s-item">
        <span class="s-key">最近检测</span>
        <span class="s-val">${lastTx}</span>
      </div>
      <div class="divider"></div>
      <div class="s-item">
        <span class="s-key">加入日期</span>
        <span class="s-val">${createD}</span>
      </div>
      ${flower.needWater
        ? `<button class="watered-btn" onclick="markWatered('${flowerId}')">💧 记录浇水</button>`
        : ''}
    </div>

    ${flower.description ? `
    <div class="report-card">
      <span class="report-title">📋 最新分析报告</span>
      <span class="report-text">${flower.description}</span>
      <div class="advice-box">
        <span class="advice-label">💡 浇水建议</span>
        <span class="advice-text">${flower.waterAdvice || ''}</span>
      </div>
    </div>` : ''}

    <div class="check-card">
      <button class="check-btn" onclick="checkAgain('${flowerId}')">📷 再次拍照检测</button>
      <span class="check-hint">定期检测，及时了解花卉状态</span>
    </div>

    ${albumHTML}
    <div style="height:20px"></div>`

  // 存照片列表供预览用
  window._detailPhotos = photos
}

// 预览相册照片
function previewDetailPhoto(index) {
  const photos = window._detailPhotos || []
  if (!photos[index]) return
  // 简单用浏览器新标签预览
  const w = window.open()
  w.document.write(`<img src="${photos[index].url}" style="max-width:100%;height:auto;">`)
}

// 编辑昵称
function editNickname(flowerId) {
  const flower = DB.getById(flowerId)
  showInputModal({
    title: '修改名字 ✏️',
    desc: '给你的花改一个新名字',
    placeholder: '输入新名字...',
    defaultVal: flower ? (flower.nickname || flower.flowerType) : '',
    onConfirm(val) {
      if (!val) return
      DB.update(flowerId, { nickname: val })
      const el = document.getElementById('detail-nickname')
      if (el) el.textContent = val
      showToast('名字已更新 ✅')
    }
  })
}

// 记录浇水
function markWatered(flowerId) {
  showConfirmModal({
    title: '记录浇水 💧',
    desc: '确认已经给这株花浇水了吗？',
    confirmText: '已浇水',
    onConfirm() {
      DB.update(flowerId, { needWater: false, lastWateredTime: new Date().toISOString() })
      showToast('已记录浇水 ✅')
      renderDetail(flowerId)
    }
  })
}

// 再次拍照检测
function checkAgain(flowerId) {
  initCamera({ flowerId })
  navTo('page-camera')
}

// 删除花卉
function deleteFlower(flowerId) {
  const flower = DB.getById(flowerId)
  const name = flower ? (flower.nickname || flower.flowerType) : '这株花'
  showConfirmModal({
    title: '确认删除',
    desc: `确定要从花园中移除「${name}」吗？此操作不可恢复。`,
    confirmText: '删除',
    danger: true,
    onConfirm() {
      DB.remove(flowerId)
      showToast('已移出花园')
      setTimeout(() => navTo('page-home'), 600)
    }
  })
}
