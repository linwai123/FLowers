# 🌿 养花网页 — 零基础部署指南

## 项目结构

```
flower-web/
├── api/
│   └── analyze.py        ← 后端：调用百度AI识别花卉（Python）
├── public/
│   ├── index.html        ← 主页面（所有页面在这一个文件里）
│   ├── css/style.css     ← 全部样式（暖色温馨主题）
│   └── js/
│       ├── util.js       ← 工具函数（插画匹配、时间格式化等）
│       ├── db.js         ← 本地数据库（存在浏览器里）
│       ├── app.js        ← 主逻辑（路由、首页、弹窗）
│       ├── camera.js     ← 拍照识别页
│       ├── detail.js     ← 花卉详情页
│       └── record.js     ← 成长记录页
├── vercel.json           ← Vercel 部署配置
├── requirements.txt      ← Python 依赖
└── README.md             ← 本文件
```

---

## 第一步：注册百度AI，拿到密钥

1. 打开 https://ai.baidu.com，注册/登录
2. 进入「控制台」→ 左侧菜单找「图像识别」→「植物识别」
3. 点击「创建应用」，随便填写应用名称
4. 创建完成后，复制页面上的：
   - **API Key**（一串字母数字）
   - **Secret Key**（另一串字母数字）

---

## 第二步：注册 GitHub，上传代码

1. 打开 https://github.com，注册账号（免费）
2. 点右上角 + → New repository
   - 仓库名：flower-web（随便起）
   - 选 Public
   - 点 Create repository
3. 点击「uploading an existing file」，把整个项目文件夹里的文件全部拖进去上传
4. 点 Commit changes，上传完成

---

## 第三步：注册 Vercel，一键部署

1. 打开 https://vercel.com，用 GitHub 账号登录
2. 点「Add New Project」→ 找到你刚才的 flower-web 仓库 → 点 Import
3. 框架选「Other」，其他不用改，直接点「Deploy」
4. 等待约1分钟，部署成功后会给你一个网址（如 flower-web-xxx.vercel.app）

---

## 第四步：配置百度AI密钥（关键！）

部署好之后，密钥不能写在代码里（会暴露），要在 Vercel 后台单独配置：

1. 在 Vercel 项目页面，点顶部「Settings」
2. 左侧找「Environment Variables」
3. 添加两个变量：
   - Name: `BAIDU_API_KEY`    Value: 你的百度API Key
   - Name: `BAIDU_SECRET_KEY` Value: 你的百度Secret Key
4. 点 Save
5. 回到「Deployments」，点最新那条右边的 `···` → Redeploy

完成！现在访问你的网址就可以用了 🎉

---

## 使用方法

- 📱 **手机打开网址**：直接用手机浏览器打开 Vercel 给的网址，体验和 App 一样
- 📷 **拍照识别**：点底部「识别」Tab → 拍照或从相册选图 → AI自动识别
- 🌿 **加入花园**：识别完成后起个名字，保存到花园
- 💧 **浇水提醒**：首页有缺水提醒横幅，详情页可记录浇水
- 📸 **成长记录**：每次检测记录自动保存，在「记录」Tab查看时间线

---

## 注意事项

**Q：数据存在哪里？**  
A：存在浏览器本地（localStorage），清除浏览器数据会丢失。如需持久化，后续可升级接入数据库。

**Q：换手机后数据没了？**  
A：是的，localStorage 是设备本地的。如果需要多设备同步，可以后续接入云数据库（如 Firebase）。

**Q：照片存在哪里？**  
A：照片以 base64 格式存在浏览器本地，图片较多时会占用一定存储空间。

**Q：百度AI每天能识别多少次？**  
A：免费版每天有 500 次调用额度，个人日常使用完全够用。

**Q：识别不准怎么办？**  
A：确保花卉居中、光线充足，尽量让花和叶片都在画面里，识别准确率会明显提升。
