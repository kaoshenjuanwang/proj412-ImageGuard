import axios from 'axios'

// 根据环境选择API基础URL
const getBaseURL = () => {
  if (import.meta.env.DEV) {
    // 开发环境：使用Vite代理
    return '/api'
  } else {
    // 生产环境：尝试IPv6，失败时回退到IPv4
    return 'http://127.0.0.1:8000/api'
  }
}

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export interface DeviceFingerprint {
  mac: string
  cpu_id: string
  computer_name: string
  timestamp: string
  checksum: string
}

export interface ExtractResult {
  mac: string
  cpu_id: string
  computer_name?: string
  timestamp: string
  checksum?: string
  custom_text?: string
  verified: boolean
  has_watermark: boolean
}

export const watermarkAPI = {
  // 获取设备指纹
  getFingerprint: async (): Promise<DeviceFingerprint> => {
    const response = await api.get<DeviceFingerprint>('/fingerprint')
    return response.data
  },

  // 应用水印
  applyWatermark: async (
    file: File,
    strength: number = 5,
    perfMode: boolean = true,
    customText: string = ''
  ): Promise<Blob> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('strength', strength.toString())
    formData.append('perf_mode', perfMode.toString())
    if (customText) {
      formData.append('custom_text', customText)
    }

    try {
      // 使用相对路径，让Vite代理处理（开发环境）或直接连接（生产环境）
      const apiUrl = import.meta.env.DEV 
        ? '/api/watermark/apply'
        : 'http://127.0.0.1:8000/api/watermark/apply'

      const response = await axios.post(apiUrl, formData, {
        responseType: 'blob',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 120000, // 增加到120秒，处理大图像
      })

      // 检查响应类型
      if (response.data instanceof Blob) {
        return response.data
      } else {
        throw new Error('响应格式错误：期望Blob类型')
      }
    } catch (error: any) {
      console.error('添加水印API调用失败:', error)
      
      // 如果是网络错误，提供更详细的错误信息
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        throw new Error('无法连接到后端服务！请确保后端服务已启动：\n1. 打开终端\n2. cd backend\n3. python main.py')
      }
      
      // 如果是blob响应但包含错误信息，尝试读取
      if (error.response && error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text()
          const errorData = JSON.parse(text)
          throw new Error(errorData.detail || '添加水印失败')
        } catch {
          throw new Error('添加水印失败，请检查后端服务是否正常运行')
        }
      }
      
      // 如果是HTTP错误响应
      if (error.response) {
        const status = error.response.status
        const statusText = error.response.statusText
        throw new Error(`服务器错误 (${status}): ${statusText}`)
      }
      
      throw error
    }
  },

  // 提取水印
  extractWatermark: async (file: File, strength: number = 5): Promise<ExtractResult> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('strength', strength.toString())

    const response = await api.post<ExtractResult>('/watermark/extract', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    return response.data
  },

  // 获取统计信息
  getStats: async () => {
    const response = await api.get('/stats')
    return response.data
  },
}

