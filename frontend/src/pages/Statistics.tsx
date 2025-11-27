import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, Image as ImageIcon, Cpu, Zap } from 'lucide-react'
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { watermarkAPI } from '../services/api'

const Statistics = () => {
  const [stats, setStats] = useState({
    frames: 0,
    delay: 0,
    memory: 0,
    cpu: 0,
  })

  const [delayData, setDelayData] = useState<any[]>([])
  const [resourceData, setResourceData] = useState([
    { name: 'CPU', value: 0, color: '#3b82f6' },
    { name: '内存', value: 0, color: '#10b981' },
    { name: '其他', value: 100, color: '#f59e0b' },
  ])

  const fetchStats = async () => {
    try {
      const data = await watermarkAPI.getStats()
      setStats({
        frames: data.frames_processed || 0,
        delay: data.avg_delay_ms || 0,
        memory: data.memory_usage || 0,
        cpu: data.cpu_usage || 0,
      })

      // 更新资源使用分布
      // CPU使用率是百分比（0-100）
      const cpuUsage = Math.min(data.cpu_usage || 0, 100)
      
      // 内存使用率（百分比，0-100）
      // 优先使用后端返回的memory_percent，如果没有则根据memory_usage和memory_total计算
      let memoryPercent = 0
      if (data.memory_percent !== undefined && data.memory_percent !== null && data.memory_percent > 0) {
        memoryPercent = Math.min(data.memory_percent, 100)
      } else if (data.memory_total && data.memory_usage) {
        // 根据memory_usage和memory_total计算百分比
        memoryPercent = Math.min((data.memory_usage / data.memory_total) * 100, 100)
      } else if (data.memory_usage) {
        // 如果没有总内存信息，假设总内存8GB（8192MB）
        const totalMemoryMB = 8192
        memoryPercent = Math.min((data.memory_usage / totalMemoryMB) * 100, 100)
      }
      
      // 将CPU和内存使用率归一化，使它们加起来等于100%
      // 这样可以显示资源使用的相对比例
      const totalUsage = cpuUsage + memoryPercent
      let cpu, memory, other
      
      if (totalUsage > 0) {
        // 归一化：按比例分配，使总和为100%
        cpu = (cpuUsage / totalUsage) * 100
        memory = (memoryPercent / totalUsage) * 100
        other = 0 // 其他资源为0，因为CPU和内存已经占满了
      } else {
        // 如果都没有使用，显示为"其他"占100%
        cpu = 0
        memory = 0
        other = 100
      }
      
      setResourceData([
        { name: 'CPU', value: cpu, color: '#3b82f6' },
        { name: '内存', value: memory, color: '#10b981' },
        { name: '其他', value: other, color: '#f59e0b' },
      ])

      // 更新延迟数据 - 滑动窗口，只保留最近20个点
      if (data.avg_delay_ms > 0) {
        setDelayData((prev) => {
          const newData = [...prev, { 
            time: new Date().toLocaleTimeString('zh-CN', { 
              hour: '2-digit', 
              minute: '2-digit', 
              second: '2-digit' 
            }), 
            delay: data.avg_delay_ms 
          }]
          // 只保留最近20个数据点
          return newData.slice(-20)
        })
      }
    } catch (error) {
      console.error('获取统计信息失败:', error)
    }
  }

  useEffect(() => {
    // 初始化数据
    const initialData = Array.from({ length: 20 }, (_, i) => ({
      time: new Date(Date.now() - (19 - i) * 2000).toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      }),
      delay: 0,
    }))
    setDelayData(initialData)

    // 立即获取一次数据
    fetchStats()

    // 每2秒更新一次数据
    const interval = setInterval(fetchStats, 2000)

    return () => clearInterval(interval)
  }, [])

  const statCards = [
    {
      icon: TrendingUp,
      label: '平均处理延迟',
      value: stats.delay > 0 ? `${stats.delay.toFixed(2)} ms` : '-',
      color: 'from-blue-500 to-cyan-500',
      trend: stats.delay > 0 ? '正常' : '暂无数据',
    },
    {
      icon: ImageIcon,
      label: '处理图像数',
      value: stats.frames.toString(),
      color: 'from-green-500 to-emerald-500',
      trend: stats.frames > 0 ? '↑' : '暂无数据',
    },
    {
      icon: Cpu,
      label: 'CPU占用',
      value: `${stats.cpu.toFixed(1)}%`,
      color: 'from-purple-500 to-pink-500',
      trend: stats.cpu > 0 ? '正常' : '空闲',
    },
    {
      icon: Zap,
      label: '内存占用',
      value: `${stats.memory.toFixed(1)} MB`,
      color: 'from-orange-500 to-red-500',
      trend: stats.memory > 0 ? '正常' : '空闲',
    },
  ]

  return (
    <div className="space-y-6">
      {/* 统计卡片 */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={index}
              className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
            >
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-4 shadow-lg`}>
                <Icon className="w-7 h-7 text-white" />
              </div>
              <div className="text-3xl font-bold text-slate-800 mb-1">{stat.value}</div>
              <div className="text-sm text-slate-600 mb-2">{stat.label}</div>
              <div className="text-xs text-green-600 font-medium">{stat.trend}</div>
            </motion.div>
          )
        })}
      </div>

      {/* 图表区域 */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 延迟趋势图 */}
        <motion.div
          className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h3 className="text-lg font-bold text-slate-800 mb-4">处理延迟趋势</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={delayData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="time" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                }}
              />
              <Area
                type="monotone"
                dataKey="delay"
                stroke="#3b82f6"
                fill="url(#colorDelay)"
                strokeWidth={2}
              />
              <defs>
                <linearGradient id="colorDelay" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* 资源使用分布 */}
        <motion.div
          className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h3 className="text-lg font-bold text-slate-800 mb-2">资源使用分布</h3>
          <p className="text-sm text-slate-600 mb-4">
            显示当前系统的CPU、内存等资源使用情况
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={resourceData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {resourceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: any) => {
                  if (value < 1) return `${value.toFixed(2)}%`
                  return `${value.toFixed(1)}%`
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 flex flex-wrap gap-4 justify-center">
            {resourceData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2">
                <div 
                  className="w-4 h-4 rounded-full" 
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm text-slate-600">
                  {entry.name}: {entry.value < 1 ? entry.value.toFixed(2) : entry.value.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Statistics

