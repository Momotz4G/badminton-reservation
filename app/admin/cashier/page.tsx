'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { formatCurrency } from '@/lib/utils'

interface Reservation {
    id: string
    bookingCode: string
    guestName: string | null
    guestPhone: string | null
    guestEmail: string | null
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
    } | null
    addOns?: {
        quantity: number
        addOn: {
            name: string
            emoji?: string
            image?: string | null
        }
    }[]
}

export default function CashierPage() {
    const [reservations, setReservations] = useState<Reservation[]>([])
    const [loading, setLoading] = useState(true)
    const [currentTime, setCurrentTime] = useState(new Date())
    const [checkingIn, setCheckingIn] = useState<string | null>(null)

    const [courts, setCourts] = useState<{ id: string; name: string; status: string; guest?: string; time?: string }[]>([])
    const [settings, setSettings] = useState({ courtLayoutCols: 5, courtLayoutRows: 1, exitPosition: 'top', openTime: 6, closeTime: 23 })

    // Offline booking modal
    const [showBookingModal, setShowBookingModal] = useState(false)
    const [selectedCourt, setSelectedCourt] = useState<{ id: string; name: string } | null>(null)
    const [bookingForm, setBookingForm] = useState({
        guestName: '',
        guestPhone: '',
        startTime: '',
        endTime: '',
        paymentMethod: 'cash'
    })
    const [bookingLoading, setBookingLoading] = useState(false)

    // Time filter for court status
    const [filterStartTime, setFilterStartTime] = useState('')
    const [filterEndTime, setFilterEndTime] = useState('')
    const [filteredCourts, setFilteredCourts] = useState<{ id: string; name: string; status: string; guest?: string; time?: string }[] | null>(null)

    // Search reservations
    const [searchQuery, setSearchQuery] = useState('')
    const [showCompleted, setShowCompleted] = useState(false)

    // Live clock (GMT+7)
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date())
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    // Heartbeat
    useEffect(() => {
        const ping = () => fetch('/api/staff/heartbeat', { method: 'POST' }).catch(() => {})
        ping() // Initial ping
        const interval = setInterval(ping, 60000) // Every 1 minute
        return () => clearInterval(interval)
    }, [])

    // Fetch today's reservations
    useEffect(() => {
        fetchReservations()
        const interval = setInterval(fetchReservations, 30000) // Refresh every 30s
        return () => clearInterval(interval)
    }, [])

    // Auto-complete check
    useEffect(() => {
        const checkEnded = setInterval(() => {
            autoCompleteReservations()
        }, 60000) // Check every minute
        return () => clearInterval(checkEnded)
    }, [reservations])

    const fetchReservations = async () => {
        try {
            const [resResponse, courtsResponse, settingsResponse] = await Promise.all([
                fetch('/api/reservations'),
                fetch('/api/courts'),
                fetch('/api/settings')
            ])
            const data = await resResponse.json()
            const courtsData = await courtsResponse.json()
            const settingsData = await settingsResponse.json()
            if (settingsData) setSettings(settingsData)

            // Filter today's reservations only
            const nowTime = new Date()
            const today = `${nowTime.getFullYear()}-${String(nowTime.getMonth() + 1).padStart(2, '0')}-${String(nowTime.getDate()).padStart(2, '0')}`
            const todayReservations = data.filter((r: Reservation) =>
                r.date.startsWith(today) && r.payment?.status === 'success'
            )

            // Sort by startTime
            todayReservations.sort((a: Reservation, b: Reservation) =>
                a.startTime.localeCompare(b.startTime)
            )

            setReservations(todayReservations)

            // Calculate court status
            const now = currentTime.toTimeString().slice(0, 5)
            const courtStatus = courtsData.map((court: any) => {
                const activeRes = todayReservations.find((r: Reservation) =>
                    r.court.name === court.name &&
                    r.startTime <= now &&
                    r.endTime > now &&
                    (r.status === 'playing' || r.status === 'confirmed')
                )
                return {
                    id: court.id,
                    name: court.name,
                    status: activeRes ? 'occupied' : 'available',
                    guest: activeRes?.guestName || undefined,
                    time: activeRes ? `${activeRes.startTime} - ${activeRes.endTime}` : undefined
                }
            })
            setCourts(courtStatus)
        } catch (error) {
            console.error('Error fetching reservations:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleOfflineBooking = async () => {
        if (!selectedCourt || !bookingForm.guestName || !bookingForm.startTime || !bookingForm.endTime) {
            alert('Lengkapi semua data!')
            return
        }

        setBookingLoading(true)
        try {
            // Create reservation with immediate payment success (offline = already paid)
            const response = await fetch('/api/reservations/offline', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    courtId: selectedCourt.id,
                    guestName: bookingForm.guestName,
                    guestPhone: bookingForm.guestPhone || '-',
                    date: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`,
                    startTime: bookingForm.startTime,
                    endTime: bookingForm.endTime,
                    paymentMethod: bookingForm.paymentMethod
                })
            })

            if (response.ok) {
                setShowBookingModal(false)
                setBookingForm({ guestName: '', guestPhone: '', startTime: '', endTime: '', paymentMethod: 'cash' })
                setSelectedCourt(null)
                fetchReservations()
            } else {
                const err = await response.json()
                alert(err.error || 'Gagal membuat reservasi')
            }
        } catch (error) {
            console.error('Error creating offline booking:', error)
            alert('Terjadi kesalahan')
        } finally {
            setBookingLoading(false)
        }
    }

    const handleTimeFilter = async () => {
        if (!filterStartTime || !filterEndTime) {
            setFilteredCourts(null)
            return
        }

        try {
            const [resResponse, courtsResponse] = await Promise.all([
                fetch('/api/reservations'),
                fetch('/api/courts')
            ])
            const data = await resResponse.json()
            const courtsData = await courtsResponse.json()

            const nowTime = new Date()
            const today = `${nowTime.getFullYear()}-${String(nowTime.getMonth() + 1).padStart(2, '0')}-${String(nowTime.getDate()).padStart(2, '0')}`
            const todayReservations = data.filter((r: Reservation) =>
                r.date.startsWith(today) && r.payment?.status === 'success'
            )

            // Filter time range
            const filterStartMin = parseInt(filterStartTime.split(':')[0]) * 60
            const filterEndMin = parseInt(filterEndTime.split(':')[0]) * 60

            const courtStatus = courtsData.map((court: any) => {
                const overlappingRes = todayReservations.find((r: Reservation) => {
                    if (r.court.name !== court.name) return false
                    const resStartMin = parseInt(r.startTime.split(':')[0]) * 60
                    const resEndMin = parseInt(r.endTime.split(':')[0]) * 60
                    // Check overlap
                    return Math.max(filterStartMin, resStartMin) < Math.min(filterEndMin, resEndMin)
                })
                return {
                    id: court.id,
                    name: court.name,
                    status: overlappingRes ? 'occupied' : 'available',
                    guest: overlappingRes?.guestName || undefined,
                    time: overlappingRes ? `${overlappingRes.startTime} - ${overlappingRes.endTime}` : undefined
                }
            })
            setFilteredCourts(courtStatus)
        } catch (error) {
            console.error('Error filtering courts:', error)
        }
    }

    const resetFilter = () => {
        setFilterStartTime('')
        setFilterEndTime('')
        setFilteredCourts(null)
    }

    const autoCompleteReservations = async () => {
        const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()

        for (const res of reservations) {
            const [startHour, startMin] = res.startTime.split(':').map(Number)
            const [endHour, endMin] = res.endTime.split(':').map(Number)
            const startMinutes = startHour * 60 + startMin
            const endMinutes = endHour * 60 + endMin

            // Auto-start: 5 minutes after start time, change "confirmed" to "playing"
            if (res.status === 'confirmed' && nowMinutes >= startMinutes + 5 && nowMinutes < endMinutes) {
                await fetch(`/api/reservations/${res.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'playing' })
                })
            }

            // Auto-complete: 5 minutes after end time, change "playing" to "completed"
            if (res.status === 'playing' && nowMinutes >= endMinutes + 5) {
                await fetch(`/api/reservations/${res.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'completed' })
                })
            }
        }

        fetchReservations()
    }

    const handleCheckIn = async (reservationId: string) => {
        setCheckingIn(reservationId)
        try {
            const response = await fetch('/api/reservations/checkin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reservationId })
            })

            if (response.ok) {
                fetchReservations()
            }
        } catch (error) {
            console.error('Check-in error:', error)
        } finally {
            setCheckingIn(null)
        }
    }

    const handleCompleteShopOrder = async (reservationId: string) => {
        try {
            const response = await fetch(`/api/reservations/${reservationId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'completed' })
            })
            if (response.ok) {
                fetchReservations()
            }
        } catch (error) {
            console.error('Error completing shop order:', error)
        }
    }

    const getStatusBadge = (reservation: Reservation) => {
        const now = currentTime.toTimeString().slice(0, 5)
        const isShopOrder = reservation.bookingCode?.startsWith('SHOP-')

        if (reservation.status === 'completed' || (!isShopOrder && reservation.endTime < now)) {
            return <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium">✅ Selesai</span>
        }
        if (isShopOrder && reservation.status !== 'completed') {
            return <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">🛍️ Pesanan Toko</span>
        }
        if (reservation.status === 'playing') {
            return <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium animate-pulse">🏸 Sedang Main</span>
        }
        return <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">⏳ Menunggu</span>
    }

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta'
        })
    }

    const formatDateFull = (date: Date) => {
        return date.toLocaleDateString('id-ID', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'Asia/Jakarta'
        })
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white">
            {/* Header with Clock */}
            <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-4">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2 sm:gap-6">
                            <div className="flex items-center gap-1 sm:gap-2">
                                <span className="text-lg sm:text-2xl">🏸</span>
                                <h1 className="text-base sm:text-xl font-bold">Cashier</h1>
                            </div>
                            <nav className="flex gap-2 sm:gap-4 text-xs sm:text-sm">
                                <Link href="/admin" className="text-gray-400 hover:text-white">Dashboard</Link>
                                <Link href="/admin/cashier" className="text-white border-b sm:border-b-2 border-blue-500 sm:pb-1">Cashier</Link>
                                <Link href="/admin/cashier/restock" className="text-gray-400 hover:text-white">Restock</Link>
                                <Link href="/admin/inventory" className="text-gray-400 hover:text-white">Inventory</Link>
                                <Link href="/admin/reports" className="text-gray-400 hover:text-white">Laporan</Link>
                                <Link href="/admin/courts" className="text-gray-400 hover:text-white">Courts</Link>
                                <Link href="/admin/workers" className="text-gray-400 hover:text-white">Workers</Link>
                            </nav>
                        </div>
                        <button
                            onClick={async () => {
                                await fetch('/api/staff/logout', { method: 'POST' }).catch(() => {})
                                signOut({ callbackUrl: '/admin/login' })
                            }}
                            className="text-xs sm:text-sm bg-red-600 hover:bg-red-500 px-2 sm:px-3 py-1 sm:py-1.5 rounded sm:rounded-lg whitespace-nowrap"
                        >
                            End Shift & Logout
                        </button>
                    </div>
                </div>
            </header>

            {/* Live Clock */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 py-6">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-blue-200 text-sm mb-1">{formatDateFull(currentTime)}</p>
                    <p className="text-5xl font-bold font-mono tracking-wider">{formatTime(currentTime)}</p>
                    <p className="text-blue-200 text-xs mt-1">GMT+7 (WIB)</p>
                </div>
            </div>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 py-6">
                {/* Court Status Grid */}
                <div className="mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                        <h2 className="text-lg font-bold">Status Lapangan</h2>

                        {/* Time Filter */}
                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                value={filterStartTime}
                                onChange={(e) => setFilterStartTime(e.target.value)}
                                className="bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5"
                            >
                                <option value="">Dari...</option>
                                {Array.from({ length: settings.closeTime - settings.openTime + 1 }, (_, i) => i + settings.openTime).map(hour => (
                                    <option key={hour} value={`${hour.toString().padStart(2, '0')}:00`}>
                                        {hour.toString().padStart(2, '0')}:00
                                    </option>
                                ))}
                            </select>
                            <span className="text-gray-400">-</span>
                            <select
                                value={filterEndTime}
                                onChange={(e) => setFilterEndTime(e.target.value)}
                                className="bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5"
                            >
                                <option value="">Sampai...</option>
                                {Array.from({ length: settings.closeTime - settings.openTime + 1 }, (_, i) => i + settings.openTime).map(hour => (
                                    <option key={hour} value={`${hour.toString().padStart(2, '0')}:00`}>
                                        {hour.toString().padStart(2, '0')}:00
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={handleTimeFilter}
                                className="bg-blue-600 hover:bg-blue-500 text-sm px-3 py-1.5 rounded-lg"
                            >
                                Cek
                            </button>
                            {filteredCourts && (
                                <button
                                    onClick={resetFilter}
                                    className="bg-gray-600 hover:bg-gray-500 text-sm px-3 py-1.5 rounded-lg"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                    </div>

                    {filteredCourts && (
                        <p className="text-blue-400 text-sm mb-3">
                            📌 Menampilkan status untuk jam {filterStartTime} - {filterEndTime}
                        </p>
                    )}

                    <div className="overflow-x-auto pb-4">
                        <div 
                            className="grid gap-3 w-max min-w-full"
                            style={{
                                gridTemplateColumns: `repeat(${settings.courtLayoutCols}, minmax(130px, 1fr))`,
                                gridTemplateRows: `repeat(${settings.courtLayoutRows}, minmax(0, 1fr))`
                            }}
                        >
                            {(filteredCourts || courts).map((court) => (
                                <div
                                    key={court.id}
                                    onClick={() => {
                                        if (court.status === 'available') {
                                            setSelectedCourt({ id: court.id, name: court.name })
                                            if (filteredCourts && filterStartTime && filterEndTime) {
                                                setBookingForm({ ...bookingForm, startTime: filterStartTime, endTime: filterEndTime })
                                            }
                                            setShowBookingModal(true)
                                        }
                                    }}
                                    className={`p-4 rounded-xl text-center cursor-pointer transition-all ${court.status === 'occupied'
                                        ? filteredCourts 
                                            ? 'bg-yellow-900/30 border-2 border-yellow-500/50' 
                                            : 'bg-green-900/50 border-2 border-green-500'
                                        : 'bg-gray-800 border-2 border-gray-700 hover:border-blue-500'
                                        }`}
                                >
                                    <p className="text-2xl mb-2">🏸</p>
                                    <p className="font-bold text-sm">{court.name}</p>
                                    {court.status === 'occupied' ? (
                                        <>
                                            <p className={`${filteredCourts ? 'text-yellow-400' : 'text-green-400'} text-xs mt-1 font-bold`}>
                                                {filteredCourts ? '● Terpesan' : '● Bermain'}
                                            </p>
                                            <p className="text-gray-400 text-[10px] truncate max-w-[100px] mx-auto mt-0.5">{court.guest}</p>
                                            {court.time && <p className="text-gray-500 text-[10px] font-mono mt-0.5 bg-gray-900/50 rounded px-1">{court.time}</p>}
                                        </>
                                    ) : (
                                        <p className="text-gray-400 text-xs mt-1">○ Tersedia</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                    <p className="text-gray-500 text-xs mt-4">💡 Klik lapangan yang tersedia untuk booking offline</p>
                </div>

                {/* Reservations List */}
                {(() => {
                    const now = currentTime.toTimeString().slice(0, 5)
                    const activeCount = reservations.filter(r => {
                        const isShopOrder = r.bookingCode?.startsWith('SHOP-')
                        return isShopOrder ? r.status !== 'completed' : (r.endTime > now && r.status !== 'completed')
                    }).length
                    const completedCount = reservations.filter(r => {
                        const isShopOrder = r.bookingCode?.startsWith('SHOP-')
                        return isShopOrder ? r.status === 'completed' : (r.endTime <= now || r.status === 'completed')
                    }).length

                    return (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                            <div className="flex items-center gap-3">
                                <h2 className="text-xl font-bold">Reservasi Hari Ini ({activeCount})</h2>
                                <button
                                    onClick={() => setShowCompleted(!showCompleted)}
                                    className={`text-xs px-3 py-1 rounded-lg ${showCompleted ? 'bg-gray-600' : 'bg-gray-700 hover:bg-gray-600'}`}
                                >
                                    {showCompleted ? '✓ Sembunyikan Selesai' : `Lihat Selesai (${completedCount})`}
                                </button>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari kode/nama/HP/email..."
                                    className="bg-gray-700 text-white text-sm rounded-lg px-4 py-2 w-48"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        className="bg-gray-600 hover:bg-gray-500 text-sm px-3 py-2 rounded-lg"
                                    >
                                        Reset
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })()}

                {(() => {
                    const now = currentTime.toTimeString().slice(0, 5)

                    const filtered = reservations.filter(r => {
                        // Check if reservation is finished (either status or time)
                        const isShopOrder = r.bookingCode?.startsWith('SHOP-')
                        const isEnded = isShopOrder ? r.status === 'completed' : (r.endTime <= now || r.status === 'completed')

                        // Filter by status - only show one type at a time
                        if (showCompleted && !isEnded) return false
                        if (!showCompleted && isEnded) return false

                        // Filter by search
                        if (!searchQuery) return true
                        const q = searchQuery.toLowerCase()
                        return (
                            r.bookingCode?.toLowerCase().includes(q) ||
                            r.guestName?.toLowerCase().includes(q) ||
                            r.guestPhone?.toLowerCase().includes(q) ||
                            r.guestEmail?.toLowerCase().includes(q)
                        )
                    })

                    if (filtered.length === 0) {
                        return (
                            <div className="bg-gray-800 rounded-xl p-12 text-center">
                                <p className="text-4xl mb-4">📭</p>
                                <p className="text-gray-400">{searchQuery ? 'Tidak ditemukan' : 'Tidak ada reservasi hari ini'}</p>
                            </div>
                        )
                    }

                    return (
                        <div className="grid gap-3">
                            {filtered.map((reservation) => {
                                const now = currentTime.toTimeString().slice(0, 5)
                                const isShopOrder = reservation.bookingCode?.startsWith('SHOP-')
                                const isEnded = isShopOrder ? reservation.status === 'completed' : (reservation.endTime <= now)
                                const isPlaying = reservation.status === 'playing'
                                const canCheckIn = reservation.payment?.status === 'success' &&
                                    !isPlaying &&
                                    !isEnded &&
                                    reservation.status !== 'completed'

                                return (
                                    <div
                                        key={reservation.id}
                                        className={`bg-gray-800 rounded-xl p-4 border-l-4 ${isEnded || reservation.status === 'completed' ? 'border-gray-600 opacity-60' :
                                            isPlaying ? 'border-green-500' : 'border-yellow-500'
                                            }`}
                                    >
                                        {/* Mobile-friendly stacked layout */}
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                {!isShopOrder && (
                                                    <span className="text-lg font-bold text-blue-400">{reservation.court.name}</span>
                                                )}
                                                {reservation.bookingCode && (
                                                    <span className="bg-gray-700 text-gray-300 text-xs px-2 py-0.5 rounded font-mono">
                                                        {reservation.bookingCode}
                                                    </span>
                                                )}
                                            </div>
                                            {getStatusBadge(reservation)}
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <div className="flex-1 min-w-0">
                                                <p className="font-semibold truncate">{reservation.guestName}</p>
                                                <p className="text-gray-400 text-xs">{reservation.guestPhone}</p>
                                                <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                                                    {!isShopOrder && (
                                                        <span className="bg-gray-700 px-2 py-1 rounded">
                                                            🕐 {reservation.startTime} - {reservation.endTime}
                                                        </span>
                                                    )}
                                                    <span className="text-green-400 font-semibold">
                                                        {formatCurrency(reservation.totalPrice)}
                                                    </span>
                                                </div>
                                                {/* Add-ons */}
                                                {reservation.addOns && reservation.addOns.length > 0 && (
                                                    <div className="mt-2 flex flex-wrap gap-1">
                                                        {reservation.addOns.map((item, idx) => (
                                                            <span key={idx} className="bg-purple-900/50 text-purple-300 text-xs px-2 py-0.5 rounded">
                                                                {item.addOn.image ? (
                                                                    <div className="w-4 h-4 rounded overflow-hidden inline-block align-middle mr-1">
                                                                        <img src={item.addOn.image} alt="" className="w-full h-full object-cover" />
                                                                    </div>
                                                                ) : item.addOn.emoji ? (
                                                                    `${item.addOn.emoji} `
                                                                ) : null}
                                                                {item.addOn.name} x{item.quantity}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="ml-3 flex-shrink-0 text-right">
                                                {isShopOrder ? (
                                                    !isEnded && reservation.payment?.status === 'success' && (
                                                        <button
                                                            onClick={() => handleCompleteShopOrder(reservation.id)}
                                                            className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg font-bold text-sm transition-all"
                                                        >
                                                            DIAMBIL
                                                        </button>
                                                    )
                                                ) : (
                                                    <>
                                                        {canCheckIn && (
                                                            <button
                                                                onClick={() => handleCheckIn(reservation.id)}
                                                                disabled={checkingIn === reservation.id}
                                                                className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold text-sm transition-all disabled:opacity-50"
                                                            >
                                                                {checkingIn === reservation.id ? '...' : 'CHECK IN'}
                                                            </button>
                                                        )}
                                                        {isPlaying && !isEnded && (() => {
                                                            const [endHour, endMin] = reservation.endTime.split(':').map(Number)
                                                            const endMinutes = endHour * 60 + endMin
                                                            const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
                                                            const timeLeft = endMinutes - nowMinutes
                                                            const hoursLeft = Math.floor(timeLeft / 60)
                                                            const minsLeft = timeLeft % 60
                                                            const timeLeftStr = hoursLeft > 0 ? `${hoursLeft}j ${minsLeft}m` : `${minsLeft} menit`

                                                            return (
                                                                <div className="text-xs">
                                                                    <p className="text-green-400 font-bold">🏸 BERMAIN</p>
                                                                    <p className="text-yellow-400 font-semibold">Habis dalam {timeLeftStr}</p>
                                                                </div>
                                                            )
                                                        })()}
                                                        {!isPlaying && !isEnded && reservation.status !== 'completed' && (() => {
                                                            const [startHour, startMin] = reservation.startTime.split(':').map(Number)
                                                            const startMinutes = startHour * 60 + startMin
                                                            const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
                                                            const timeUntil = startMinutes - nowMinutes

                                                            if (timeUntil > 0 && !canCheckIn) {
                                                                const hoursUntil = Math.floor(timeUntil / 60)
                                                                const minsUntil = timeUntil % 60
                                                                const timeStr = hoursUntil > 0 ? `${hoursUntil}j ${minsUntil}m` : `${minsUntil}m`
                                                                return (
                                                                    <p className="text-gray-400 text-xs">mulai {timeStr}</p>
                                                                )
                                                            }
                                                            return null
                                                        })()}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )
                })()
                }
            </main>

            {/* Offline Booking Modal */}
            {showBookingModal && selectedCourt && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Booking Offline - {selectedCourt.name}</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Nama Tamu *</label>
                                <input
                                    type="text"
                                    value={bookingForm.guestName}
                                    onChange={(e) => setBookingForm({ ...bookingForm, guestName: e.target.value })}
                                    className="w-full bg-gray-700 rounded-lg px-4 py-2 text-white"
                                    placeholder="Nama lengkap"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">No. HP</label>
                                <input
                                    type="text"
                                    value={bookingForm.guestPhone}
                                    onChange={(e) => setBookingForm({ ...bookingForm, guestPhone: e.target.value })}
                                    className="w-full bg-gray-700 rounded-lg px-4 py-2 text-white"
                                    placeholder="08xxxxxxxxxx"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Jam Mulai *</label>
                                    <select
                                        value={bookingForm.startTime}
                                        onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                                        className="w-full bg-gray-700 rounded-lg px-4 py-2 text-white"
                                    >
                                        <option value="">Pilih...</option>
                                        {Array.from({ length: settings.closeTime - settings.openTime + 1 }, (_, i) => i + settings.openTime).map(hour => {
                                            const time = `${hour.toString().padStart(2, '0')}:00`
                                            const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
                                            const slotMinutes = hour * 60
                                            const isPast = slotMinutes <= nowMinutes
                                            return (
                                                <option key={time} value={time} disabled={isPast}>
                                                    {time}
                                                </option>
                                            )
                                        })}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Jam Selesai *</label>
                                    <select
                                        value={bookingForm.endTime}
                                        onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
                                        className="w-full bg-gray-700 rounded-lg px-4 py-2 text-white"
                                    >
                                        <option value="">Pilih...</option>
                                        {Array.from({ length: settings.closeTime - settings.openTime + 1 }, (_, i) => i + settings.openTime).map(hour => {
                                            const time = `${hour.toString().padStart(2, '0')}:00`
                                            const nowMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
                                            const slotMinutes = hour * 60
                                            const isPast = slotMinutes <= nowMinutes
                                            return (
                                                <option key={time} value={time} disabled={isPast}>
                                                    {time}
                                                </option>
                                            )
                                        })}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Metode Pembayaran *</label>
                                <select
                                    value={bookingForm.paymentMethod}
                                    onChange={(e) => setBookingForm({ ...bookingForm, paymentMethod: e.target.value })}
                                    className="w-full bg-gray-700 rounded-lg px-4 py-2 text-white"
                                >
                                    <option value="cash">Tunai (Cash)</option>
                                    <option value="qris">QRIS / E-Wallet</option>
                                    <option value="transfer">Transfer Bank</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowBookingModal(false)
                                    setSelectedCourt(null)
                                    setBookingForm({ guestName: '', guestPhone: '', startTime: '', endTime: '', paymentMethod: 'cash' })
                                }}
                                className="flex-1 bg-gray-600 hover:bg-gray-500 py-3 rounded-lg font-semibold"
                            >
                                Batal
                            </button>
                            <button
                                onClick={handleOfflineBooking}
                                disabled={bookingLoading}
                                className="flex-1 bg-green-600 hover:bg-green-500 py-3 rounded-lg font-semibold disabled:opacity-50"
                            >
                                {bookingLoading ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
