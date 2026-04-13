// record.js — 成长记录页逻辑

let activeRecordFlowerId = null

function renderRecord(flowerId) {
  activeRecordFlowerId = flowerId || null
  const wrap = document.getElementById('record-body')
  if (!wrap) return

  const flowers = DB.getAll()
  const stats   = DB.getStats(activeRecordFlowerId)

  // 花卉选择器（超过1株才显示）
  let pickerHTML = ''
  if (flowers.length > 1) {
    pickerHTML = `<div class="flower-picker">
      <div class="picker-chip ${!activeRecordFlowerId ? 'active' : ''}"
        onclick="switchRecord('')">🌿 全部</div>
      ${flowers.map(f => {
        const illus = getIllustration(f.flowerType || '')
        return `<div class="picker-chip ${activeRecordFlowerId === f.id ? 'active' : ''}"
          onclick="switchRecord('${f.id}')">${illus.emoji} ${f.nickname || f.flowerType}</div>`
      }).join('')}
    </div>`
  }

  // 统计栏
  const statsHTML = `
    <div class="stats-bar">
      <div class="stat-item">
        <div class="stat-num">${stats.totalChecks}</div>
        <div class="stat-label">总检测次数</div>
      </div>
      <div class="stat-sep"></div>
      <div class="stat-item">
        <div class="stat-num">${stats.totalWater}</div>
        <div class="stat-label">累计缺水次数</div>
      </div>
      <div class="stat-sep"></div>
      <div class="stat-item">
        <div class="stat-num">${stats.healthDays}</div>
        <div class="stat-label">健康检测次数</div>
      </div>
    </div>`

  // 时间线
  let timelineHTML = ''
  if (stats.timeline.length === 0) {
    timelineHTML = `
      <div class="empty-wrap">
        <div class="empty-emoji">📷</div>
        <div class="empty-title">还没有记录</div>
        <div class="empty-desc">拍照识别花卉后，<br>每次检测记录会在这里显示</div>
      </div>`
  } else {
    timelineHTML = `<div class="timeline">`
    stats.timeline.forEach((item, idx) => {
      const scls    = statusClass(item.healthStatus)
      const dateStr = item.time ? formatDate(item.time) : '未知日期'
      const isLast  = idx === stats.timeline.length - 1
      timelineHTML += `
        <div class="tl-item">
          <div class="tl-left">
            <div class="tl-dot ${scls}"></div>
            ${!isLast ? '<div class="tl-line"></div>' : ''}
          </div>
          <div class="tl-right">
            <span class="tl-date">${dateStr}</span>
            <div class="tl-card" onclick="previewRecordPhoto('${item.url}')">
              ${item.url ? `<img class="tl-img" src="${item.url}" alt="照片">` : ''}
              <div class="tl-body">
                <div class="tl-flower-name">${item.flowerName || '未知'}</div>
                <span class="tag ${scls}" style="font-size:12px">${item.healthStatus || ''}</span>
                <span class="tl-water ${item.needWater ? 'need' : 'ok'}">
                  ${item.needWater ? '💧 需要浇水' : '✅ 水分充足'}
                </span>
              </div>
            </div>
          </div>
        </div>`
    })
    timelineHTML += `</div>`
  }

  wrap.innerHTML = pickerHTML + statsHTML + timelineHTML + `<div style="height:20px"></div>`
}

function switchRecord(flowerId) {
  activeRecordFlowerId = flowerId || null
  renderRecord(activeRecordFlowerId)
}

function previewRecordPhoto(url) {
  if (!url) return
  const w = window.open()
  w.document.write(`<img src="${url}" style="max-width:100%;height:auto;">`)
}
