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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4 py-8 relative overflow-y-auto">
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
          className="text-center mb-6"
          variants={itemVariants}
        >
          <motion.div
            className="inline-block mb-4"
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
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-600 to-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl">
              <Shield className="w-10 h-10 text-white" />
            </div>
          </motion.div>
          
          <motion.h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent break-all leading-tight"
            variants={itemVariants}
          >
            ImageGuard
          </motion.h1>
          
          <motion.p
            className="text-lg sm:text-xl text-slate-700 font-semibold mb-1"
            variants={itemVariants}
          >
            操作系统内核级图像水印系统
          </motion.p>
          
          <motion.p
            className="text-sm sm:text-base text-slate-600 font-medium mb-2"
            variants={itemVariants}
          >
            在数据源头实现设备指纹绑定 · 零拷贝 · 低延迟 · 跨平台
          </motion.p>
          
          <motion.div
            className="flex items-center justify-center gap-2 text-xs text-slate-500"
            variants={itemVariants}
          >
            <span className="px-2 py-1 bg-white/50 rounded-full border border-slate-200">v1.0.0</span>
            <span>·</span>
            <span>MIT License</span>
          </motion.div>
        </motion.div>

        {/* 特性展示 */}
        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6"
          variants={itemVariants}
        >
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={index}
                className="bg-white/80 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-slate-200"
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <div className={`w-12 h-12 mx-auto mb-3 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <p className="text-center text-sm font-semibold text-slate-700">{feature.text}</p>
              </motion.div>
            )
          })}
        </motion.div>

        {/* 核心维度 */}
        <motion.div
          className="mb-6"
          variants={itemVariants}
        >
          <motion.h2
            className="text-xl font-bold text-center text-slate-800 mb-4"
            variants={itemVariants}
          >
            核心维度
          </motion.h2>
          
          <div className="grid md:grid-cols-3 gap-4">
            {/* 第一维度：内核原生 */}
            <motion.div
              className="bg-white/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border-2 border-blue-200 hover:border-blue-400 transition-all"
              whileHover={{ y: -3, scale: 1.01 }}
              variants={itemVariants}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Cpu className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-slate-800 mb-0.5">内核原生</h3>
                  <p className="text-xs text-blue-600 font-semibold">Kernel Native</p>
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed mb-2">
                打破传统应用层惯例，直接下沉到 <span className="font-semibold text-blue-700">Ring 0</span> 最高特权级。
              </p>
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-2 border border-blue-200">
                <p className="text-xs text-slate-700 leading-relaxed">
                  在 <span className="font-bold text-blue-700">Linux V4L2</span> 和 <span className="font-bold text-blue-700">Windows WDF</span> 驱动框架中构建拦截层，实现系统级 I/O 的<span className="font-bold text-blue-700">零拷贝（Zero-Copy）</span>接管。
                </p>
              </div>
            </motion.div>

            {/* 第二维度：极致性能 */}
            <motion.div
              className="bg-white/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border-2 border-purple-200 hover:border-purple-400 transition-all"
              whileHover={{ y: -3, scale: 1.01 }}
              variants={itemVariants}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-slate-800 mb-0.5">极致性能</h3>
                  <p className="text-xs text-purple-600 font-semibold">Extreme Performance</p>
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed mb-2">
                算法定点数重构，手写 <span className="font-semibold text-purple-700">AVX2</span> 和 <span className="font-semibold text-purple-700">NEON</span> 向量化指令。
              </p>
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-2 border border-purple-200">
                <p className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-bold text-purple-700">1080p@60fps</span> 环境下，单帧延迟 <span className="font-bold">3.2ms</span>，CPU 占用 <span className="font-bold">&lt;10%</span>
                </p>
              </div>
            </motion.div>

            {/* 第三维度：物理确权 */}
            <motion.div
              className="bg-white/90 backdrop-blur-sm rounded-xl p-4 shadow-xl border-2 border-green-200 hover:border-green-400 transition-all"
              whileHover={{ y: -3, scale: 1.01 }}
              variants={itemVariants}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-600 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-slate-800 mb-0.5">物理确权</h3>
                  <p className="text-xs text-green-600 font-semibold">Hardware Binding</p>
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed mb-2">
                直接读取 <span className="font-semibold text-green-700">CPUID</span> 和网卡物理 <span className="font-semibold text-green-700">MAC 地址</span>，不可篡改的硬件特征。
              </p>
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-2 border border-green-200">
                <p className="text-xs text-slate-700 leading-relaxed">
                  将硬件特征熔铸进图像的频域系数中，实现<span className="font-bold text-green-700">司法取证级</span>的溯源能力。
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* 操作按钮 */}
        <motion.div
          className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-4"
          variants={itemVariants}
        >
          <motion.button
            onClick={() => navigate('/app/dashboard')}
            className="group px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold text-base shadow-xl shadow-blue-500/50 flex items-center gap-2"
            whileHover={{ scale: 1.05, boxShadow: '0 20px 40px rgba(59, 130, 246, 0.4)' }}
            whileTap={{ scale: 0.95 }}
          >
            <span>开始使用</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </motion.button>

          <motion.button
            onClick={() => navigate('/app/about')}
            className="px-6 py-3 bg-white text-slate-700 rounded-xl font-bold text-base shadow-lg border-2 border-slate-200 flex items-center gap-2 hover:border-blue-500 hover:text-blue-600"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Info className="w-4 h-4" />
            <span>了解项目</span>
          </motion.button>
        </motion.div>

        {/* 底部信息 */}
        <motion.div
          className="text-center mt-4 text-slate-500"
          variants={itemVariants}
        >
          <p className="text-xs mb-1">Proj412-Image-watermark | ImageGuard v1.0.0</p>
          <p className="text-xs">© 2025 Proj412. All rights reserved.</p>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default Welcome

