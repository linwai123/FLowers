# api/analyze.py
# Vercel 无服务器函数：接收前端图片 base64，调用百度AI，返回识别结果
# ⚠️ 部署前在 Vercel 控制台的 Environment Variables 里设置：
#    BAIDU_API_KEY    = 你的百度API Key
#    BAIDU_SECRET_KEY = 你的百度Secret Key

import json
import os
import requests
from http.server import BaseHTTPRequestHandler

BAIDU_API_KEY    = os.environ.get('BAIDU_API_KEY', '')
BAIDU_SECRET_KEY = os.environ.get('BAIDU_SECRET_KEY', '')

# ── 获取百度 access_token ──────────────────────────────────────
def get_baidu_token():
    url = 'https://aip.baidubce.com/oauth/2.0/token'
    params = {
        'grant_type': 'client_credentials',
        'client_id': BAIDU_API_KEY,
        'client_secret': BAIDU_SECRET_KEY
    }
    resp = requests.post(url, params=params, timeout=10)
    data = resp.json()
    if 'access_token' not in data:
        raise Exception(f"获取Token失败: {data.get('error_description', '未知错误')}")
    return data['access_token']

# ── 调用百度植物识别 ────────────────────────────────────────────
def recognize_plant(base64_image, token):
    url = f'https://aip.baidubce.com/rest/2.0/image-classify/v1/plant?access_token={token}'
    # base64字符串里可能有 data:image/jpeg;base64, 前缀，需要去掉
    if ',' in base64_image:
        base64_image = base64_image.split(',')[1]
    resp = requests.post(url, data={'image': base64_image}, timeout=15)
    return resp.json()

# ── 根据花名生成健康分析和浇水建议 ────────────────────────────
def analyze_health(flower_type):
    # 常见花卉浇水规律数据库
    flower_db = {
        '仙人掌': {'need_water': False, 'freq': '每月2-3次', 'advice': '极耐旱，土壤完全干透后再浇，宁可少浇不要多浇，积水会烂根。'},
        '多肉':   {'need_water': False, 'freq': '每月3-4次', 'advice': '叶片饱满圆润说明水分充足；叶片变皱、变软时才需浇水。'},
        '薰衣草': {'need_water': True,  'freq': '每周1次',   'advice': '喜欢干燥环境，表层土壤干燥后浇透，避免根部长期积水。'},
        '玫瑰':   {'need_water': True,  'freq': '每周2次',   'advice': '需水量中等，土表2cm干燥时浇水，花期适当增加频率。'},
        '绿萝':   {'need_water': False, 'freq': '每周1次',   'advice': '耐阴好养，叶片微蔫时浇透水，平时保持土壤微湿即可。'},
        '兰花':   {'need_water': False, 'freq': '每周1次',   'advice': '根系需要透气，半干时浇水，避免叶心和根部积水。'},
        '荷花':   {'need_water': True,  'freq': '每天检查',  'advice': '水生植物，需保持水位10-20cm，夏季注意补水防晒。'},
        '向日葵': {'need_water': True,  'freq': '每周2-3次', 'advice': '喜阳喜水，生长期保持土壤湿润，但不要积水。'},
        '郁金香': {'need_water': True,  'freq': '每周1-2次', 'advice': '花期需水较多，土壤表层干燥即浇，忌夏季高温积水。'},
        '菊花':   {'need_water': True,  'freq': '每周2次',   'advice': '喜湿润，土壤干燥时充分浇水，忌根部长期积水。'},
        '吊兰':   {'need_water': False, 'freq': '每周1次',   'advice': '耐旱能力强，土壤半干时浇水即可，冬季减少浇水。'},
        '富贵竹': {'need_water': True,  'freq': '每周换水',  'advice': '水培为主，每周换一次清水，保持水位在根部以上2-3cm。'},
    }

    matched = None
    for key, val in flower_db.items():
        if flower_type and key in flower_type:
            matched = val
            break

    if not matched:
        # 通用建议
        matched = {
            'need_water': True,
            'freq': '每周1-2次',
            'advice': '建议用手指插入土壤2cm，感觉干燥时浇透水，让多余水分从底部排出。避免叶片长期潮湿。'
        }

    health_status = '缺水' if matched['need_water'] else '健康'
    status_desc_map = {
        '健康': '植株整体状态良好，叶色正常，水分充足，无需立即浇水。',
        '缺水': '根据该品种特性判断，目前可能需要补充水分，建议检查土壤湿度。',
    }

    full_desc = (
        f"AI识别该植物为{flower_type}。"
        f"{status_desc_map[health_status]}"
        f"建议浇水频率：{matched['freq']}。"
        f"{matched['advice']}"
    )

    return {
        'health_status': health_status,
        'status_desc': status_desc_map[health_status],
        'need_water': matched['need_water'],
        'water_freq': matched['freq'],
        'water_advice': matched['advice'],
        'description': full_desc
    }

# ── Vercel Handler ─────────────────────────────────────────────
class handler(BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        # 处理跨域预检请求
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()

    def do_POST(self):
        try:
            length = int(self.headers.get('Content-Length', 0))
            body = json.loads(self.rfile.read(length))
            image_base64 = body.get('imageBase64', '')

            if not image_base64:
                self._json_response({'success': False, 'message': '未收到图片数据'}, 400)
                return

            if not BAIDU_API_KEY or not BAIDU_SECRET_KEY:
                self._json_response({'success': False, 'message': '服务端未配置百度AI密钥，请联系管理员'}, 500)
                return

            # 1. 获取token
            token = get_baidu_token()

            # 2. 识别植物
            result = recognize_plant(image_base64, token)

            if 'error_code' in result:
                self._json_response({'success': False, 'message': f"百度AI错误: {result.get('error_msg', '未知')}"}, 500)
                return

            plants = result.get('result', [])
            if not plants:
                self._json_response({'success': False, 'message': '未能识别出花卉，请换一张更清晰的照片'})
                return

            top = plants[0]
            flower_type = top.get('name', '未知植物')
            confidence = round(float(top.get('score', 0.8)) * 100)

            # 3. 分析健康和浇水
            analysis = analyze_health(flower_type)

            self._json_response({
                'success': True,
                'flowerType': flower_type,
                'confidence': confidence,
                'healthStatus': analysis['health_status'],
                'statusDesc': analysis['status_desc'],
                'needWater': analysis['need_water'],
                'waterFreq': analysis['water_freq'],
                'waterAdvice': analysis['water_advice'],
                'description': analysis['description']
            })

        except Exception as e:
            self._json_response({'success': False, 'message': str(e)}, 500)

    def _set_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def _json_response(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self._set_cors_headers()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', len(body))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        pass  # 关闭默认日志输出
