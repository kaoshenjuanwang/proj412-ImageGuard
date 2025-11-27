import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Welcome from './pages/Welcome'
import Dashboard from './pages/Dashboard'
import Watermark from './pages/Watermark'
import WatermarkCamera from './pages/WatermarkCamera'
import WatermarkUpload from './pages/WatermarkUpload'
import Fingerprint from './pages/Fingerprint'
import Extract from './pages/Extract'
import Statistics from './pages/Statistics'
import About from './pages/About'
import Layout from './components/Layout'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/app" element={<Layout />}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="watermark" element={<Watermark />} />
          <Route path="watermark/camera" element={<WatermarkCamera />} />
          <Route path="watermark/upload" element={<WatermarkUpload />} />
          <Route path="fingerprint" element={<Fingerprint />} />
          <Route path="extract" element={<Extract />} />
          <Route path="statistics" element={<Statistics />} />
          <Route path="about" element={<About />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App

