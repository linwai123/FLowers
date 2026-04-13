// camera.js — 拍照识别页逻辑

let cameraState = 'idle'    // idle | preview | analyzing | result
let selectedFile = null
let selectedBase64 = null
let analyzeResult = null
let targetFlowerId = null   // 若是"再次检测"，传入已有花的id

function initCamera(opts) {
  targetFlowerId = opts && opts.flowerId ? opts.flowerId : null
  cameraState = 'idle'
  selectedFile = null
  selectedBase64 = null
  analyzeResult = null
  renderCamera()
}

function renderCamera() {
  const wrap = document.getElementById('camera-body')
  if (!wrap) return

  if (cameraState === 'idle') {
    wrap.innerHTML = `
      <div class="guide-wrap">
        <div class="guide-circle">📷</div>
        <div class="guide-title">拍照识别花卉</div>
        <div class="guide-desc">拍摄或上传花卉照片<br>AI自动识别种类、健康状态、是否需要浇水</div>
        <div class="shoot-row">
          <label class="shoot-btn cam" style="cursor:pointer">
            <span class="icon">📷</span>
            <span class="label">拍照</span>
            <input type="file" accept="image/*" capture="environment" style="display:none" onchange="onFileSelected(event)">
          </label>
          <label class="shoot-btn alb" style="cursor:pointer">
            <span class="icon">🖼️</span>
            <span class="label">相册</span>
            <input type="file" accept="image/*" style="display:none" onchange="onFileSelected(event)">
          </label>
        </div>
        <div class="tips-card">
          <div class="tips-title">📌 拍摄小贴士</div>
          <span class="tips-row">· 让花卉占满画面中央，识别更准确</span>
          <span class="tips-row">· 光线充足，避免强烈逆光</span>
          <span class="tips-row">· 尽量包含叶片和花朵</span>
        </div>
      </div>`
    return
  }

  if (cameraState === 'preview') {
    wrap.innerHTML = `
      <div class="preview-wrap">
        <img class="preview-img" src="${selectedBase64}" alt="预览"/>
        <div class="reselect-btn" onclick="initCamera()">重新选择</div>
      </div>
      <div class="preview-footer">
        <button class="btn-primary" onclick="doAnalyze()">🔍 开始 AI 识别</button>
      </div>`
    return
  }

  if (cameraState === 'analyzing') {
    wrap.innerHTML = `
      <div class="preview-wrap">
        <img class="preview-img" src="${selectedBase64}" alt="预览"/>
        <div class="analyzing-overlay">
          <div class="analyzing-emoji">🌿</div>
          <div class="analyzing-title">AI 分析中...</div>
          <div class="analyzing-step" id="analyzing-step">正在识别花卉种类...</div>
        </div>
      </div>`
    return
  }

  if (cameraState === 'result' && analyzeResult) {
    const r = analyzeResult
    const illus = getIllustration(r.flowerType)
    const scls  = statusClass(r.healthStatus)
    wrap.innerHTML = `
      <div class="result-wrap">
        <div class="result-img-wrap">
          <img class="result-img" src="${selectedBase64}" alt="花卉照片"/>
        </div>
        <div class="result-hero-bar">
          <div class="result-illus" style="background:${illus.bg}">${illus.emoji}</div>
          <div>
            <div class="result-flower-name">${r.flowerType}</div>
            <div class="result-conf">识别置信度 ${r.confidence}%</div>
          </div>
        </div>

        <div class="res-card">
          <span class="res-card-title">🌡️ 健康状态</span>
          <div class="status-row">
            <span class="tag ${scls}">${r.healthStatus}</span>
            <span class="status-desc">${r.statusDesc}</span>
          </div>
        </div>

        <div class="res-card">
          <span class="res-card-title">💧 浇水建议</span>
          <div class="water-box ${r.needWater ? 'need' : 'ok'}">
            <span class="wicon">${r.needWater ? '💧' : '✅'}</span>
            <div>
              <span class="water-head">${r.needWater ? '建议现在浇水' : '暂时不需要浇水'}</span>
              <span class="water-detail">${r.waterAdvice}</span>
            </div>
          </div>
        </div>

        <div class="res-card">
          <span class="res-card-title">📋 AI 分析报告</span>
          <span class="res-desc">${r.description}</span>
        </div>

        <div class="result-actions">
          <button class="btn-primary" onclick="saveFlower()">
            ${targetFlowerId ? '💾 更新花卉记录' : '🌿 加入我的花园'}
          </button>
          <button class="btn-ghost" onclick="initCamera()">重新识别</button>
        </div>
        <div style="height:20px"></div>
      </div>`
  }
}

// 选择图片文件
async function onFileSelected(event) {
  const file = event.target.files[0]
  if (!file) return
  selectedFile = file
  showLoading('正在处理图片...')
  try {
    selectedBase64 = await compressImage(file)
    cameraState = 'preview'
    renderCamera()
  } catch(e) {
    showToast('图片读取失败，请重试')
  } finally {
    hideLoading()
  }
}

// 调用后端API分析
async function doAnalyze() {
  if (!selectedBase64) return
  cameraState = 'analyzing'
  renderCamera()

  // 模拟步骤提示动画
  const steps = ['正在识别花卉种类...', '正在分析健康状态...', '正在生成浇水建议...']
  let si = 0
  const stepTimer = setInterval(() => {
    si++
    if (si < steps.length) {
      const el = document.getElementById('analyzing-step')
      if (el) el.textContent = steps[si]
    }
  }, 1500)

  try {
    const resp = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: selectedBase64 })
    })
    clearInterval(stepTimer)
    const data = await resp.json()

    if (!data.success) throw new Error(data.message || 'AI识别失败')

    analyzeResult = data
    cameraState = 'result'
    renderCamera()

  } catch(err) {
    clearInterval(stepTimer)
    cameraState = 'preview'
    renderCamera()
    showToast('识别失败：' + (err.message || '请检查网络后重试'))
  }
}

// 保存花卉到本地数据库
async function saveFlower() {
  const r = analyzeResult
  if (!r) return

  if (targetFlowerId) {
    // 再次检测：只追加一条记录，更新状态
    DB.addPhoto(targetFlowerId, {
      url: selectedBase64,
      healthStatus: r.healthStatus,
      needWater: r.needWater,
      waterAdvice: r.waterAdvice,
      description: r.description
    })
    showToast('检测记录已更新 ✅')
    setTimeout(() => navTo('page-detail', { id: targetFlowerId }), 800)
    return
  }

  // 新增花卉：先让用户起名字
  showInputModal({
    title: '给它起个名字 🌸',
    desc: '一个专属的名字，让养花更有仪式感',
    placeholder: '例如：阳台小玫瑰、办公室绿植...',
    defaultVal: r.flowerType,
    onConfirm(nickname) {
      const flower = DB.add({
        flowerType: r.flowerType,
        nickname: nickname || r.flowerType,
        healthStatus: r.healthStatus,
        needWater: r.needWater,
        waterAdvice: r.waterAdvice,
        description: r.description,
        confidence: r.confidence,
        coverImage: selectedBase64,
        lastCheckTime: new Date().toISOString(),
        photos: [{
          url: selectedBase64,
          healthStatus: r.healthStatus,
          needWater: r.needWater,
          time: new Date().toISOString()
        }]
      })
      showToast('已加入花园 🌿')
      setTimeout(() => navTo('page-home'), 800)
    }
  })
}
