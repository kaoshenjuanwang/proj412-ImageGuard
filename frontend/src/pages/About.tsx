import { motion } from 'framer-motion'
import { 
  Shield, 
  Zap, 
  Globe, 
  Cpu, 
  Layers, 
  Lock, 
  Code, 
  Rocket,
  CheckCircle2,
  ArrowRight,
  Github,
  FileText
} from 'lucide-react'

const About = () => {
  const innovations = [
    {
      icon: Layers,
      title: '内核级水印注入',
      description: '在操作系统内核层面拦截图像采集设备数据流，实现零拷贝、低延迟的水印注入，确保水印在图像数据的最早阶段就被嵌入。',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Shield,
      title: '设备指纹绑定',
      description: '将设备唯一标识（MAC地址、CPU ID、计算机名）作为水印核心信息，实现图像与设备的强绑定，提供完整的溯源能力。',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Globe,
      title: '跨平台架构设计',
      description: '采用平台抽象层设计，支持Linux（V4L2）、Windows（DirectShow/Media Foundation）、Android（Camera2 API）等多种操作系统。',
      color: 'from-green-500 to-emerald-500',
    },
    {
      icon: Zap,
      title: 'DCT域水印算法',
      description: '基于离散余弦变换（DCT）的频域水印算法，在保证图像质量的同时提供高鲁棒性和不可见性。',
      color: 'from-yellow-500 to-orange-500',
    },
    {
      icon: Cpu,
      title: 'SIMD性能优化',
      description: '利用SIMD指令集（SSE/AVX）对DCT变换和水印嵌入过程进行并行优化，处理延迟降低至毫秒级。',
      color: 'from-indigo-500 to-purple-500',
    },
    {
      icon: Lock,
      title: '零拷贝架构',
      description: '通过内核空间直接操作图像缓冲区，避免用户空间与内核空间之间的数据拷贝，大幅提升性能。',
      color: 'from-red-500 to-pink-500',
    },
  ]

  const architecture = [
    {
      layer: '应用层',
      components: ['Web前端界面', '用户空间工具', 'API接口'],
      color: 'bg-blue-100 text-blue-800 border-blue-300',
    },
    {
      layer: '中间层',
      components: ['平台抽象层', '设备指纹收集', '水印算法库'],
      color: 'bg-purple-100 text-purple-800 border-purple-300',
    },
    {
      layer: '内核层',
      components: ['V4L2拦截（Linux）', 'DirectShow过滤（Windows）', 'DCT水印引擎'],
      color: 'bg-green-100 text-green-800 border-green-300',
    },
    {
      layer: '硬件层',
      components: ['图像采集设备', '摄像头驱动', '硬件加速'],
      color: 'bg-orange-100 text-orange-800 border-orange-300',
    },
  ]

  const techStack = [
    { name: 'Linux Kernel Module', description: '内核模块开发' },
    { name: 'Windows WDF/WDM', description: 'Windows驱动框架' },
    { name: 'DCT Algorithm', description: '离散余弦变换' },
    { name: 'SIMD Optimization', description: '向量化优化' },
    { name: 'React 18 + TypeScript', description: '现代化前端' },
    { name: 'FastAPI', description: '高性能后端' },
    { name: 'WebRTC', description: '实时媒体流' },
  ]

  const workflow = [
    {
      step: 1,
      title: '图像采集',
      description: '从摄像头等图像采集设备获取原始图像数据',
      icon: '📷',
    },
    {
      step: 2,
      title: '内核拦截',
      description: '在内核层面拦截图像数据流，避免用户空间拷贝',
      icon: '⚡',
    },
    {
      step: 3,
      title: '设备指纹',
      description: '收集设备唯一标识信息（MAC、CPU ID等）',
      icon: '🔐',
    },
    {
      step: 4,
      title: 'DCT变换',
      description: '将图像转换到频域，选择中频系数进行水印嵌入',
      icon: '🌀',
    },
    {
      step: 5,
      title: '水印嵌入',
      description: '使用量化索引调制（QIM）将指纹信息嵌入图像',
      icon: '✨',
    },
    {
      step: 6,
      title: '数据输出',
      description: '将带水印的图像数据传递给上层应用程序',
      icon: '📤',
    },
  ]

  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <motion.div
        className="text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold text-slate-800 mb-3">
          关于系统
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          基于操作系统内核的图像水印系统 - 在数据源头实现设备指纹绑定
        </p>
      </motion.div>

      {/* 系统概述 */}
      <motion.div
        className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 border border-blue-200"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center flex-shrink-0">
            <Rocket className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 mb-3">系统概述</h2>
            <p className="text-slate-700 leading-relaxed mb-4">
              本项目是一个创新的<strong>操作系统内核级图像水印系统</strong>，旨在解决图像溯源和版权保护问题。
              通过在操作系统内核层面拦截图像采集设备的数据流，系统能够在图像数据的最早阶段嵌入设备指纹信息，
              实现图像与设备的强绑定，为图像溯源提供可靠的技术基础。
            </p>
            <p className="text-slate-700 leading-relaxed">
              与传统的水印方案不同，本系统在<strong>数据源头</strong>进行水印注入，确保所有通过该设备采集的图像
              都自动包含设备指纹信息，无需用户手动操作，实现了真正的<strong>透明化、自动化</strong>水印处理。
            </p>
          </div>
        </div>
      </motion.div>

      {/* 核心创新点 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-3xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <Zap className="w-8 h-8 text-yellow-500" />
          核心创新点
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {innovations.map((innovation, index) => {
            const Icon = innovation.icon
            return (
              <motion.div
                key={index}
                className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 hover:shadow-2xl transition-all duration-300"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                whileHover={{ y: -5, scale: 1.02 }}
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${innovation.color} flex items-center justify-center mb-4 shadow-lg`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">{innovation.title}</h3>
                <p className="text-slate-600 leading-relaxed">{innovation.description}</p>
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {/* 系统架构 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-3xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <Layers className="w-8 h-8 text-indigo-600" />
          系统架构
        </h2>
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <div className="space-y-4">
            {architecture.map((layer, index) => (
              <motion.div
                key={index}
                className={`border-2 rounded-xl p-6 ${layer.color}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
              >
                <h3 className="text-xl font-bold mb-3">{layer.layer}</h3>
                <div className="flex flex-wrap gap-2">
                  {layer.components.map((component, compIndex) => (
                    <span
                      key={compIndex}
                      className="px-3 py-1 bg-white/50 rounded-lg text-sm font-medium"
                    >
                      {component}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 工作流程 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <h2 className="text-3xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <Code className="w-8 h-8 text-green-600" />
          工作流程
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workflow.map((item, index) => (
            <motion.div
              key={index}
              className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 relative"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 + index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
            >
              <div className="absolute top-4 right-4 w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                {item.step}
              </div>
              <div className="text-4xl mb-4">{item.icon}</div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">{item.title}</h3>
              <p className="text-slate-600 leading-relaxed">{item.description}</p>
              {index < workflow.length - 1 && (
                <div className="absolute -right-3 top-1/2 transform -translate-y-1/2 hidden lg:block">
                  <ArrowRight className="w-6 h-6 text-slate-400" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* 技术栈 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        <h2 className="text-3xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <Cpu className="w-8 h-8 text-purple-600" />
          技术栈
        </h2>
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {techStack.map((tech, index) => (
              <motion.div
                key={index}
                className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-xl p-4 border border-slate-200"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.9 + index * 0.05 }}
                whileHover={{ scale: 1.05 }}
              >
                <h4 className="font-bold text-slate-800 mb-1">{tech.name}</h4>
                <p className="text-sm text-slate-600">{tech.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 项目信息 */}
      <motion.div
        className="bg-gradient-to-br from-slate-50 to-indigo-50 rounded-2xl p-8 border border-slate-200"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
      >
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-600" />
              项目信息
            </h3>
            <ul className="space-y-2 text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span><strong>项目名称：</strong>Proj412-Image-watermark</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span><strong>版本：</strong>v1.0.0</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span><strong>许可证：</strong>MIT License</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span><strong>开发语言：</strong>C/C++, Python, TypeScript</span>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Github className="w-6 h-6 text-slate-700" />
              相关链接
            </h3>
            <div className="space-y-3">
              <motion.a
                href="#"
                className="block p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all"
                whileHover={{ x: 5 }}
              >
                <div className="font-semibold text-slate-800">项目文档</div>
                <div className="text-sm text-slate-600 mt-1">查看完整的技术文档和API说明</div>
              </motion.a>
              <motion.a
                href="#"
                className="block p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-500 hover:shadow-lg transition-all"
                whileHover={{ x: 5 }}
              >
                <div className="font-semibold text-slate-800">GitHub 仓库</div>
                <div className="text-sm text-slate-600 mt-1">访问源代码和贡献指南</div>
              </motion.a>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default About


