<template>
  <div class="app-header">
    <h1>📱 电话号码自动化工具</h1>
    <p>自动获取号码 · 智能匹配 · 一键操作</p>
  </div>

  <!-- 配置表单 -->
  <div class="card">
    <div class="card-title">
      <span class="icon">⚙️</span> 参数配置
    </div>
    <div class="form-grid">
      <div class="form-group">
        <label>Country (国家)</label>
        <input
          v-model="config.country"
          placeholder="例如: england"
          :disabled="isRunning"
        />
      </div>
      <div class="form-group">
        <label>Operator (运营商)</label>
        <input
          v-model="config.operator"
          placeholder="例如: any"
          :disabled="isRunning"
        />
      </div>
      <div class="form-group">
        <label>Product (产品)</label>
        <input
          v-model="config.product"
          placeholder="例如: facebook"
          :disabled="isRunning"
        />
      </div>
      <div class="form-group">
        <label>目标电话号码</label>
        <input
          v-model="config.targetPhone"
          placeholder="例如: +447350690992"
          :disabled="isRunning"
        />
      </div>
      <div class="form-group full-width">
        <label>API Token</label>
        <input
          v-model="config.token"
          type="password"
          placeholder="输入你的 Bearer Token"
          :disabled="isRunning"
        />
      </div>
    </div>
    <div class="btn-group">
      <button
        class="btn btn-primary"
        @click="startAutomation"
        :disabled="isRunning || !isConfigValid"
      >
        ▶ 开始自动化
      </button>
      <button
        class="btn btn-danger"
        @click="stopAutomation"
        :disabled="!isRunning"
      >
        ■ 停止
      </button>
      <button
        class="btn btn-secondary"
        @click="clearHistory"
        :disabled="isRunning"
      >
        🗑 清空历史
      </button>
    </div>
  </div>

  <!-- 状态面板 -->
  <div class="card">
    <div class="card-title">
      <span class="icon">📊</span> 运行状态
    </div>
    <div class="status-panel">
      <div class="status-item">
        <div class="label">状态</div>
        <div
          class="value"
          :class="{
            running: isRunning,
            stopped: !isRunning && !matchFound,
            found: matchFound
          }"
        >
          {{ statusText }}
        </div>
      </div>
      <div class="status-item">
        <div class="label">尝试次数</div>
        <div class="value">{{ attempts }}</div>
      </div>
      <div class="status-item">
        <div class="label">已取消</div>
        <div class="value">{{ canceledCount }}</div>
      </div>
    </div>
    <div class="current-phone" v-if="currentPhone">
      <div>
        <div class="label">当前获取号码</div>
        <div class="phone">{{ currentPhone }}</div>
      </div>
    </div>
  </div>

  <!-- 运行日志 -->
  <div class="card">
    <div class="card-title">
      <span class="icon">📋</span> 运行日志
    </div>
    <div class="log-panel" ref="logPanel">
      <div v-if="logs.length === 0" class="empty-state" style="padding: 20px;">
        暂无日志，点击"开始自动化"开始运行
      </div>
      <div v-for="(log, index) in logs" :key="index" class="log-entry">
        <span class="time">{{ log.time }}</span>
        <span class="msg" :class="log.type">{{ log.message }}</span>
      </div>
    </div>
  </div>

  <!-- 订单历史 -->
  <div class="card">
    <div class="card-title">
      <span class="icon">📦</span> 订单历史
      <span style="margin-left: auto; font-size: 12px; color: var(--text-muted); font-weight: 400;">
        共 {{ orderHistory.length }} 条记录
      </span>
    </div>
    <div class="history-container">
      <table class="history-table" v-if="orderHistory.length > 0">
        <thead>
          <tr>
            <th>时间</th>
            <th>订单ID</th>
            <th>电话号码</th>
            <th>产品</th>
            <th>价格</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orderHistory" :key="order.id">
            <td>{{ order.time }}</td>
            <td>{{ order.id }}</td>
            <td class="phone-cell">{{ order.phone }}</td>
            <td>{{ order.product }}</td>
            <td>{{ order.price }}</td>
            <td>
              <span class="status-badge" :class="order.statusClass">
                {{ order.statusText }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-state">
        暂无订单记录
      </div>
    </div>
  </div>

  <!-- 匹配成功弹窗 -->
  <div class="overlay" v-if="matchFound" @click.self="dismissModal">
    <div class="success-modal">
      <div class="emoji">🎉</div>
      <h2>找到目标号码！</h2>
      <p style="color: var(--text-secondary); margin-bottom: 4px;">成功匹配到你设定的号码</p>
      <div class="matched-phone">{{ matchedPhone }}</div>
      <p style="color: var(--text-muted); font-size: 13px;">
        订单 ID: {{ matchedOrderId }} · 已保留订单
      </p>
      <button class="btn btn-primary" @click="dismissModal">
        ✓ 知道了
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import { buyNumber, cancelOrder } from './api.js'
import { playSuccessSound, stopSound } from './notification.js'

// =================== 配置 ===================
const config = ref({
  country: '',
  operator: '',
  product: '',
  token: '',
  targetPhone: ''
})

// =================== 状态 ===================
const isRunning = ref(false)
const matchFound = ref(false)
const attempts = ref(0)
const canceledCount = ref(0)
const currentPhone = ref('')
const matchedPhone = ref('')
const matchedOrderId = ref('')
const logs = ref([])
const orderHistory = ref([])
const logPanel = ref(null)

let stopFlag = false

// =================== 计算属性 ===================
const isConfigValid = computed(() => {
  return config.value.country.trim() !== '' &&
    config.value.operator.trim() !== '' &&
    config.value.product.trim() !== '' &&
    config.value.token.trim() !== '' &&
    config.value.targetPhone.trim() !== ''
})

const statusText = computed(() => {
  if (matchFound.value) return '🎉 已匹配'
  if (isRunning.value) return '运行中...'
  return '已停止'
})

// =================== 日志 ===================
function addLog(message, type = '') {
  const now = new Date()
  const time = now.toLocaleTimeString('zh-CN', { hour12: false })
  logs.value.push({ time, message, type })

  // 限制日志条数
  if (logs.value.length > 200) {
    logs.value = logs.value.slice(-150)
  }

  // 自动滚动到底部
  nextTick(() => {
    if (logPanel.value) {
      logPanel.value.scrollTop = logPanel.value.scrollHeight
    }
  })
}

// =================== 订单历史 ===================
function addOrderRecord(order, status) {
  const now = new Date()
  const time = now.toLocaleTimeString('zh-CN', { hour12: false })

  const statusMap = {
    canceled: { text: '已取消', class: 'canceled' },
    kept: { text: '已保留', class: 'kept' },
    pending: { text: '处理中', class: 'pending' },
    error: { text: '错误', class: 'error' }
  }

  const s = statusMap[status] || { text: status, class: '' }

  orderHistory.value.unshift({
    time,
    id: order.id,
    phone: order.phone,
    product: order.product || config.value.product,
    price: order.price != null ? order.price : '-',
    statusText: s.text,
    statusClass: s.class
  })
}

// =================== 号码匹配 ===================
function isPhoneMatch(fetchedPhone, targetPhone) {
  // 清理号码：移除空格、横线等
  const clean = (p) => p.replace(/[\s\-()]/g, '')
  const fetched = clean(fetchedPhone)
  const target = clean(targetPhone)

  // 完全匹配或者结尾匹配
  return fetched === target || fetched.endsWith(target) || target.endsWith(fetched)
}

// =================== 自动化核心逻辑 ===================
async function startAutomation() {
  if (isRunning.value) return

  isRunning.value = true
  matchFound.value = false
  stopFlag = false
  attempts.value = 0
  canceledCount.value = 0
  currentPhone.value = ''

  addLog('🚀 自动化程序已启动', 'info')
  addLog(`目标号码: ${config.value.targetPhone}`, 'info')

  while (!stopFlag) {
    attempts.value++
    addLog(`--- 第 ${attempts.value} 次尝试 ---`, 'info')

    try {
      // 1. 购买号码
      addLog('正在获取新号码...')
      const order = await buyNumber(
        config.value.token,
        config.value.country,
        config.value.operator,
        config.value.product
      )

      currentPhone.value = order.phone
      addLog(`获取到号码: ${order.phone} (订单ID: ${order.id})`)

      // 2. 判断是否匹配
      if (isPhoneMatch(order.phone, config.value.targetPhone)) {
        // 匹配成功！
        addLog(`✅ 号码匹配成功！${order.phone}`, 'success')
        addOrderRecord(order, 'kept')
        matchFound.value = true
        matchedPhone.value = order.phone
        matchedOrderId.value = order.id
        isRunning.value = false

        // 播放声音提醒
        playSuccessSound()
        return
      }

      // 3. 不匹配，取消订单
      addLog(`❌ 号码不匹配，正在取消订单 ${order.id}...`)
      try {
        await cancelOrder(config.value.token, order.id)
        addLog(`订单 ${order.id} 已取消`)
        addOrderRecord(order, 'canceled')
        canceledCount.value++
      } catch (cancelErr) {
        addLog(`取消订单失败: ${cancelErr.message}`, 'error')
        addOrderRecord(order, 'error')
      }

      // 短暂延迟，避免请求过快
      await sleep(1000)

    } catch (err) {
      addLog(`获取号码失败: ${err.message}`, 'error')
      // 出错后等待更久再重试
      addLog('等待 3 秒后重试...')
      await sleep(3000)
    }
  }

  addLog('⏹ 自动化程序已停止', 'info')
  isRunning.value = false
}

function stopAutomation() {
  stopFlag = true
  stopSound()
  addLog('⏹ 正在停止...', 'info')
}

function dismissModal() {
  matchFound.value = false
  stopSound()
}

function clearHistory() {
  orderHistory.value = []
  logs.value = []
  attempts.value = 0
  canceledCount.value = 0
  currentPhone.value = ''
}

function sleep(ms) {
  return new Promise((resolve) => {
    const check = () => {
      if (stopFlag) {
        resolve()
      } else {
        setTimeout(() => resolve(), ms)
      }
    }
    check()
  })
}
</script>
