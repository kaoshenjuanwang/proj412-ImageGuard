import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileImage, Network, Cpu, Clock, ShieldCheck, X, AlertCircle } from 'lucide-react'
import { watermarkAPI } from '../services/api'

const Extract = () => {
  const [dragActive, setDragActive] = useState(false)
  const [extractedImage, setExtractedImage] = useState<string | null>(null)
  const [extractResult, setExtractResult] = useState<any>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('请上传图像文件')
      return
    }

    const reader = new FileReader()
    reader.onload = async (e) => {
      const imageUrl = e.target?.result as string
      setExtractedImage(imageUrl)
      setExtractResult(null) // 清空之前的结果

      try {
        // 使用API服务提取水印（使用与嵌入时相同的强度参数5）
        const result = await watermarkAPI.extractWatermark(file, 5)
        
        setExtractResult({
          mac: result.mac || 'N/A',
          cpuId: result.cpu_id || 'N/A',
          computerName: result.computer_name || 'N/A',
          timestamp: result.timestamp || 'N/A',
          checksum: result.checksum || 'N/A',
          customText: result.custom_text !== undefined && result.custom_text !== null && result.custom_text !== '' ? result.custom_text : 'N/A',
          verified: result.verified || false,
          hasWatermark: result.has_watermark || false,
        })
      } catch (error) {
        console.error('提取水印失败:', error)
        // 提取失败，显示未检测到水印
        setExtractResult({
          mac: '未检测到',
          cpuId: '未检测到',
          computerName: '未检测到',
          timestamp: '未检测到',
          checksum: '未检测到',
          customText: '未检测到',
          verified: false,
          hasWatermark: false,
        })
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-6">
      {/* 上传区域 */}
      <motion.div
        className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Upload className="w-6 h-6 text-blue-600" />
          上传图像文件
        </h3>

        <div
          className={`border-3 border-dashed rounded-2xl p-12 text-center transition-all duration-300 relative overflow-hidden ${
            dragActive
              ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 scale-[1.02] shadow-lg'
              : 'border-slate-300 bg-gradient-to-br from-slate-50 to-slate-100 hover:border-blue-400 hover:bg-gradient-to-br hover:from-blue-50/50 hover:to-indigo-50/50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {dragActive && (
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-indigo-500/10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
          <motion.div
            animate={{ 
              y: dragActive ? -10 : 0,
              scale: dragActive ? 1.05 : 1
            }}
            transition={{ duration: 0.2, type: "spring", stiffness: 300 }}
            className="relative z-10"
          >
            <motion.div
              animate={{ rotate: dragActive ? [0, -10, 10, -10, 0] : 0 }}
              transition={{ duration: 0.5 }}
            >
              <Upload className={`w-16 h-16 mx-auto mb-4 ${dragActive ? 'text-blue-600' : 'text-slate-400'} transition-colors`} />
            </motion.div>
            <h4 className="text-lg font-semibold text-slate-700 mb-2">
              {dragActive ? '释放文件以开始提取' : '拖放图像文件到这里'}
            </h4>
            <p className="text-slate-500 mb-6">或点击下方按钮选择文件</p>
            <input
              type="file"
              id="fileInput"
              accept="image/*"
              onChange={handleFileInput}
              className="hidden"
            />
            <motion.label
              htmlFor="fileInput"
              className="inline-block px-8 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-xl font-semibold cursor-pointer shadow-lg hover:shadow-xl transition-all"
              whileHover={{ scale: 1.05, boxShadow: "0 10px 25px rgba(59, 130, 246, 0.4)" }}
              whileTap={{ scale: 0.95 }}
            >
              选择文件
            </motion.label>
          </motion.div>
        </div>
      </motion.div>

      {/* 提取结果 */}
      <AnimatePresence>
        {extractedImage && extractResult && (
          <motion.div
            className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 relative overflow-hidden"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-green-600" />
                提取结果
              </h3>
              <button
                onClick={() => {
                  setExtractedImage(null)
                  setExtractResult(null)
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* 图像预览 */}
              <motion.div 
                className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl overflow-hidden shadow-inner flex items-center justify-center min-h-[400px]"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
              >
                <img
                  src={extractedImage}
                  alt="提取的图像"
                  className="w-full h-full object-contain max-h-[400px] p-4"
                />
              </motion.div>

              {/* 提取信息 */}
              <div className="flex flex-col h-full">
                {extractResult.hasWatermark ? (
                  <div className="grid grid-cols-1 gap-3 flex-1">
                    {/* 第一行：MAC地址和CPU ID */}
                    <div className="grid grid-cols-2 gap-3">
                      <InfoItem
                        icon={Network}
                        label="MAC地址"
                        value={extractResult.mac}
                        color="text-blue-600"
                      />
                      <InfoItem
                        icon={Cpu}
                        label="CPU ID"
                        value={extractResult.cpuId}
                        color="text-purple-600"
                      />
                    </div>
                    
                    {/* 第二行：计算机名和时间戳 */}
                    <div className="grid grid-cols-2 gap-3">
                      <InfoItem
                        icon={FileImage}
                        label="计算机名"
                        value={extractResult.computerName}
                        color="text-indigo-600"
                      />
                      <InfoItem
                        icon={Clock}
                        label="时间戳"
                        value={extractResult.timestamp}
                        color="text-orange-600"
                      />
                    </div>
                    
                    {/* 第三行：校验和和自定义水印 */}
                    <div className="grid grid-cols-2 gap-3">
                      <InfoItem
                        icon={ShieldCheck}
                        label="校验和"
                        value={extractResult.checksum}
                        color="text-green-600"
                      />
                      <InfoItem
                        icon={FileImage}
                        label="自定义防伪水印"
                        value={extractResult.customText && extractResult.customText !== 'N/A' ? extractResult.customText : 'N/A'}
                        color="text-pink-600"
                      />
                    </div>
                    
                    {/* 验证状态 - 占据整行 */}
                    <div className={`border-2 rounded-xl p-4 mt-auto ${
                      extractResult.verified 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-yellow-50 border-yellow-200'
                    }`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          extractResult.verified ? 'bg-green-500' : 'bg-yellow-500'
                        }`}>
                          {extractResult.verified ? (
                            <ShieldCheck className="w-6 h-6 text-white" />
                          ) : (
                            <AlertCircle className="w-6 h-6 text-white" />
                          )}
                        </div>
                        <div>
                          <div className={`font-semibold ${
                            extractResult.verified ? 'text-green-900' : 'text-yellow-900'
                          }`}>
                            验证状态
                          </div>
                          <div className={extractResult.verified ? 'text-green-700' : 'text-yellow-700'}>
                            {extractResult.verified ? '✓ 水印验证成功' : '⚠ 水印校验失败'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 flex-1 flex items-center">
                    <div className="flex items-center gap-3 w-full">
                      <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center flex-shrink-0">
                        <AlertCircle className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="font-semibold text-red-900 mb-1">未检测到水印</div>
                        <div className="text-red-700 text-sm">
                          该图像中未包含设备指纹水印信息。请确保图像是通过本系统的摄像头捕获功能生成的。
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface InfoItemProps {
  icon: React.ElementType
  label: string
  value: string
  color: string
}

const InfoItem = ({ icon: Icon, label, value, color }: InfoItemProps) => {
  return (
    <motion.div 
      className="bg-gradient-to-br from-slate-50 to-white rounded-xl p-3 border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all group h-full"
      whileHover={{ scale: 1.02, y: -2 }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-2 mb-2">
          <motion.div 
            className={`w-8 h-8 bg-gradient-to-br from-white to-slate-100 rounded-lg flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow flex-shrink-0 ${color}`}
            whileHover={{ rotate: [0, -5, 5, -5, 0] }}
            transition={{ duration: 0.5 }}
          >
            <Icon className="w-4 h-4" />
          </motion.div>
          <div className="text-xs text-slate-600 font-medium">{label}</div>
        </div>
        <div className={`font-mono text-sm font-semibold break-all ${color} line-clamp-2`}>{value}</div>
      </div>
    </motion.div>
  )
}


export default Extract


