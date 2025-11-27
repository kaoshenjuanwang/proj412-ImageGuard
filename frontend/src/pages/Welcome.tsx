import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Shield, Zap, Globe, Cpu, ArrowRight, Info } from 'lucide-react'

const Welcome = () => {
  const navigate = useNavigate()

  const features = [
    { icon: Cpu, text: '内核级处理', color: 'from-blue-500 to-cyan-500' },
    { icon: Shield, text: '设备指纹', color: 'from-purple-500 to-pink-500' },
    { icon: Globe, text: '跨平台支持', color: 'from-green-500 to-emerald-500' },
    { icon: Zap, text: '高性能', color: 'from-yellow-500 to-orange-500' },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: 'spring',
        stiffness: 100,
      },
    },
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景装饰 */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute top-20 left-20 w-72 h-72 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-30"
          animate={{
            scale: [1, 1.2, 1],
            x: [0, 100, 0],
            y: [0, 50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
        <motion.div
          className="absolute top-40 right-20 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-xl opacity-30"
          animate={{
            scale: [1, 1.3, 1],
            x: [0, -80, 0],
            y: [0, 80, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
        <motion.div
          className="absolute bottom-20 left-1/2 w-72 h-72 bg-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-30"
          animate={{
            scale: [1, 1.1, 1],
            x: [0, 50, 0],
            y: [0, -60, 0],
          }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </div>

      <motion.div
        className="relative z-10 max-w-4xl w-full"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Logo和标题 */}
        <motion.div
          className="text-center mb-12"
          variants={itemVariants}
        >
          <motion.div
            className="inline-block mb-6"
            animate={{
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatDelay: 3,
            }}
          >
            <div className="w-24 h-24 mx-auto bg-gradient-to-br from-blue-600 to-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl">
              <Shield className="w-12 h-12 text-white" />
            </div>
          </motion.div>
          
          <motion.h1
            className="text-6xl font-bold mb-4 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent"
            variants={itemVariants}
          >
            KernelMark
          </motion.h1>
          
          <motion.p
            className="text-2xl text-slate-700 font-semibold mb-2"
            variants={itemVariants}
          >
            操作系统内核级图像水印系统
          </motion.p>
          
          <motion.p
            className="text-lg text-slate-600 font-medium"
            variants={itemVariants}
          >
            在数据源头实现设备指纹绑定 · 零拷贝 · 低延迟 · 跨平台
          </motion.p>
          
          <motion.div
            className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500"
            variants={itemVariants}
          >
            <span className="px-3 py-1 bg-white/50 rounded-full border border-slate-200">v1.0.0</span>
            <span>·</span>
            <span>MIT License</span>
          </motion.div>
        </motion.div>

        {/* 特性展示 */}
        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12"
          variants={itemVariants}
        >
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={index}
                className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-slate-200"
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg`}>
                  <Icon className="w-8 h-8 text-white" />
                </div>
                <p className="text-center font-semibold text-slate-700">{feature.text}</p>
              </motion.div>
            )
          })}
        </motion.div>

        {/* 操作按钮 */}
        <motion.div
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          variants={itemVariants}
        >
          <motion.button
            onClick={() => navigate('/app/dashboard')}
            className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-bold text-lg shadow-2xl shadow-blue-500/50 flex items-center gap-3"
            whileHover={{ scale: 1.05, boxShadow: '0 20px 40px rgba(59, 130, 246, 0.4)' }}
            whileTap={{ scale: 0.95 }}
          >
            <span>开始使用</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </motion.button>

          <motion.button
            onClick={() => navigate('/app/about')}
            className="px-8 py-4 bg-white text-slate-700 rounded-2xl font-bold text-lg shadow-lg border-2 border-slate-200 flex items-center gap-3 hover:border-blue-500 hover:text-blue-600"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Info className="w-5 h-5" />
            <span>了解项目</span>
          </motion.button>
        </motion.div>

        {/* 底部信息 */}
        <motion.div
          className="text-center mt-12 text-slate-500"
          variants={itemVariants}
        >
          <p className="text-sm mb-2">Proj412-Image-watermark | KernelMark v1.0.0</p>
          <p className="text-xs">© 2025 Proj412. All rights reserved.</p>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default Welcome

