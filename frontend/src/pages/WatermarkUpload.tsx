import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileImage, Download, Search, AlertCircle, CheckCircle2, X, FolderOpen, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { watermarkAPI } from '../services/api'

interface ProcessedImage {
  id: string
  originalFile: File
  originalUrl: string
  watermarkedUrl: string | null
  processTime: number | null
  status: 'pending' | 'processing' | 'success' | 'error'
  error?: string
}

const WatermarkUpload = () => {
  const navigate = useNavigate()
  const [images, setImages] = useState<ProcessedImage[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [customText, setCustomText] = useState<string>('')
  const [batchMode, setBatchMode] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const imageFiles = files.filter(file => file.type.startsWith('image/'))
    if (imageFiles.length === 0) {
      alert('请选择图像文件')
      return
    }

    // 创建新的图片项
    const newImages: ProcessedImage[] = imageFiles.map(file => ({
      id: `${Date.now()}_${Math.random()}`,
      originalFile: file,
      originalUrl: URL.createObjectURL(file),
      watermarkedUrl: null,
      processTime: null,
      status: 'pending' as const,
    }))

    setImages(prev => [...prev, ...newImages])
    setIsProcessing(true)

    // 批量处理
    for (const image of newImages) {
      try {
        setImages(prev => prev.map(img => 
          img.id === image.id ? { ...img, status: 'processing' } : img
        ))

        const startTime = performance.now()
        const blob = await watermarkAPI.applyWatermark(image.originalFile, 5, true, customText)
        const endTime = performance.now()
        
        const watermarkedUrl = URL.createObjectURL(blob)
        setImages(prev => prev.map(img => 
          img.id === image.id 
            ? { 
                ...img, 
                watermarkedUrl, 
                processTime: endTime - startTime,
                status: 'success' 
              } 
            : img
        ))
      } catch (error: any) {
        console.error('添加水印失败:', error)
        const errorMessage = error?.response?.data?.detail || error?.message || '添加水印失败'
        setImages(prev => prev.map(img => 
          img.id === image.id 
            ? { 
                ...img, 
                status: 'error' as const,
                error: errorMessage
              } 
            : img
        ))
      }
    }

    setIsProcessing(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const downloadImage = (image: ProcessedImage) => {
    if (!image.watermarkedUrl) return
    const link = document.createElement('a')
    link.download = `watermarked_${image.originalFile.name.replace(/\.[^/.]+$/, '')}.png`
    link.href = image.watermarkedUrl
    link.click()
  }

  const downloadAll = () => {
    images
      .filter(img => img.status === 'success' && img.watermarkedUrl)
      .forEach((img, index) => {
        setTimeout(() => downloadImage(img), index * 100)
      })
  }

  const clearImages = () => {
    images.forEach(img => {
      URL.revokeObjectURL(img.originalUrl)
      if (img.watermarkedUrl) {
        URL.revokeObjectURL(img.watermarkedUrl)
      }
    })
    setImages([])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeImage = (id: string) => {
    const image = images.find(img => img.id === id)
    if (image) {
      URL.revokeObjectURL(image.originalUrl)
      if (image.watermarkedUrl) {
        URL.revokeObjectURL(image.watermarkedUrl)
      }
    }
    setImages(prev => prev.filter(img => img.id !== id))
  }

  const processingCount = images.filter(img => img.status === 'processing').length
  const successCount = images.filter(img => img.status === 'success').length
  const errorCount = images.filter(img => img.status === 'error').length

  return (
    <div className="space-y-6">
      {/* 操作提示 */}
      <motion.div
        className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
        <div>
          <h4 className="font-semibold text-blue-900 mb-1">使用提示</h4>
          <p className="text-sm text-blue-700">
            支持单张或批量上传图片文件，系统将自动添加设备指纹水印。支持常见图片格式（JPG、PNG、GIF等）。
            添加水印后的图片可以单独或批量下载，也可以通过"提取水印"功能验证。
          </p>
        </div>
      </motion.div>

      {/* 上传区域 */}
      <motion.div
        className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Upload className="w-6 h-6 text-purple-600" />
            上传图片文件
          </h3>
          {images.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={clearImages}
                className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                清空全部
              </button>
              {successCount > 0 && (
                <button
                  onClick={downloadAll}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  批量下载 ({successCount})
                </button>
              )}
            </div>
          )}
        </div>
        
        {/* 自定义文本输入 */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            自定义水印文本（可选，最多64个字符）
          </label>
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value.slice(0, 64))}
            placeholder="输入您想要嵌入的自定义文本，例如：版权信息、作者名称等"
            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
            maxLength={64}
            disabled={isProcessing}
          />
          <p className="text-xs text-slate-500 mt-1">
            {customText.length}/64 字符
          </p>
        </div>
        
        <motion.div 
          className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center hover:border-purple-400 transition-all duration-300 bg-gradient-to-br from-slate-50 to-slate-100 hover:from-purple-50/50 hover:to-pink-50/50 relative overflow-hidden"
          whileHover={{ scale: 1.01 }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/0 to-purple-500/0 hover:from-purple-500/5 hover:via-pink-500/5 hover:to-purple-500/5 transition-all duration-500" />
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="relative z-10"
          >
            <FileImage className="w-16 h-16 mx-auto mb-4 text-slate-400" />
          </motion.div>
          <p className="text-slate-600 mb-2 relative z-10">
            选择本地图片文件，系统将自动添加设备指纹水印
          </p>
          <p className="text-sm text-slate-500 mb-6 relative z-10">
            支持单张或批量上传（按住Ctrl/Cmd键可选择多个文件）
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            id="fileUpload"
            disabled={isProcessing}
          />
          <motion.label
            htmlFor="fileUpload"
            className={`inline-block px-8 py-3 bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white rounded-xl font-semibold cursor-pointer shadow-lg hover:shadow-xl transition-all relative z-10 ${
              isProcessing ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            whileHover={isProcessing ? {} : { scale: 1.05, boxShadow: "0 10px 25px rgba(219, 39, 119, 0.4)" }}
            whileTap={isProcessing ? {} : { scale: 0.95 }}
          >
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                处理中... ({processingCount} 个文件)
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <FolderOpen className="w-5 h-5" />
                选择图片文件（支持多选）
              </span>
            )}
          </motion.label>
        </motion.div>

        {/* 处理统计 */}
        {images.length > 0 && (
          <motion.div
            className="mt-6 grid grid-cols-3 gap-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <div className="text-2xl font-bold text-blue-600">{images.length}</div>
              <div className="text-sm text-blue-700">总文件数</div>
            </div>
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <div className="text-2xl font-bold text-green-600">{successCount}</div>
              <div className="text-sm text-green-700">处理成功</div>
            </div>
            <div className="bg-red-50 rounded-xl p-4 border border-red-200">
              <div className="text-2xl font-bold text-red-600">{errorCount}</div>
              <div className="text-sm text-red-700">处理失败</div>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* 处理结果列表 */}
      <AnimatePresence>
        {images.length > 0 && (
          <motion.div
            className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
                处理结果 ({images.length} 个文件)
              </h3>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto">
              {images.map((image, index) => (
                <motion.div
                  key={image.id}
                  className="bg-slate-50 rounded-xl p-4 border border-slate-200"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <FileImage className="w-4 h-4 text-slate-500" />
                        <span className="font-semibold text-slate-800 text-sm">
                          {image.originalFile.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({(image.originalFile.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        {image.status === 'processing' && (
                          <span className="flex items-center gap-1 text-blue-600">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            处理中...
                          </span>
                        )}
                        {image.status === 'success' && (
                          <>
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle2 className="w-3 h-3" />
                              处理成功
                            </span>
                            {image.processTime && (
                              <span className="text-slate-500">
                                耗时: {image.processTime.toFixed(2)} ms
                              </span>
                            )}
                          </>
                        )}
                        {image.status === 'error' && (
                          <span className="flex items-center gap-1 text-red-600">
                            <X className="w-3 h-3" />
                            处理失败: {image.error}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => removeImage(image.id)}
                      className="p-1 hover:bg-slate-200 rounded transition-colors"
                    >
                      <X className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {/* 原图 */}
                    <div>
                      <p className="text-xs text-slate-600 mb-2 font-semibold">原图</p>
                      <div className="bg-white rounded-lg overflow-hidden border border-slate-200">
                        <img
                          src={image.originalUrl}
                          alt="原图"
                          className="w-full h-auto max-h-48 object-contain"
                        />
                      </div>
                    </div>

                    {/* 水印图 */}
                    <div>
                      <p className="text-xs text-slate-600 mb-2 font-semibold">已添加水印</p>
                      <div className={`rounded-lg overflow-hidden border-2 ${
                        image.status === 'success' 
                          ? 'bg-green-50 border-green-200' 
                          : image.status === 'error'
                          ? 'bg-red-50 border-red-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}>
                        {image.status === 'processing' && (
                          <div className="flex items-center justify-center h-48 text-slate-400">
                            <div className="text-center">
                              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                              <p className="text-xs">处理中...</p>
                            </div>
                          </div>
                        )}
                        {image.status === 'success' && image.watermarkedUrl && (
                          <img
                            src={image.watermarkedUrl}
                            alt="水印图"
                            className="w-full h-auto max-h-48 object-contain"
                          />
                        )}
                        {image.status === 'error' && (
                          <div className="flex items-center justify-center h-48 text-red-400">
                            <div className="text-center">
                              <X className="w-8 h-8 mx-auto mb-2" />
                              <p className="text-xs">处理失败</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {image.status === 'success' && (
                    <div className="flex gap-2 mt-4">
                      <motion.button
                        onClick={() => downloadImage(image)}
                        className="flex-1 px-3 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:from-green-700 hover:to-emerald-700"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Download className="w-4 h-4" />
                        下载
                      </motion.button>
                      <motion.button
                        onClick={() => navigate('/app/extract')}
                        className="flex-1 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-blue-200"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Search className="w-4 h-4" />
                        提取水印
                      </motion.button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default WatermarkUpload
