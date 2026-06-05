'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FadeIn from '../components/FadeIn'
import { formatCurrency } from '@/lib/utils'

interface Court {
    id: string
    name: string
    description: string | null
    pricePerHour: number
    image: string | null
}

export default function CourtsPage() {
    const [courts, setCourts] = useState<Court[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchCourts()
    }, [])

    const fetchCourts = async () => {
        try {
            const response = await fetch('/api/courts')
            const data = await response.json()
            setCourts(data)
        } catch (error) {
            console.error('Error fetching courts:', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            <Navbar />

            <main className="pt-16 pb-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <FadeIn delay={0.1}>
                        <div className="mb-12 text-center">
                            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3 tracking-tight">
                                Daftar Lapangan
                            </h1>
                            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                                Lapangan vinyl kualitas internasional standar BWF. Siap untuk pertandingan terbaik Anda.
                            </p>
                        </div>
                    </FadeIn>

                    {loading ? (
                        <FadeIn>
                            <div className="flex justify-center items-center py-20">
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                                    className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full"
                                />
                            </div>
                        </FadeIn>
                    ) : courts.length === 0 ? (
                        <FadeIn>
                            <div className="text-center py-20">
                                <div className="text-6xl mb-4">🏸</div>
                                <p className="text-xl text-gray-500">Tidak ada lapangan yang tersedia</p>
                            </div>
                        </FadeIn>
                    ) : (
                        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <AnimatePresence mode="popLayout">
                                {courts.map((court, index) => (
                                    <motion.div
                                        layout
                                        key={court.id}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.3, delay: index * 0.1 }}
                                        whileHover={{ y: -8 }}
                                        className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden h-full flex flex-col group transition-shadow hover:shadow-xl duration-300"
                                    >
                                        <div className="relative h-52 bg-slate-50 flex items-center justify-center group-hover:bg-slate-100 transition-colors overflow-hidden">
                                            {court.image ? (
                                                <img src={court.image} alt={court.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                            ) : (
                                                <div className="text-slate-300 text-7xl group-hover:scale-110 transition-transform duration-500">🏸</div>
                                            )}
                                        </div>

                                        <div className="p-6 flex-grow flex flex-col justify-between">
                                            <div>
                                                <h3 className="text-xl font-bold text-slate-900 mb-2">
                                                    {court.name}
                                                </h3>
                                                <p className="text-slate-500 text-sm mb-6 line-clamp-2">
                                                    {court.description || 'Lapangan berkualitas untuk pengalaman bermain terbaik'}
                                                </p>
                                            </div>

                                            <div className="flex items-end justify-between pt-4 border-t border-slate-50">
                                                <div>
                                                    <p className="text-xs text-slate-400 mb-1 font-medium uppercase tracking-wider">Harga / Jam</p>
                                                    <p className="text-2xl font-bold text-blue-600">
                                                        {formatCurrency(court.pricePerHour)}
                                                    </p>
                                                </div>
                                                <a
                                                    href={`/reservation?courtId=${court.id}`}
                                                    className="px-6 py-2.5 bg-slate-900 text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors shadow-sm"
                                                >
                                                    Booking
                                                </a>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    )
}
