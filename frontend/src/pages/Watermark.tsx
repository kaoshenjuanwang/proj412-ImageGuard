import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Camera, Upload, ArrowRight, Info } from 'lucide-react'

const Watermark = () => {
  const navigate = useNavigate()

  const methods = [
    {
      icon: Camera,
      title: '摄像头实时捕获',
      description: '从摄像头实时捕获图像并自动添加设备指纹水印',
      path: '/app/watermark/camera',
      gradient: 'from-blue-500 to-cyan-500',
      features: ['实时预览', '一键捕获', '自动水印', '即时下载'],
    },
    {
      icon: Upload,
      title: '上传图片添加水印',
      description: '上传本地图片文件，系统自动添加设备指纹水印',
      path: '/app/watermark/upload',
      gradient: 'from-purple-500 to-pink-500',
      features: ['支持多种格式', '批量处理', '原图对比', '高质量输出'],
    },
  ]

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <motion.div
        className="text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold text-slate-800 mb-3">添加水印</h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          选择一种方式为图像添加设备指纹水印，系统将自动嵌入设备唯一标识信息
        </p>
      </motion.div>

      {/* 方式选择卡片 */}
      <div className="grid md:grid-cols-2 gap-6">
        {methods.map((method, index) => {
          const Icon = method.icon
          return (
            <motion.div
              key={index}
              className="group cursor-pointer"
              onClick={() => navigate(method.path)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="bg-white rounded-2xl p-8 shadow-lg border border-slate-200 hover:shadow-2xl transition-all duration-300 h-full">
                <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${method.gradient} flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform`}>
                  <Icon className="w-10 h-10 text-white" />
                </div>
                
                <h2 className="text-2xl font-bold text-slate-800 mb-3">{method.title}</h2>
                <p className="text-slate-600 mb-6 leading-relaxed">{method.description}</p>
                
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">功能特点：</h3>
                  <ul className="space-y-2">
                    {method.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-slate-600">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="flex items-center text-blue-600 font-semibold group-hover:gap-3 transition-all">
                  <span>开始使用</span>
                  <ArrowRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* 提示信息 */}
      <motion.div
        className="bg-blue-50 border border-blue-200 rounded-2xl p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <Info className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-blue-900 mb-2">使用说明</h3>
            <ul className="space-y-2 text-blue-800">
              <li className="flex items-start gap-2">
                <span className="font-semibold">•</span>
                <span><strong>摄像头捕获：</strong>适合需要实时拍摄的场景，系统会在捕获时自动添加水印</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-semibold">•</span>
                <span><strong>上传图片：</strong>适合已有图片需要添加水印的场景，支持JPG、PNG等常见格式</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-semibold">•</span>
                <span>所有添加水印的图片都包含设备指纹信息（MAC地址、CPU ID等），可用于图像溯源</span>
              </li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default Watermark
