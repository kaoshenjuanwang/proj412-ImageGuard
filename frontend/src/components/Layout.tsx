import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home,
  Camera,
  Fingerprint,
  Search,
  BarChart3,
  Menu,
  X,
  Shield,
  HelpCircle,
} from 'lucide-react'

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  const menuItems = [
    { icon: Home, label: '控制台', path: '/app/dashboard' },
    { icon: Camera, label: '添加水印', path: '/app/watermark', badge: '核心' },
    { icon: Fingerprint, label: '设备指纹', path: '/app/fingerprint' },
    { icon: Search, label: '水印提取', path: '/app/extract' },
    { icon: BarChart3, label: '性能统计', path: '/app/statistics' },
    { icon: HelpCircle, label: '关于系统', path: '/app/about' },
  ]

  const pageTitles: Record<string, string> = {
    '/app/dashboard': '控制台',
    '/app/watermark': '添加水印',
    '/app/watermark/camera': '摄像头捕获',
    '/app/watermark/upload': '上传图片',
    '/app/fingerprint': '设备指纹',
    '/app/extract': '水印提取',
    '/app/statistics': '性能统计',
    '/app/about': '关于系统',
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex">
      {/* 侧边栏 - 固定在左侧 */}
      <motion.aside
        className={`bg-white shadow-2xl flex flex-col transition-all duration-300 fixed left-0 top-0 bottom-0 z-50 ${
          sidebarOpen ? 'w-64' : 'w-20'
        }`}
        initial={{ x: -300 }}
        animate={{ x: 0 }}
      >
        {/* 侧边栏头部 */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  KernelMark
                </div>
                <div className="text-xs text-slate-500 font-medium">v1.0.0</div>
              </motion.div>
            )}
          </motion.div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* 菜单项 - 可滚动区域 */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <motion.button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 relative group ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                whileHover={{ scale: 1.02, x: 5 }}
                whileTap={{ scale: 0.98 }}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && (
                  <motion.span
                    className="flex-1 text-left"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    {item.label}
                  </motion.span>
                )}
                {item.badge && sidebarOpen && (
                  <span className="px-2 py-0.5 text-xs bg-white/20 rounded-full">
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-full"
                    layoutId="activeTab"
                  />
                )}
              </motion.button>
            )
          })}
        </nav>

        {/* 底部信息 - 固定在底部 */}
        <div className="p-4 border-t border-slate-200 space-y-2 flex-shrink-0">
          <div className="text-xs text-slate-500 text-center">
            {sidebarOpen && (
              <>
                <div className="font-semibold mb-1">KernelMark v1.0.0</div>
                <div>© 2025 Proj412</div>
              </>
            )}
          </div>
        </div>
      </motion.aside>

      {/* 主内容区 - 为固定侧边栏留出空间 */}
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${
        sidebarOpen ? 'ml-64' : 'ml-20'
      }`}>
        {/* 顶部栏 */}
        <header className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-slate-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                {pageTitles[location.pathname] || '控制台'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {location.pathname === '/app/dashboard' && '系统概览和快速操作'}
                {location.pathname === '/app/watermark' && '选择方式为图像添加设备指纹水印'}
                {location.pathname === '/app/watermark/camera' && '从摄像头实时捕获图像并添加水印'}
                {location.pathname === '/app/watermark/upload' && '上传本地图片并添加水印'}
                {location.pathname === '/app/fingerprint' && '查看设备唯一标识信息'}
                {location.pathname === '/app/extract' && '从图像中提取水印信息'}
                {location.pathname === '/app/statistics' && '系统性能和处理统计'}
                {location.pathname === '/app/about' && '系统架构、创新点和技术文档'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-full border border-green-200">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-green-700">系统就绪</span>
              </div>
            </div>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default Layout

