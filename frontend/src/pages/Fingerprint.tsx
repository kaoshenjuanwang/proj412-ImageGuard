import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Network, Cpu, Monitor, Clock, Shield, RefreshCw } from 'lucide-react'

interface DeviceFingerprint {
  mac: string
  cpuId: string
  computerName: string
  timestamp: string
  checksum: string
}

const Fingerprint = () => {
  const [fingerprint, setFingerprint] = useState<DeviceFingerprint | null>(null)
  const [loading, setLoading] = useState(true)

  const loadFingerprint = async () => {
    setLoading(true)
    try {
      // 从后端API获取真实的设备指纹
      const apiUrl = import.meta.env.DEV 
        ? '/api/fingerprint' 
        : 'http://127.0.0.1:8000/api/fingerprint'
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })
      if (response.ok) {
        const data = await response.json()
        setFingerprint({
          mac: data.mac || '未获取',
          cpuId: data.cpu_id || '未获取',
          computerName: data.computer_name || 'Unknown',
          timestamp: data.timestamp || new Date().toLocaleString('zh-CN'),
          checksum: data.checksum || '未获取',
        })
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
    } catch (error) {
      console.error('获取设备指纹失败:', error)
      // 如果API失败，显示提示信息
      setFingerprint({
        mac: '后端服务未启动',
        cpuId: '请启动后端服务',
        computerName: navigator.platform || 'Unknown',
        timestamp: new Date().toLocaleString('zh-CN'),
        checksum: '无法获取',
      })
      // 显示提示
      alert('无法连接到后端服务！\n\n请确保后端服务已启动：\n1. 打开新的终端窗口\n2. cd backend\n3. python main.py\n\n或者使用: python -m pip install -r requirements.txt && python main.py')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFingerprint()
    
    // 每5秒更新一次时间戳
    const timestampInterval = setInterval(() => {
      if (fingerprint) {
        setFingerprint({
          ...fingerprint,
          timestamp: new Date().toLocaleString('zh-CN'),
        })
      }
    }, 5000)

    return () => clearInterval(timestampInterval)
  }, [fingerprint])

  const fingerprintItems = [
    {
      icon: Network,
      label: 'MAC地址',
      value: fingerprint?.mac || '加载中...',
      description: '网络接口物理地址',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Cpu,
      label: 'CPU ID',
      value: fingerprint?.cpuId || '加载中...',
      description: '处理器唯一标识',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Monitor,
      label: '计算机名',
      value: fingerprint?.computerName || '加载中...',
      description: '系统设备名称',
      color: 'from-green-500 to-emerald-500',
    },
    {
      icon: Clock,
      label: '时间戳',
      value: fingerprint?.timestamp || '加载中...',
      description: '图像采集时间',
      color: 'from-orange-500 to-red-500',
    },
    {
      icon: Shield,
      label: '校验和',
      value: fingerprint?.checksum || '加载中...',
      description: '数据完整性验证',
      color: 'from-indigo-500 to-purple-500',
    },
  ]

  return (
    <div className="space-y-6">
      {/* 页面头部 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">设备指纹信息</h2>
          <p className="text-slate-600 mt-1">当前设备的唯一标识，将自动嵌入到图像中</p>
        </div>
        <motion.button
          onClick={loadFingerprint}
          disabled={loading}
          className="px-6 py-3 bg-white border-2 border-slate-200 rounded-xl font-semibold text-slate-700 flex items-center gap-2 hover:border-blue-500 hover:text-blue-600 disabled:opacity-50"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          <span>刷新</span>
        </motion.button>
      </div>

      {/* 指纹卡片网格 */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {fingerprintItems.map((item, index) => {
          const Icon = item.icon
          return (
            <motion.div
              key={index}
              className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 hover:shadow-2xl transition-all duration-300"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center mb-4 shadow-lg`}>
                <Icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">{item.label}</h3>
              <p className="text-2xl font-bold text-slate-900 mb-2 font-mono break-all">
                {item.value}
              </p>
              <p className="text-sm text-slate-500">{item.description}</p>
            </motion.div>
          )
        })}
      </div>

      {/* 可视化区域 */}
      <motion.div
        className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Shield className="w-6 h-6 text-indigo-600" />
          设备指纹可视化
        </h3>
        
        <div className="grid lg:grid-cols-2 gap-6">
          {/* 左侧：可视化图案 */}
          <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-xl p-6 flex items-center justify-center min-h-[400px]">
            <FingerprintCanvas fingerprint={fingerprint} />
          </div>
          
          {/* 右侧：详细信息 */}
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-slate-600 mb-3">指纹哈希值</h4>
              <p className="text-2xl font-mono font-bold text-indigo-600 break-all">
                {fingerprint ? generateFingerprintHash(fingerprint) : '加载中...'}
              </p>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-slate-600 mb-3">设备信息摘要</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">MAC地址:</span>
                  <span className="font-mono font-semibold text-slate-800">{fingerprint?.mac || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">CPU ID:</span>
                  <span className="font-mono font-semibold text-slate-800 text-xs break-all">
                    {fingerprint?.cpuId ? `${fingerprint.cpuId.substring(0, 20)}...` : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">计算机名:</span>
                  <span className="font-semibold text-slate-800">{fingerprint?.computerName || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">校验和:</span>
                  <span className="font-mono font-semibold text-slate-800">{fingerprint?.checksum || '-'}</span>
                </div>
              </div>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-xs text-blue-700 text-center">
                <Shield className="w-4 h-4 inline mr-1" />
                此图案基于设备硬件信息生成，每台设备唯一
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// 生成指纹哈希值用于可视化
function generateFingerprintHash(fp: DeviceFingerprint | null): string {
  if (!fp) return ''
  const str = `${fp.mac}${fp.cpuId}${fp.computerName}`
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')
}

// Canvas组件 - 显示有意义的指纹可视化
const FingerprintCanvas = ({ fingerprint }: { fingerprint: DeviceFingerprint | null }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !fingerprint) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // 绘制背景渐变
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(1, '#f1f5f9')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const centerX = canvas.width / 2
    const centerY = canvas.height / 2

    // 生成基于指纹数据的唯一图案
    const hash = generateFingerprintHash(fingerprint)

    // 绘制基于哈希值的唯一图案 - 更大的网格
    const gridSize = 16
    const padding = 40
    const availableWidth = canvas.width - padding * 2
    const availableHeight = canvas.height - padding * 2
    const cellSize = Math.min(availableWidth / gridSize, availableHeight / gridSize)
    const startX = centerX - (gridSize * cellSize) / 2
    const startY = centerY - (gridSize * cellSize) / 2

    // 绘制网格图案
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        const index = (i * gridSize + j) % hash.length
        const hashChar = parseInt(hash[index], 16)
        const shouldFill = (hashChar + i + j) % 3 === 0

        const x = startX + j * cellSize
        const y = startY + i * cellSize

        if (shouldFill) {
          // 填充的方块 - 使用渐变色
          const cellGradient = ctx.createLinearGradient(x, y, x + cellSize, y + cellSize)
          cellGradient.addColorStop(0, '#4f46e5')
          cellGradient.addColorStop(1, '#6366f1')
          ctx.fillStyle = cellGradient
          ctx.fillRect(x, y, cellSize - 1, cellSize - 1)
          
          // 添加圆角效果
          ctx.shadowColor = 'rgba(79, 70, 229, 0.3)'
          ctx.shadowBlur = 4
          ctx.shadowOffsetX = 2
          ctx.shadowOffsetY = 2
        } else {
          // 空白方块 - 只绘制边框
          ctx.strokeStyle = '#e2e8f0'
          ctx.lineWidth = 1
          ctx.strokeRect(x, y, cellSize - 1, cellSize - 1)
        }
      }
    }

    // 重置阴影
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
  }, [fingerprint])

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full max-w-full rounded-lg"
      width={400}
      height={400}
    />
  )
}

export default Fingerprint

