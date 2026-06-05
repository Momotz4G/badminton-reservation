'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FadeIn from '../components/FadeIn'

export default function TermsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-gray-50 font-sans text-gray-900">
            <Navbar />

            <main className="flex-grow pt-24 pb-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <FadeIn>
                        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 md:p-12">
                            <div className="text-center mb-10">
                                <h1 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">Syarat & Ketentuan</h1>
                                <p className="text-gray-500">Terakhir diperbarui: 31 Mei 2026</p>
                            </div>

                            <div className="prose prose-blue max-w-none text-gray-700 space-y-8">
                                <section>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                        <span>👟</span> 1. Peraturan Pakaian & Sepatu
                                    </h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Pemain <strong>WAJIB</strong> menggunakan sepatu khusus badminton (non-marking shoes).</li>
                                        <li>Dilarang keras menggunakan sepatu lari (running shoes), sepatu futsal, atau sepatu dengan sol hitam yang dapat merusak dan meninggalkan bekas pada karpet vinyl lapangan.</li>
                                        <li>Pihak pengelola berhak melarang pemain untuk masuk ke lapangan jika tidak menggunakan sepatu yang sesuai, tanpa pengembalian dana (refund).</li>
                                        <li>Pemain disarankan menggunakan pakaian olahraga yang menyerap keringat dan sopan.</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                        <span>📅</span> 2. Kebijakan Reservasi & Kedatangan
                                    </h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Reservasi dianggap sah apabila pembayaran telah berhasil dikonfirmasi oleh sistem.</li>
                                        <li>Pemain diharap datang minimal 15 menit sebelum jadwal main dimulai.</li>
                                        <li>Waktu bermain akan dihitung tepat sesuai jadwal reservasi. Keterlambatan kedatangan <strong>tidak</strong> akan menambah durasi waktu bermain (tidak ada kompensasi waktu).</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                        <span>💳</span> 3. Pembatalan & Pengembalian Dana (Refund)
                                    </h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Reservasi yang sudah dibayar <strong>TIDAK DAPAT DIBATALKAN</strong> dan dana tidak dapat dikembalikan (No Refund Policy) dengan alasan apapun.</li>
                                        <li>Pemain <strong>TIDAK DAPAT MELAKUKAN RESCHEDULE</strong> (pindah jadwal) apabila jarak waktu dari jadwal main kurang dari 24 jam.</li>
                                        <li>Reschedule hanya dapat dilakukan maksimal 1 kali, selambat-lambatnya H-1 (24 jam) sebelum jadwal awal, dan tergantung ketersediaan lapangan. Silakan hubungi admin via WhatsApp untuk proses reschedule.</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                        <span>🚭</span> 4. Ketertiban & Kebersihan
                                    </h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li><strong>DILARANG MEROKOK / VAPING</strong> di dalam area lapangan dan fasilitas indoor lainnya. Area merokok telah disediakan di luar bangunan utama.</li>
                                        <li>Dilarang membawa makanan dan minuman berwarna (selain air putih) ke dalam area karpet lapangan.</li>
                                        <li>Dilarang membawa senjata tajam, minuman keras, atau obat-obatan terlarang ke dalam area Badminton Arena.</li>
                                        <li>Harap membuang sampah pada tempat yang telah disediakan untuk menjaga kenyamanan bersama.</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                        <span>🛡️</span> 5. Tanggung Jawab
                                    </h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Badminton Arena tidak bertanggung jawab atas kehilangan atau kerusakan barang berharga milik pengunjung. Harap gunakan loker yang telah disediakan atau awasi barang bawaan Anda masing-masing.</li>
                                        <li>Segala bentuk cedera atau kecelakaan yang terjadi saat bermain merupakan tanggung jawab pemain sepenuhnya. Pihak arena hanya menyediakan kotak P3K standar.</li>
                                        <li>Pengunjung yang secara sengaja atau tidak sengaja merusak fasilitas arena (seperti merobek net, merusak karpet, memecahkan kaca) akan dikenakan biaya ganti rugi sesuai dengan kerusakan yang ditimbulkan.</li>
                                    </ul>
                                </section>
                            </div>

                            <div className="mt-12 pt-8 border-t border-gray-100 flex justify-center">
                                <Link
                                    href="/reservation"
                                    className="inline-flex justify-center items-center px-8 py-3 bg-blue-600 text-white font-bold rounded-lg shadow-sm hover:bg-blue-700 transition-colors"
                                >
                                    Saya Setuju, Mulai Booking
                                </Link>
                            </div>
                        </div>
                    </FadeIn>
                </div>
            </main>

            <Footer />
        </div>
    )
}
