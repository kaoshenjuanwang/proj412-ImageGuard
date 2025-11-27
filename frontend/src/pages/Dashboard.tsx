import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Camera, Fingerprint, Search, ArrowRight, TrendingUp, Zap, Cpu } from 'lucide-react'
import { watermarkAPI } from '../services/api'

const Dashboard = () => {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    frames: 0,
    delay: 0,
    cpu: 0,
  })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await watermarkAPI.getStats()
        setStats({
          frames: data.frames_processed || 0,
          delay: data.avg_delay_ms || 0,
          cpu: data.cpu_usage || 0,
        })
      } catch (error) {
        console.error('获取统计信息失败:', error)
      }
    }

    // 立即获取一次
    fetchStats()
    // 每5秒更新一次
    const interval = setInterval(fetchStats, 5000)
    return () => clearInterval(interval)
  }, [])

  const quickActions = [
    {
      icon: Camera,
      title: '开始捕获',
      description: '从摄像头捕获图像并添加水印',
      path: '/app/watermark/camera',
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Fingerprint,
      title: '查看指纹',
      description: '查看当前设备的唯一标识',
      path: '/app/fingerprint',
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      icon: Search,
      title: '提取水印',
      description: '从图像中提取设备信息',
      path: '/app/extract',
      gradient: 'from-green-500 to-emerald-500',
    },
  ]

  const statCards = [
    { icon: TrendingUp, label: '已处理图像', value: stats.frames.toString(), color: 'text-blue-600' },
    { icon: Zap, label: '平均延迟', value: stats.delay > 0 ? `${stats.delay.toFixed(2)} ms` : '-', color: 'text-green-600' },
    { icon: Cpu, label: 'CPU占用', value: `${stats.cpu.toFixed(1)}%`, color: 'text-purple-600' },
  ]

  return (
    <div className="space-y-6">
      {/* 欢迎横幅 */}
      <motion.div
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 text-white shadow-2xl"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2">欢迎使用 ImageGuard</h2>
          <p className="text-blue-100 text-lg">
            操作系统内核级图像水印系统 · 在数据源头实现设备指纹绑定
          </p>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24" />
      </motion.div>

      {/* 快速操作 */}
      <div>
        <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-500" />
          快速开始
        </h3>
        <div className="grid md:grid-cols-3 gap-6">
          {quickActions.map((action, index) => {
            const Icon = action.icon
            return (
              <motion.div
                key={index}
                className="group cursor-pointer"
                onClick={() => navigate(action.path)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <div className="bg-white rounded-2xl p-6 shadow-lg border border-slate-200 hover:shadow-2xl transition-all duration-300">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${action.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-800 mb-2">{action.title}</h4>
                  <p className="text-slate-600 text-sm mb-4">{action.description}</p>
                  <div className="flex items-center text-blue-600 font-medium group-hover:gap-2 transition-all">
                    <span>立即使用</span>
                    <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* 统计卡片 */}
      <div>
        <h3 className="text-xl font-bold text-slate-800 mb-4">系统概览</h3>
        <div className="grid md:grid-cols-3 gap-6">
          {statCards.map((stat, index) => {
            const Icon = stat.icon
            return (
              <motion.div
                key={index}
                className="bg-white rounded-2xl p-6 shadow-lg border border-slate-200 relative overflow-hidden group"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                whileHover={{ scale: 1.05, y: -5 }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-slate-100 to-transparent rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <motion.div 
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow`}
                      whileHover={{ rotate: [0, -10, 10, -10, 0] }}
                      transition={{ duration: 0.5 }}
                    >
                      <Icon className={`w-6 h-6 ${stat.color}`} />
                    </motion.div>
                  </div>
                  <motion.div 
                    className={`text-3xl font-bold ${stat.color} mb-1`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                  >
                    {stat.value}
                  </motion.div>
                  <div className="text-sm text-slate-600 font-medium">{stat.label}</div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Dashboard

