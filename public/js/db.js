// db.js — 用 localStorage 模拟数据库，零配置，无需后端存储
const DB = {
  KEY: 'flower_garden_v1',

  // 读取所有花卉
  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || '[]')
    } catch { return [] }
  },

  // 保存所有花卉
  saveAll(flowers) {
    localStorage.setItem(this.KEY, JSON.stringify(flowers))
  },

  // 新增一株花
  add(flower) {
    const flowers = this.getAll()
    flower.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    flower.createTime = new Date().toISOString()
    flowers.unshift(flower)
    this.saveAll(flowers)
    return flower
  },

  // 根据id获取一株花
  getById(id) {
    return this.getAll().find(f => f.id === id) || null
  },

  // 更新一株花
  update(id, patch) {
    const flowers = this.getAll()
    const idx = flowers.findIndex(f => f.id === id)
    if (idx === -1) return false
    flowers[idx] = { ...flowers[idx], ...patch }
    this.saveAll(flowers)
    return true
  },

  // 添加一条检测记录（照片）
  addPhoto(id, photo) {
    const flowers = this.getAll()
    const idx = flowers.findIndex(f => f.id === id)
    if (idx === -1) return false
    if (!flowers[idx].photos) flowers[idx].photos = []
    photo.time = new Date().toISOString()
    flowers[idx].photos.push(photo)
    // 同步更新主状态
    flowers[idx].healthStatus = photo.healthStatus
    flowers[idx].needWater    = photo.needWater
    flowers[idx].waterAdvice  = photo.waterAdvice
    flowers[idx].description  = photo.description
    flowers[idx].lastCheckTime = photo.time
    this.saveAll(flowers)
    return true
  },

  // 删除一株花
  remove(id) {
    const flowers = this.getAll().filter(f => f.id !== id)
    this.saveAll(flowers)
  },

  // 统计汇总
  getStats(flowerId) {
    let flowers = this.getAll()
    if (flowerId) flowers = flowers.filter(f => f.id === flowerId)
    const allPhotos = flowers.flatMap(f =>
      (f.photos || []).map(p => ({ ...p, flowerName: f.nickname || f.flowerType, flowerId: f.id }))
    )
    return {
      totalChecks: allPhotos.length,
      totalWater: allPhotos.filter(p => p.needWater).length,
      healthDays: allPhotos.filter(p => p.healthStatus === '健康').length,
      timeline: allPhotos.sort((a, b) => new Date(b.time) - new Date(a.time))
    }
  }
}
