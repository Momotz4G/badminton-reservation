'use client'

import { useState } from 'react'
import { formatCurrency } from '@/lib/utils'
import { QRCodeSVG } from 'qrcode.react'
import { motion } from 'framer-motion'
import Link from 'next/link'

export default function CheckBookingPage() {
    const [searchType, setSearchType] = useState<'code' | 'phone'>('code')
    const [searchValue, setSearchValue] = useState('')
    const [loading, setLoading] = useState(false)
    const [reservations, setReservations] = useState<any[]>([])
    const [searched, setSearched] = useState(false)

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!searchValue.trim()) return

        setLoading(true)
        try {
            const queryParam = searchType === 'code' ? `bookingCode=${searchValue}` : `phone=${searchValue}`
            const res = await fetch(`/api/reservations?${queryParam}`)
            const data = await res.json()
            setReservations(Array.isArray(data) ? data : [])
            setSearched(true)
        } catch (error) {
            console.error('Error fetching reservations:', error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
            case 'confirmed': return 'bg-green-100 text-green-800 border-green-200'
            case 'playing': return 'bg-blue-100 text-blue-800 border-blue-200'
            case 'completed': return 'bg-gray-100 text-gray-800 border-gray-200'
            default: return 'bg-gray-100 text-gray-800 border-gray-200'
        }
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            {/* Minimal Header */}
            <nav className="bg-gray-900 text-white shadow-lg">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                        <span className="text-2xl">🏸</span>
                        <h1 className="text-xl font-bold tracking-tight">Arena</h1>
                    </Link>
                    <Link href="/" className="text-sm text-gray-300 hover:text-white transition-colors">
                        ← Back to Home
                    </Link>
                </div>
            </nav>

            <main className="flex-grow max-w-4xl mx-auto px-4 py-12 w-full">
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-extrabold text-gray-900 mb-4">Check Your Booking</h1>
                    <p className="text-gray-500">Enter your booking code or phone number to view your digital ticket.</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-12">
                    <div className="p-6 md:p-8">
                        <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
                            <div className="flex flex-col sm:flex-row gap-4">
                                <select
                                    value={searchType}
                                    onChange={(e) => setSearchType(e.target.value as 'code' | 'phone')}
                                    className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 sm:w-48"
                                >
                                    <option value="code">Booking Code</option>
                                    <option value="phone">Phone Number</option>
                                </select>
                                <div className="flex-grow relative">
                                    <input
                                        type="text"
                                        required
                                        placeholder={searchType === 'code' ? 'e.g. XJ9QPLA' : 'e.g. 08123456789'}
                                        value={searchValue}
                                        onChange={(e) => searchType === 'code' ? setSearchValue(e.target.value.toUpperCase()) : setSearchValue(e.target.value)}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="absolute right-2 top-2 bottom-2 bg-blue-600 text-white px-6 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                                    >
                                        {loading ? 'Searching...' : 'Search'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>

                {searched && (
                    <div className="space-y-6">
                        {reservations.length === 0 ? (
                            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
                                <span className="text-4xl mb-4 block">🔍</span>
                                <h3 className="text-lg font-medium text-gray-900 mb-1">No bookings found</h3>
                                <p className="text-gray-500">We couldn't find any reservations matching that {searchType === 'code' ? 'code' : 'phone number'}.</p>
                            </div>
                        ) : (
                            reservations.map((reservation) => {
                                const isShopOrder = reservation.bookingCode?.startsWith('SHOP-')
                                
                                return (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    key={reservation.id}
                                    className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden"
                                >
                                    <div className="flex flex-col md:flex-row">
                                        {/* Ticket Info */}
                                        <div className="flex-grow p-6 md:p-8 md:pr-12">
                                            <div className="flex justify-between items-start mb-6">
                                                <div>
                                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border mb-3 ${getStatusColor(reservation.status)}`}>
                                                        {reservation.status}
                                                    </span>
                                                    <h2 className="text-2xl font-bold text-gray-900">{isShopOrder ? 'Pesanan Toko' : reservation.court.name}</h2>
                                                    <p className="text-gray-500 font-medium">{new Date(reservation.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                                </div>
                                                <div className="text-right hidden md:block">
                                                    <p className="text-sm text-gray-500 font-medium">Booking Code</p>
                                                    <p className="text-2xl font-mono font-bold text-gray-900">{reservation.bookingCode || 'N/A'}</p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-6 py-6 border-y border-gray-100 border-dashed">
                                                {!isShopOrder && (
                                                    <div>
                                                        <p className="text-sm text-gray-500 mb-1">Time Slot</p>
                                                        <p className="font-bold text-gray-900">{reservation.startTime} - {reservation.endTime}</p>
                                                    </div>
                                                )}
                                                <div className={isShopOrder ? "col-span-2" : ""}>
                                                    <p className="text-sm text-gray-500 mb-1">Guest Name</p>
                                                    <p className="font-bold text-gray-900">{reservation.guestName}</p>
                                                </div>
                                            </div>

                                            {reservation.addOns && reservation.addOns.length > 0 && (
                                                <div className="py-6 border-b border-gray-100 border-dashed">
                                                    <p className="text-sm text-gray-500 mb-3">Add-ons</p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {reservation.addOns.map((item: any, idx: number) => (
                                                            <div key={idx} className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-700">
                                                                {item.addOn.image ? (
                                                                    <img src={item.addOn.image} className="w-5 h-5 rounded object-cover" alt="" />
                                                                ) : item.addOn.emoji ? (
                                                                    <span>{item.addOn.emoji}</span>
                                                                ) : null}
                                                                <span>{item.addOn.name}</span>
                                                                <span className="text-gray-400">x{item.quantity}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="mt-6 flex justify-between items-end">
                                                <div>
                                                    <p className="text-sm text-gray-500 mb-1">Total Amount</p>
                                                    <p className="text-2xl font-bold text-blue-600">{formatCurrency(reservation.totalPrice)}</p>
                                                </div>
                                                {reservation.status === 'pending' && reservation.payment?.checkoutUrl && (
                                                    <a
                                                        href={reservation.payment.checkoutUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-all hover:-translate-y-0.5"
                                                    >
                                                        Pay Now
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        {/* QR Code Section (Ticket Stub) */}
                                        <div className="md:w-72 bg-gradient-to-br from-gray-900 to-gray-800 text-white p-6 md:p-8 flex flex-col items-center justify-center relative">
                                            {/* Serrated edge effect */}
                                            <div className="absolute left-0 top-0 bottom-0 w-4 hidden md:flex flex-col justify-between -translate-x-2">
                                                {Array.from({ length: 12 }).map((_, i) => (
                                                    <div key={i} className="w-4 h-4 bg-gray-50 rounded-full"></div>
                                                ))}
                                            </div>
                                            <div className="absolute top-0 left-0 right-0 h-4 flex md:hidden justify-between -translate-y-2">
                                                {Array.from({ length: 12 }).map((_, i) => (
                                                    <div key={i} className="w-4 h-4 bg-gray-50 rounded-full"></div>
                                                ))}
                                            </div>

                                            <div className="text-center md:hidden mb-6">
                                                <p className="text-sm text-gray-400 font-medium">Booking Code</p>
                                                <p className="text-2xl font-mono font-bold text-white">{reservation.bookingCode || 'N/A'}</p>
                                            </div>

                                            {reservation.bookingCode ? (
                                                <div className="bg-white p-4 rounded-xl shadow-lg mb-4">
                                                    <QRCodeSVG value={reservation.bookingCode} size={150} level="M" />
                                                </div>
                                            ) : (
                                                <div className="w-[182px] h-[182px] bg-gray-800 rounded-xl mb-4 flex items-center justify-center border border-gray-700">
                                                    <span className="text-gray-500">No QR</span>
                                                </div>
                                            )}
                                            
                                            <p className="text-center text-sm text-gray-300">
                                                {isShopOrder ? 'Tunjukkan QR ini ke kasir untuk mengambil pesanan.' : 'Show this QR code at the front desk to check in.'}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                                )
                            })
                        )}
                    </div>
                )}
            </main>
        </div>
    )
}
