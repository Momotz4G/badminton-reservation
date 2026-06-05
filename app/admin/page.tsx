'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils'
import { signOut } from 'next-auth/react'

interface Reservation {
    id: string
    guestName: string | null
    guestPhone: string | null
    date: string
    startTime: string
    endTime: string
    status: string
    totalPrice: number
    court: {
        name: string
    }
    payment: {
        status: string
        invoiceNumber: string
        paidAt: string | null
    } | null
    addOns: Array<{
        quantity: number
        addOn: {
            name: string
            emoji?: string
        }
    }>
}

interface Analytics {
    totalRevenue: number
    totalReservations: number
    confirmedReservations: number
    pendingPayments: number
}

export default function AdminDashboard() {
    const [reservations, setReservations] = useState<Reservation[]>([])
    const [analytics, setAnalytics] = useState<Analytics | null>(null)
    const [filter, setFilter] = useState('all')
    const [loading, setLoading] = useState(true)
    const [currentTime, setCurrentTime] = useState(new Date())
    const [courts, setCourts] = useState<Array<{ id: string; name: string; status: string; guest?: string }>>([])
    const [settings, setSettings] = useState({ courtLayoutCols: 5, courtLayoutRows: 1, exitPosition: 'top' })

    // Live clock
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    useEffect(() => {
        fetchData()
        const interval = setInterval(fetchData, 10000)
        return () => clearInterval(interval)
    }, [])

    const fetchData = async () => {
        try {
            const [reservationsRes, analyticsRes, settingsRes] = await Promise.all([
                fetch('/api/reservations'),
                fetch('/api/admin/analytics?period=today'),
                fetch('/api/settings')
            ])

            const reservationsData = await reservationsRes.json()
            const analyticsData = await analyticsRes.json()
            const settingsData = await settingsRes.json()

            setReservations(reservationsData)
            setAnalytics(analyticsData)
            if (settingsData) setSettings(settingsData)

            // Calculate court status
            const courtsRes = await fetch('/api/courts')
            const courtsData = await courtsRes.json()
            const now = new Date().toTimeString().slice(0, 5)
            const nowTime = new Date()
            const today = `${nowTime.getFullYear()}-${String(nowTime.getMonth() + 1).padStart(2, '0')}-${String(nowTime.getDate()).padStart(2, '0')}`

            const courtStatus = courtsData.map((court: any) => {
                const activeRes = reservationsData.find((r: Reservation) =>
                    r.court.name === court.name &&
                    r.date.startsWith(today) &&
                    (r.status === 'playing' || (r.status === 'confirmed' && r.payment?.status === 'success')) &&
                    r.startTime <= now &&
                    r.endTime > now
                )
                return {
                    id: court.id,
                    name: court.name,
                    status: activeRes ? 'occupied' : 'available',
                    guest: activeRes?.guestName || undefined
                }
            })
            setCourts(courtStatus)
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const filteredReservations = filter === 'all'
        ? reservations
        : reservations.filter(r => r.status === filter)

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-green-100 text-green-700'
            case 'pending': return 'bg-yellow-100 text-yellow-700'
            case 'cancelled': return 'bg-red-100 text-red-700'
            default: return 'bg-gray-100 text-gray-700'
        }
    }



    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            <nav className="bg-gray-900 text-white shadow-lg sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">🏸</span>
                                <h1 className="text-xl font-bold tracking-tight">Admin</h1>
                            </div>
                            <div className="flex gap-4">
                                <Link href="/admin" className="text-white font-medium border-b-2 border-white pb-1">
                                    Dashboard
                                </Link>
                                <Link href="/admin/cashier" className="text-gray-300 hover:text-white transition-colors">
                                    Cashier
                                </Link>
                                <Link href="/admin/inventory" className="text-gray-300 hover:text-white transition-colors">
                                    Inventory
                                </Link>
                                <Link href="/admin/inventory/restock" className="text-gray-300 hover:text-white transition-colors">
                                    Validasi Restock
                                </Link>
                                <Link href="/admin/reports" className="text-gray-300 hover:text-white transition-colors">
                                    Laporan
                                </Link>
                                <Link href="/admin/courts" className="text-gray-300 hover:text-white transition-colors">
                                    Courts
                                </Link>
                                <Link href="/admin/workers" className="text-gray-300 hover:text-white transition-colors">
                                    Workers
                                </Link>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <a href="/" className="text-sm text-gray-300 hover:text-white transition-colors">
                                Lihat Website →
                            </a>
                            <button
                                onClick={() => signOut({ callbackUrl: '/admin/login' })}
                                className="text-sm bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                {/* Live Clock */}
                <div className="bg-gray-900 text-white rounded-xl p-4 mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <span className="text-3xl">🕐</span>
                        <div>
                            <p className="text-gray-400 text-sm">Waktu Server (GMT+7)</p>
                            <p className="text-2xl font-mono font-bold">
                                {currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' })}
                            </p>
                        </div>
                    </div>
                    <p className="text-gray-400">
                        {currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })}
                    </p>
                </div>

                {/* Court Status Grid */}
                {courts.length > 0 && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-6">
                        <div className="p-6 border-b border-gray-100">
                            <h2 className="text-lg font-bold text-gray-800">Status Lapangan</h2>
                        </div>
                        <div className="overflow-x-auto p-6 bg-gray-50/50">
                            <div 
                                className="grid gap-4 w-max min-w-full"
                                style={{
                                    gridTemplateColumns: `repeat(${settings.courtLayoutCols}, minmax(140px, 1fr))`,
                                    gridTemplateRows: `repeat(${settings.courtLayoutRows}, minmax(0, 1fr))`
                                }}
                            >
                                {courts.map((court) => (
                                    <div
                                        key={court.id}
                                        className={`p-4 rounded-xl text-center shadow-sm transition-all ${court.status === 'occupied'
                                            ? 'bg-green-100 border-2 border-green-500'
                                            : 'bg-white border border-gray-200'
                                            }`}
                                    >
                                        <p className="text-3xl mb-2">🏸</p>
                                        <p className="font-bold text-gray-800">{court.name}</p>
                                        <p className={`text-xs mt-1 font-medium ${court.status === 'occupied' ? 'text-green-700' : 'text-gray-500'}`}>
                                            {court.status === 'occupied' ? '🟢 Bermain' : '⚪ Tersedia'}
                                        </p>
                                        {court.guest && (
                                            <p className="text-xs text-gray-700 mt-2 truncate bg-gray-100/50 py-1 px-2 inline-block rounded">{court.guest}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {analytics && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Revenue Today</p>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">
                                        {formatCurrency(analytics.totalRevenue)}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-lg flex items-center justify-center text-2xl">
                                    💰
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Total Booking</p>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">
                                        {analytics.totalReservations}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center text-2xl">
                                    📋
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Confirmed</p>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">
                                        {analytics.confirmedReservations}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-lg flex items-center justify-center text-2xl">
                                    ✅
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Pending</p>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">
                                        {analytics.pendingPayments}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-lg flex items-center justify-center text-2xl">
                                    ⏳
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <h2 className="text-xl font-bold text-gray-900">Recent Reservations</h2>

                        <div className="flex gap-2">
                            {['all', 'confirmed', 'pending'].map((s) => (
                                <button
                                    key={s}
                                    onClick={() => setFilter(s)}
                                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${filter === s
                                        ? 'bg-gray-900 text-white'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    {s}
                                </button>
                            ))}
                            <button
                                onClick={fetchData}
                                className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-sm font-medium transition-colors"
                            >
                                🔄 Refresh
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Invoice</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Schedule</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Items</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 bg-white">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center">
                                            <div className="inline-block w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                                        </td>
                                    </tr>
                                ) : filteredReservations.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                                            No reservations found
                                        </td>
                                    </tr>
                                ) : (
                                    filteredReservations.map((reservation) => (
                                        <tr key={reservation.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="font-mono text-xs font-medium text-gray-500">
                                                    #{reservation.payment?.invoiceNumber || '---'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {reservation.guestName || 'Guest'}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {reservation.guestPhone || '-'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900 font-medium">
                                                    {reservation.court.name}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {formatDate(new Date(reservation.date), 'dd MMM')} • {reservation.startTime}-{reservation.endTime}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-normal max-w-xs">
                                                {reservation.addOns && reservation.addOns.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {reservation.addOns.map((item, idx) => (
                                                            <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                                                                {item.quantity}x {item.addOn.name}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-gray-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-bold text-gray-900">
                                                    {formatCurrency(reservation.totalPrice)}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(reservation.status)} capitalize`}>
                                                    {reservation.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}
