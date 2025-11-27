import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Camera, Square, Download, Search, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { watermarkAPI } from '../services/api'

const WatermarkCamera = () => {
  const navigate = useNavigate()
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [watermarkedImage, setWatermarkedImage] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [videoInfo, setVideoInfo] = useState({ width: 0, height: 0 })
  const [processTime, setProcessTime] = useState<number | null>(null)
  const [customText, setCustomText] = useState<string>('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
      })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            setVideoInfo({
              width: videoRef.current.videoWidth,
              height: videoRef.current.videoHeight,
            })
          }
        }
      }
    } catch (error) {
      alert('无法访问摄像头: ' + (error as Error).message)
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }
  }

  const captureAndWatermark = async () => {
    if (!videoRef.current || !canvasRef.current) return

    setIsProcessing(true)
    const startTime = performance.now()

    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(video, 0, 0)

    // 将canvas转换为Blob，然后调用后端API添加水印
    canvas.toBlob(async (blob) => {
      if (!blob) {
        setIsProcessing(false)
        return
      }

      try {
        // 将Blob转换为File对象
        const file = new File([blob], 'captured.png', { type: 'image/png' })
        
        // 显示捕获的原始图像
        const dataUrl = canvas.toDataURL('image/png')
        setCapturedImage(dataUrl)

        // 调用后端API添加水印（包含自定义文本）
        const watermarkedBlob = await watermarkAPI.applyWatermark(file, 5, true, customText)
        const watermarkedUrl = URL.createObjectURL(watermarkedBlob)
        setWatermarkedImage(watermarkedUrl)

        const endTime = performance.now()
        setProcessTime(endTime - startTime)
      } catch (error: any) {
        console.error('添加水印失败:', error)
        alert(`添加水印失败: ${error?.message || '未知错误'}`)
      } finally {
        setIsProcessing(false)
      }
    }, 'image/png')
  }

  const downloadImage = () => {
    if (!watermarkedImage) return
    const link = document.createElement('a')
    link.download = `watermarked_${Date.now()}.png`
    link.href = watermarkedImage
    link.click()
  }

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [stream])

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
            首次使用需要授权浏览器访问摄像头权限。点击"启动"按钮开始，然后点击"捕获"按钮获取带水印的图像。
            捕获的图像已自动嵌入设备指纹信息，可通过"提取水印"功能验证。
          </p>
        </div>
      </motion.div>

      {/* 自定义文本输入 */}
      <motion.div
        className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Camera className="w-5 h-5 text-blue-600" />
          自定义水印文本（可选）
        </h3>
        <input
          type="text"
          value={customText}
          onChange={(e) => setCustomText(e.target.value.slice(0, 64))}
          placeholder="输入您想要嵌入的自定义文本，例如：版权信息、作者名称等"
          className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          maxLength={64}
          disabled={isProcessing}
        />
        <p className="text-xs text-slate-500 mt-1">
          {customText.length}/64 字符
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* 摄像头预览 */}
        <motion.div
          className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            摄像头预览
          </h3>

          <div className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden mb-4">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            {!stream && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-800/90">
                <div className="text-center text-white">
                  <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-2">摄像头未启动</p>
                  <p className="text-sm text-slate-300">点击下方按钮启动摄像头</p>
                </div>
              </div>
            )}
            {stream && (
              <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-lg text-sm">
                {videoInfo.width} × {videoInfo.height}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <motion.button
              onClick={startCamera}
              disabled={!!stream}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: stream ? 1 : 1.02 }}
              whileTap={{ scale: stream ? 1 : 0.98 }}
            >
              <Play className="w-5 h-5" />
              <span>启动</span>
            </motion.button>

            <motion.button
              onClick={captureAndWatermark}
              disabled={!stream || isProcessing}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: !stream || isProcessing ? 1 : 1.02 }}
              whileTap={{ scale: !stream || isProcessing ? 1 : 0.98 }}
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>处理中...</span>
                </>
              ) : (
                <>
                  <Camera className="w-5 h-5" />
                  <span>捕获</span>
                </>
              )}
            </motion.button>

            <motion.button
              onClick={stopCamera}
              disabled={!stream}
              className="px-4 py-3 bg-slate-200 text-slate-700 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: stream ? 1.02 : 1 }}
              whileTap={{ scale: stream ? 0.98 : 1 }}
            >
              <Square className="w-5 h-5" />
              <span>停止</span>
            </motion.button>
          </div>
        </motion.div>

        {/* 处理结果 */}
        <motion.div
          className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            处理结果
          </h3>

          <div className="aspect-video bg-slate-100 rounded-xl overflow-hidden mb-4 relative">
            <AnimatePresence mode="wait">
              {watermarkedImage ? (
                <motion.img
                  key="watermarked"
                  src={watermarkedImage}
                  alt="水印图像"
                  className="w-full h-full object-contain"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                />
              ) : capturedImage ? (
                <motion.img
                  key="captured"
                  src={capturedImage}
                  alt="捕获图像"
                  className="w-full h-full object-contain"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                />
              ) : (
                <motion.div
                  key="placeholder"
                  className="absolute inset-0 flex items-center justify-center text-slate-400"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="text-center">
                    <Camera className="w-16 h-16 mx-auto mb-2 opacity-30" />
                    <p>捕获的图像将显示在这里</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {watermarkedImage && (
            <motion.div
              className="space-y-3 mb-4"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                <span className="text-slate-600">处理时间</span>
                <span className="font-semibold text-slate-800">
                  {processTime ? `${processTime.toFixed(2)} ms` : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                <span className="text-green-700">水印状态</span>
                <span className="font-semibold text-green-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  已添加
                </span>
              </div>
            </motion.div>
          )}

          <div className="flex gap-3">
            <motion.button
              onClick={downloadImage}
              disabled={!watermarkedImage}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:from-green-700 hover:to-emerald-700"
              whileHover={{ scale: capturedImage ? 1.02 : 1 }}
              whileTap={{ scale: capturedImage ? 0.98 : 1 }}
            >
              <Download className="w-5 h-5" />
              <span>下载水印图片</span>
            </motion.button>

            <motion.button
              onClick={() => navigate('/app/extract')}
              disabled={!watermarkedImage}
              className="flex-1 px-4 py-3 bg-blue-100 text-blue-700 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-200"
              whileHover={{ scale: capturedImage ? 1.02 : 1 }}
              whileTap={{ scale: capturedImage ? 0.98 : 1 }}
            >
              <Search className="w-5 h-5" />
              <span>提取水印</span>
            </motion.button>
          </div>
        </motion.div>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  )
}

export default WatermarkCamera

