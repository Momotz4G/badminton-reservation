'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import FadeIn from './components/FadeIn'

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-white font-sans text-gray-900">
      <Navbar />

      <main className="flex-grow">

        {/* HERO SECTION */}
        <section className="bg-gray-50 border-b border-gray-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 text-center">
            <FadeIn delay={0.1}>
              <div className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-sm font-semibold rounded-full mb-6">
                #1 Tempat Badminton Jakarta
              </div>
            </FadeIn>

            <FadeIn delay={0.2}>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 mb-6 tracking-tight">
                Booking Lapangan <br className="hidden sm:block" />
                <span className="text-blue-600">Lebih Mudah & Cepat.</span>
              </h1>
            </FadeIn>

            <FadeIn delay={0.3}>
              <p className="text-lg text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
                Sistem reservasi online tanpa ribet. Cek jadwal real-time, pilih lapangan favoritmu, dan bayar instan dengan QRIS. Main kapan saja!
              </p>
            </FadeIn>

            <FadeIn delay={0.4}>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    href="/reservation"
                    className="inline-flex justify-center items-center px-8 py-3 bg-blue-600 text-white font-bold rounded-lg shadow-sm hover:shadow-blue-200"
                  >
                    Booking Sekarang
                  </Link>
                </motion.div>

                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    href="/courts"
                    className="inline-flex justify-center items-center px-8 py-3 bg-white text-gray-700 font-bold border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50"
                  >
                    Lihat Jadwal
                  </Link>
                </motion.div>
              </div>
            </FadeIn>
          </div>
        </section>

        {/* FEATURES GRID */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <FadeIn>
              <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-gray-900 mb-4">Kenapa Memilih Kami?</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">Kami mengutamakan kenyamanan dan kemudahan Anda dalam berolahraga.</p>
              </div>
            </FadeIn>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <FadeIn delay={0.2} direction="up" className="h-full">
                <motion.div
                  whileHover={{ y: -5 }}
                  className="p-8 border border-gray-100 rounded-2xl bg-gray-50 hover:border-blue-100 hover:shadow-lg transition-colors text-center h-full"
                >
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center text-2xl mx-auto mb-6">
                    ⚡
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Instan Booking</h3>
                  <p className="text-gray-600">Tanpa daftar akun. Cukup isi nama dan WhatsApp, langsung dapat kode booking.</p>
                </motion.div>
              </FadeIn>

              {/* Feature 2 */}
              <FadeIn delay={0.4} direction="up" className="h-full">
                <motion.div
                  whileHover={{ y: -5 }}
                  className="p-8 border border-gray-100 rounded-2xl bg-gray-50 hover:border-blue-100 hover:shadow-lg transition-colors text-center h-full"
                >
                  <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center text-2xl mx-auto mb-6">
                    💳
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">QRIS Payment</h3>
                  <p className="text-gray-600">Dukungan pembayaran QRIS dari GoPay, OVO, Dana, dan semua Mobile Banking.</p>
                </motion.div>
              </FadeIn>

              {/* Feature 3 */}
              <FadeIn delay={0.6} direction="up" className="h-full">
                <motion.div
                  whileHover={{ y: -5 }}
                  className="p-8 border border-gray-100 rounded-2xl bg-gray-50 hover:border-blue-100 hover:shadow-lg transition-colors text-center h-full"
                >
                  <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center text-2xl mx-auto mb-6">
                    💬
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Notifikasi WA</h3>
                  <p className="text-gray-600">Bukti booking dan invoice dikirim otomatis ke nomor WhatsApp Anda.</p>
                </motion.div>
              </FadeIn>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-20 bg-gray-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <FadeIn>
              <h2 className="text-3xl font-bold mb-12">Cara Reservasi</h2>
            </FadeIn>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <FadeIn delay={0.2}>
                <div className="relative">
                  <span className="text-6xl font-bold text-gray-800 absolute top-0 left-1/2 transform -translate-x-1/2 -z-10 opacity-50">1</span>
                  <h3 className="text-xl font-bold mb-2 pt-8">Pilih Lapangan</h3>
                  <p className="text-gray-400">Cek ketersediaan di halaman jadwal.</p>
                </div>
              </FadeIn>

              <FadeIn delay={0.4}>
                <div className="relative">
                  <span className="text-6xl font-bold text-gray-800 absolute top-0 left-1/2 transform -translate-x-1/2 -z-10 opacity-50">2</span>
                  <h3 className="text-xl font-bold mb-2 pt-8">Isi Form Booking</h3>
                  <p className="text-gray-400">Masukkan data diri singkat.</p>
                </div>
              </FadeIn>

              <FadeIn delay={0.6}>
                <div className="relative">
                  <span className="text-6xl font-bold text-gray-800 absolute top-0 left-1/2 transform -translate-x-1/2 -z-10 opacity-50">3</span>
                  <h3 className="text-xl font-bold mb-2 pt-8">Bayar & Main</h3>
                  <p className="text-gray-400">Scan QRIS dan selesai!</p>
                </div>
              </FadeIn>
            </div>

            <FadeIn delay={0.8}>
              <div className="mt-16">
                <Link href="/courts" className="inline-block group">
                  <span className="text-blue-400 font-semibold text-lg group-hover:text-blue-300 transition-colors">
                    Lihat Ketersediaan Lapangan &rarr;
                  </span>
                  <span className="block max-w-0 group-hover:max-w-full transition-all duration-300 h-0.5 bg-blue-300"></span>
                </Link>
              </div>
            </FadeIn>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}
