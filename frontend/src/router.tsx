import { createBrowserRouter } from 'react-router'
import Layout from './components/Layout'
import Analisis from './pages/Analisis'
import Beranda from './pages/Beranda'
import Hasil from './pages/Hasil'
import Metode from './pages/Metode'
import Proses from './pages/Proses'
import Riwayat from './pages/Riwayat'
import Tentang from './pages/Tentang'
import TidakDitemukan from './pages/TidakDitemukan'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Beranda /> },
      { path: '/analisis', element: <Analisis /> },
      { path: '/analisis/:id/proses', element: <Proses /> },
      { path: '/hasil/:id', element: <Hasil /> },
      { path: '/riwayat', element: <Riwayat /> },
      { path: '/metode', element: <Metode /> },
      { path: '/tentang', element: <Tentang /> },
      { path: '*', element: <TidakDitemukan /> },
    ],
  },
])
