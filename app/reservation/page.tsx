'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import FadeIn from '../components/FadeIn'
import { formatCurrency, generateTimeSlots, calculateDuration } from '@/lib/utils'
import { validateIndonesianPhone } from '@/lib/validation'
import { Utensils, Cookie, Coffee, Moon, Car, Bike, Bath, ShowerHead, Shirt, Wifi, CheckCircle } from 'lucide-react'

const IconByName = ({ name, className }: { name: string, className?: string }) => {
    const icons = { Utensils, Cookie, Coffee, Moon, Car, Bike, Bath, ShowerHead, Shirt, Wifi, CheckCircle };
    const Icon = icons[name as keyof typeof icons] || CheckCircle;
    return <Icon className={className} />;
}

interface Court {
    id: string
    name: string
    pricePerHour: number
    weekendPricePerHour: number | null
}

interface SpecialDate {
    id: string
    date: string
    priceOverride: number | null
    isClosed: boolean
    note: string | null
}

interface AddOn {
    id: string
    name: string
    price: number
    unit: string
    stock: number
    emoji?: string
    image?: string | null
    isFastCheckout: boolean
    category: string
}

function ReservationContent() {
    const searchParams = useSearchParams()

    // Data State
    const [courts, setCourts] = useState<Court[]>([])
    const [addOns, setAddOns] = useState<AddOn[]>([])

    // Selection State
    const [selectedCourtId, setSelectedCourtId] = useState(searchParams.get('courtId') || '')
    const [selectedDate, setSelectedDate] = useState('')
    const [startTime, setStartTime] = useState('')
    const [endTime, setEndTime] = useState('')
    const [addOnSelection, setAddOnSelection] = useState<Record<string, number>>({})
    const [isAddonsModalOpen, setIsAddonsModalOpen] = useState(false)
    const [addonsModalTab, setAddonsModalTab] = useState<'rental' | 'sale'>('rental')

    // Metadata State
    const [guestName, setGuestName] = useState('')
    const [guestPhone, setGuestPhone] = useState('')
    const [guestEmail, setGuestEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [bookedSlots, setBookedSlots] = useState<any[]>([])
    const [dailyBookings, setDailyBookings] = useState<Record<string, { start: string; end: string }[]>>({})
    const [currentTime, setCurrentTime] = useState(new Date())
    const [settings, setSettings] = useState<any>({ courtLayoutCols: 5, courtLayoutRows: 1, exitPosition: 'top', openTime: 6, closeTime: 23, facilities: '[]' })
    const [parsedFacilities, setParsedFacilities] = useState<any[]>([])
    const [specialDates, setSpecialDates] = useState<SpecialDate[]>([])

    const isDateClosed = (dateString: string) => {
        if (!dateString) return false;
        const special = specialDates.find(sd => sd.date === dateString)
        return special?.isClosed || false;
    }

    const getCourtPrice = (court: Court, dateString: string) => {
        if (!dateString) return court.pricePerHour;
        
        const dateObj = new Date(dateString)
        const day = dateObj.getDay()
        const isWeekend = day === 0 || day === 6

        const special = specialDates.find(sd => sd.date === dateString)
        if (special) {
            if (special.isClosed) return 0;
            if (special.priceOverride !== null) return special.priceOverride;
            // If it's a special date but no override is provided, treat it like a weekend
            if (court.weekendPricePerHour !== null) {
                return court.weekendPricePerHour;
            }
        }

        // Normal Weekend check
        if (isWeekend) {
            if (court.weekendPricePerHour !== null) {
                return court.weekendPricePerHour;
            }
        }

        return court.pricePerHour;
    }

    // Live time update every 20 seconds (for graying out past time slots)
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date())
        }, 20000)
        return () => clearInterval(timer)
    }, [])

    // Load Initial Data
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch Courts
                const courtsRes = await fetch('/api/courts')
                if (!courtsRes.ok) {
                    const text = await courtsRes.text()
                    console.error('Courts API Error:', text)
                    throw new Error(`Failed to fetch courts: ${courtsRes.status}`)
                }
                const courtsData = await courtsRes.json()
                setCourts(courtsData)

                // Fetch Add-ons
                const addonsRes = await fetch('/api/addons')
                if (!addonsRes.ok) throw new Error('Failed to fetch add-ons')
                const addonsData = await addonsRes.json()
                setAddOns(addonsData)

                // Fetch Settings
                const settingsRes = await fetch('/api/settings')
                if (settingsRes.ok) {
                    const settingsData = await settingsRes.json()
                    if (settingsData) {
                        setSettings(settingsData)
                        if (settingsData.facilities) {
                            try {
                                setParsedFacilities(JSON.parse(settingsData.facilities))
                            } catch (e) {
                                console.error("Failed to parse facilities", e)
                            }
                        }
                    }
                }

                // Fetch Special Dates
                const specialDatesRes = await fetch('/api/admin/special-dates')
                if (specialDatesRes.ok) {
                    setSpecialDates(await specialDatesRes.json())
                }

            } catch (e: any) {
                console.error("Failed to load data details:", e)
            }
        }
        fetchData()
    }, [])

    // Check Availability (Fetch ALL bookings for selected date)
    useEffect(() => {
        if (selectedDate) {
            fetchDailyBookings()
        }
    }, [selectedDate])

    // Refetch add-ons with time-based availability when time slot changes
    useEffect(() => {
        if (selectedDate && startTime && endTime) {
            fetchAddOnsForTimeSlot()
        }
    }, [selectedDate, startTime, endTime])

    const fetchAddOnsForTimeSlot = async () => {
        try {
            const response = await fetch(`/api/addons?date=${selectedDate}&startTime=${startTime}&endTime=${endTime}`)
            const data = await response.json()
            // Use availableStock instead of stock when available
            const addonsWithStock = data.map((a: any) => ({
                ...a,
                stock: a.availableStock !== undefined ? a.availableStock : a.stock
            }))
            setAddOns(addonsWithStock)
        } catch (error) {
            console.error('Error fetching time-based addons:', error)
        }
    }

    const fetchDailyBookings = async () => {
        try {
            const response = await fetch(`/api/availability?date=${selectedDate}`)
            const data = await response.json()
            setDailyBookings(data.bookings || {})
        } catch (error) {
            console.error('Error checking availability:', error)
        }
    }

    // Helper: Check if court is booked at selected time
    const isCourtOccupied = (courtId: string) => {
        if (!startTime || !endTime) return false
        const courtBookings = dailyBookings[courtId] || []

        // Convert selected "HH:MM" to minutes for comparison
        const startMin = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1] || '0')
        const endMin = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1] || '0')

        return courtBookings.some(booking => {
            // booking.start and booking.end are "HH:MM" strings
            const bStartMin = parseInt(booking.start.split(':')[0]) * 60 + parseInt(booking.start.split(':')[1] || '0')
            const bEndMin = parseInt(booking.end.split(':')[0]) * 60 + parseInt(booking.end.split(':')[1] || '0')

            // Overlap check
            return Math.max(startMin, bStartMin) < Math.min(endMin, bEndMin)
        })
    }

    // Helper: Check if court has ANY bookings today (for visual indicator)
    const hasAnyBookings = (courtId: string) => {
        const courtBookings = dailyBookings[courtId] || []
        return courtBookings.length > 0
    }

    // Calculations
    const selectedCourt = courts.find(c => c.id === selectedCourtId)
    const duration = startTime && endTime ? calculateDuration(startTime, endTime) : 0

    const courtPrice = selectedCourt && duration > 0 ? getCourtPrice(selectedCourt, selectedDate) * duration : 0
    const addOnsPrice = Object.entries(addOnSelection).reduce((total, [id, qty]) => {
        const item = addOns.find(a => a.id === id)
        return total + (item ? item.price * qty : 0)
    }, 0)

    const totalPrice = courtPrice + addOnsPrice

    const handleAddOnChange = (id: string, delta: number) => {
        setAddOnSelection(prev => {
            const current = prev[id] || 0
            const addon = addOns.find(a => a.id === id)
            if (!addon) return prev

            // Calculate new quantity
            const next = current + delta

            // Validate constraints
            if (next < 0) return prev
            if (next > addon.stock) {
                alert(`Maaf, stok ${addon.name} hanya tersisa ${addon.stock} ${addon.unit}`)
                return prev
            }

            if (next === 0) {
                const clone = { ...prev }
                delete clone[id]
                return clone
            }
            return { ...prev, [id]: next }
        })
    }

    const renderAddonCard = (addon: AddOn) => {
        const currentQty = addOnSelection[addon.id] || 0
        const isOutOfStock = addon.stock <= 0
        const isMaxStock = currentQty >= addon.stock

        return (
            <div key={addon.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-blue-100 transition-colors bg-white">
                <div className="flex items-center gap-3">
                    {addon.image ? (
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-gray-100 bg-gray-50">
                            <img src={addon.image} alt={addon.name} className="w-full h-full object-cover" />
                        </div>
                    ) : addon.emoji ? (
                        <span className="text-2xl w-12 h-12 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-100">{addon.emoji}</span>
                    ) : (
                        <span className="text-2xl w-12 h-12 flex items-center justify-center bg-gray-50 rounded-xl border border-gray-100 text-gray-400">📦</span>
                    )}
                    <div>
                        <p className="font-semibold text-gray-900">{addon.name}</p>
                        <p className="text-sm text-gray-500">{formatCurrency(addon.price)} / {addon.unit}</p>
                        <p className={`text-xs font-medium mt-1 ${isOutOfStock ? 'text-red-600' : 'text-green-600'}`}>
                            {isOutOfStock ? 'Stok Habis' : `Sisa Stok: ${addon.stock}`}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => handleAddOnChange(addon.id, -1)}
                        disabled={currentQty === 0}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        -
                    </button>
                    <span className="w-4 text-center font-bold">{currentQty}</span>
                    <button
                        type="button"
                        onClick={() => handleAddOnChange(addon.id, 1)}
                        disabled={isMaxStock || isOutOfStock}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    >
                        +
                    </button>
                </div>
            </div>
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (isDateClosed(selectedDate)) {
            alert('Arena tutup pada tanggal yang Anda pilih.')
            return
        }

        if (!selectedCourtId || !selectedDate || !startTime || !endTime) {
            alert('Mohon lengkapi data lapangan dan waktu')
            return
        }

        if (!validateIndonesianPhone(guestPhone)) {
            alert('Nomor telepon tidak valid. Gunakan format 08xx atau +628xx')
            return
        }

        // Final safe check
        if (isCourtOccupied(selectedCourtId)) {
            alert('Maaf, lapangan ini sudah dipesan pada jam tersebut. Silakan pilih lapangan lain atau jam lain.')
            return
        }

        setLoading(true)

        try {
            const response = await fetch('/api/reservations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    courtId: selectedCourtId,
                    guestName,
                    guestPhone,
                    guestEmail: guestEmail || undefined,
                    date: selectedDate,
                    startTime,
                    endTime,
                    duration,
                    totalPrice,
                    addOns: Object.entries(addOnSelection).map(([id, quantity]) => ({ id, quantity }))
                })
            })

            if (!response.ok) {
                const error = await response.json()
                alert(error.error || 'Gagal membuat reservasi')
                return
            }

            const data = await response.json()
            window.location.href = `/payment/${data.payment.id}`
        } catch (error) {
            console.error('Error creating reservation:', error)
            alert('Terjadi kesalahan, silakan coba lagi')
        } finally {
            setLoading(false)
        }
    }

    const timeSlots = generateTimeSlots(settings.openTime, settings.closeTime)
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const maxDateObj = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const maxDate = `${maxDateObj.getFullYear()}-${String(maxDateObj.getMonth() + 1).padStart(2, '0')}-${String(maxDateObj.getDate()).padStart(2, '0')}`;

    return (
        <div className="flex flex-col min-h-screen bg-gray-50 font-sans">
            <Navbar />

            <main className="flex-grow pt-24 pb-20">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <FadeIn delay={0.1}>
                        <div className="text-center mb-10">
                            <h1 className="text-4xl font-bold text-gray-900 mb-2">Badminton Arena</h1>
                            <p className="text-gray-600 flex items-center justify-center gap-2">
                                <span className="text-xl"></span> Jalan Tunjungan No. 1, Surabaya, Jawa Timur 60275.
                            </p>
                        </div>
                    </FadeIn>

                    {/* VENUE INFO (Deskripsi, Aturan, Lokasi, Fasilitas) */}
                    <FadeIn delay={0.15}>
                        <div className="mb-12">
                            {/* Deskripsi */}
                            <div className="mb-8">
                                <h2 className="text-xl font-bold text-gray-900 mb-3">Deskripsi</h2>
                                <p className="text-gray-600">
                                    BADMINTON ARENA.<br />
                                    Berada di lokasi yang nyaman dan akses yang mudah.<br />
                                    tersedia fasilitas yang lengkap. mulai dari kantin, musholla parkir di dalam dll.
                                </p>
                            </div>

                            {/* Aturan Venue */}
                            <div className="mb-8">
                                <h2 className="text-xl font-bold text-gray-900 mb-3">Aturan Venue</h2>
                                <p className="text-gray-600 mb-2">
                                    Gunakan perlengkapan olahraga yang kompatibel.
                                </p>
                                <Link href="/terms" className="text-red-700 font-bold hover:underline">
                                    Baca Selengkapnya
                                </Link>
                            </div>

                            {/* Lokasi Venue */}
                            <div className="mb-8 bg-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 relative overflow-hidden">
                                <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#cbd5e1 2px, transparent 2px)', backgroundSize: '12px 12px' }}></div>

                                <div className="z-10 mb-4 sm:mb-0">
                                    <h3 className="text-lg font-bold text-gray-900 mb-1">Lokasi Venue</h3>
                                    <p className="text-gray-600 max-w-md text-sm">
                                        Jl. Badminton Raya No. 1, Kebayoran Baru, Jakarta Selatan, DKI Jakarta 12110.
                                    </p>
                                </div>

                                <div className="z-10 flex flex-col items-center">
                                    <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center text-red-700 font-bold hover:opacity-80">
                                        <span className="text-2xl mb-1">🧭</span>
                                        Buka Peta
                                    </a>
                                </div>
                            </div>

                            {/* Fasilitas */}
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 mb-5">Fasilitas</h2>
                                {parsedFacilities.length > 0 ? (
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4">
                                        {parsedFacilities.map((fac, idx) => (
                                            <div key={idx} className="flex items-center gap-3">
                                                <IconByName name={fac.icon} className="w-6 h-6 text-gray-700" />
                                                <span className="text-gray-800 font-medium">{fac.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-gray-500 italic">Fasilitas belum dikonfigurasi.</p>
                                )}
                            </div>
                        </div>
                    </FadeIn>

                    <FadeIn delay={0.2}>
                        <div className="mb-6 mt-12 border-t border-gray-200 pt-10">
                            <h2 className="text-3xl font-bold text-gray-900 mb-2">Reservasi Lapangan</h2>
                            <p className="text-gray-600">Klik lapangan pada peta untuk memilih.</p>
                        </div>
                    </FadeIn>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* 1. VISUAL COURT MAP - ARENA LAYOUT */}
                        <FadeIn delay={0.2}>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-lg font-bold text-gray-900">Pilih Lapangan</h2>
                                    <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-semibold">
                                        💰 {selectedCourt ? `${formatCurrency(getCourtPrice(selectedCourt, selectedDate))} / jam` : 'Pilih lapangan untuk melihat harga'}
                                    </div>
                                </div>

                                {/* ARENA FLOOR */}
                                <div className="relative w-full bg-gray-100 rounded-xl p-8 pt-12 overflow-hidden border-4 border-gray-200">

                                    {/* DECORATIVE: EXIT SIGN */}
                                    <div className={`absolute z-10 bg-green-700 text-white shadow-md flex items-center justify-center gap-2 text-xs font-bold tracking-widest
                                        ${settings.exitPosition === 'top' ? 'top-0 left-1/2 -translate-x-1/2 px-6 py-1 rounded-b-lg border border-t-0 border-white/20' :
                                            settings.exitPosition === 'bottom' ? 'bottom-0 left-1/2 -translate-x-1/2 px-6 py-1 rounded-t-lg border border-b-0 border-white/20' :
                                                settings.exitPosition === 'left' ? 'left-0 top-1/2 -translate-y-1/2 py-6 px-1 rounded-r-lg border border-l-0 border-white/20 flex-col' :
                                                    'right-0 top-1/2 -translate-y-1/2 py-6 px-1 rounded-l-lg border border-r-0 border-white/20 flex-col'
                                        }
                                    `}>
                                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                                        <span style={settings.exitPosition === 'left' || settings.exitPosition === 'right' ? { writingMode: 'vertical-rl', transform: settings.exitPosition === 'left' ? 'rotate(180deg)' : 'none' } : {}}>EXIT</span>
                                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                                    </div>

                                    {/* COURTS GRID CONTAINER */}
                                    <div className="overflow-x-auto pb-8 pt-8 px-4 w-full">
                                        <div
                                            className="grid gap-4 md:gap-8 w-max mx-auto"
                                            style={{
                                                gridTemplateColumns: `repeat(${settings.courtLayoutCols}, minmax(0, 1fr))`,
                                                gridTemplateRows: `repeat(${settings.courtLayoutRows}, minmax(0, 1fr))`
                                            }}
                                        >
                                            {courts.map((court) => {
                                                const occupied = isCourtOccupied(court.id)
                                                const hasBookings = hasAnyBookings(court.id)
                                                const isDisabled = occupied

                                                return (
                                                    <motion.button
                                                        key={court.id}
                                                        type="button"
                                                        disabled={isDisabled}
                                                        onClick={() => !isDisabled && setSelectedCourtId(court.id)}
                                                        whileHover={isDisabled ? {} : { y: -5 }}
                                                        whileTap={isDisabled ? {} : { scale: 0.95 }}
                                                        className={`
                                                        relative flex-shrink-0 w-24 md:w-32 aspect-[1/1.5]
                                                        flex flex-col items-center justify-center p-1
                                                        transition-all duration-300
                                                        ${isDisabled
                                                                ? 'opacity-70 cursor-not-allowed'
                                                                : selectedCourtId === court.id
                                                                    ? 'ring-4 ring-blue-500 shadow-xl z-10'
                                                                    : 'hover:ring-2 hover:ring-blue-300 opacity-90 hover:opacity-100'
                                                            }
                                                    `}
                                                    >
                                                        {/* REALISTIC COURT SURFACE */}
                                                        <div className={`
                                                        w-full h-full border-2 border-white relative shadow-inner
                                                        ${isDisabled
                                                                ? 'bg-red-700'
                                                                : hasBookings
                                                                    ? 'bg-orange-500'
                                                                    : selectedCourtId === court.id
                                                                        ? 'bg-emerald-500'
                                                                        : 'bg-emerald-600'
                                                            }
                                                    `}>
                                                            {/* Court Lines (Simplified Badminton Markings) */}
                                                            <div className="absolute inset-x-2 top-0 bottom-0 border-x border-white/50"></div> {/* Singles Lines */}
                                                            <div className="absolute inset-x-0 top-1/2 h-px bg-white/50 -translate-y-1/2"></div> {/* Net Line */}
                                                            <div className="absolute inset-x-0 top-10 bottom-10 border-y border-white/50"></div> {/* Service Lines */}

                                                            {/* Indicators */}
                                                            {occupied && (
                                                                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                                    <span className="text-2xl">❌</span>
                                                                </div>
                                                            )}

                                                            {selectedCourtId === court.id && (
                                                                <motion.div
                                                                    layoutId="selection-overlay"
                                                                    className="absolute inset-0 bg-blue-500/20 flex items-center justify-center backdrop-blur-[1px]"
                                                                >
                                                                    <div className="bg-white rounded-full p-1 shadow-lg">
                                                                        <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs">✓</div>
                                                                    </div>
                                                                </motion.div>
                                                            )}
                                                        </div>

                                                        {/* Label Below Court */}
                                                        <div className={`mt-3 font-bold text-xs md:text-sm whitespace-nowrap px-2 py-1 rounded 
                                                        ${occupied ? 'bg-gray-300 text-gray-500' : selectedCourtId === court.id ? 'bg-blue-100 text-blue-800' : 'text-gray-600 bg-white/50'}
                                                    `}>
                                                            {court.name}
                                                        </div>
                                                    </motion.button>
                                                )
                                            })}
                                        </div>
                                    </div>

                                </div>

                                {/* LEGEND */}
                                <div className="mt-4 flex flex-wrap justify-center gap-6 text-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded bg-emerald-600 border border-white"></div>
                                        <span className="text-gray-600">Kosong</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded ring-2 ring-blue-500 bg-emerald-500"></div>
                                        <span className="text-gray-600">Dipilih</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 rounded bg-red-800 border border-white"></div>
                                        <span className="text-gray-600">Terisi (Pilih Jam dulu)</span>
                                    </div>
                                </div>
                            </div>
                        </FadeIn>

                        {/* 2. DATE & TIME */}
                        <FadeIn delay={0.3}>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h2 className="text-lg font-bold text-gray-900 mb-4">Jadwal Main</h2>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal</label>
                                        <input
                                            type="date"
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            min={today}
                                            max={maxDate}
                                            className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none"
                                            required
                                        />
                                    </div>
                                    {isDateClosed(selectedDate) && (
                                        <div className="md:col-span-2 flex items-center p-3 bg-red-50 text-red-700 rounded-lg border border-red-200">
                                            <span className="font-bold mr-2">TUTUP:</span> Arena tidak beroperasi pada tanggal ini.
                                        </div>
                                    )}
                                    {!isDateClosed(selectedDate) && (
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Jam Mulai</label>
                                                <select
                                                    value={startTime}
                                                    onChange={(e) => setStartTime(e.target.value)}
                                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none"
                                                    required
                                                >
                                                    <option value="">Pilih...</option>
                                                    {timeSlots.map(slot => {
                                                        const [slotHour, slotMin] = slot.split(':').map(Number)
                                                        const slotMinutes = slotHour * 60 + slotMin
                                                        const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
                                                        const isToday = selectedDate === today
                                                        const isPast = isToday && slotMinutes <= currentMinutes

                                                        return (
                                                            <option
                                                                key={slot}
                                                                value={slot}
                                                                disabled={isPast}
                                                                className={isPast ? 'text-gray-400' : ''}
                                                            >
                                                                {slot}
                                                            </option>
                                                        )
                                                    })}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Jam Selesai</label>
                                                <select
                                                    value={endTime}
                                                    onChange={(e) => setEndTime(e.target.value)}
                                                    className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none"
                                                    required
                                                >
                                                    <option value="">Pilih...</option>
                                                    {timeSlots.map(slot => {
                                                        const [slotHour, slotMin] = slot.split(':').map(Number)
                                                        const slotMinutes = slotHour * 60 + slotMin
                                                        const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes()
                                                        const isToday = selectedDate === today
                                                        const isPast = isToday && slotMinutes <= currentMinutes

                                                        return (
                                                            <option
                                                                key={slot}
                                                                value={slot}
                                                                disabled={isPast}
                                                                className={isPast ? 'text-gray-400' : ''}
                                                            >
                                                                {slot}
                                                            </option>
                                                        )
                                                    })}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </FadeIn>

                        {/* 3. ADD-ONS (FAST CHECKOUT) */}
                        <FadeIn delay={0.4}>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h2 className="text-lg font-bold text-gray-900 mb-4">Peralatan & Konsumsi (Opsional)</h2>
                                
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* Left: Rentals */}
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 pb-2 border-b border-gray-100">Penyewaan Alat</h3>
                                        <div className="flex flex-col gap-3">
                                            {addOns.filter(a => a.isFastCheckout && a.category === 'rental').map(renderAddonCard)}
                                            {addOns.filter(a => a.isFastCheckout && a.category === 'rental').length === 0 && (
                                                <p className="text-sm text-gray-500 italic py-4">Belum ada item penyewaan.</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Consumables/Sales */}
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 pb-2 border-b border-gray-100">Barang & Konsumsi</h3>
                                        <div className="flex flex-col gap-3">
                                            {addOns.filter(a => a.isFastCheckout && a.category === 'sale').map(renderAddonCard)}
                                            {addOns.filter(a => a.isFastCheckout && a.category === 'sale').length === 0 && (
                                                <p className="text-sm text-gray-500 italic py-4">Belum ada item barang / konsumsi.</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-6 flex justify-center border-t border-gray-100 pt-6">
                                    <button 
                                        type="button"
                                        onClick={() => setIsAddonsModalOpen(true)}
                                        className="px-6 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-medium rounded-lg text-sm transition-colors flex items-center gap-2"
                                    >
                                        <span>Tampilkan Semua Item ({addOns.length})</span>
                                        <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full">{Object.keys(addOnSelection).length > 0 ? `${Object.keys(addOnSelection).length} Terpilih` : ''}</span>
                                    </button>
                                </div>
                            </div>
                        </FadeIn>

                        {/* ADD-ONS MODAL */}
                        {isAddonsModalOpen && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                                <div className="bg-gray-50 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                                    <div className="p-6 bg-white border-b border-gray-100 flex justify-between items-center">
                                        <h2 className="text-xl font-bold text-gray-900">Semua Item</h2>
                                        <button 
                                            type="button" 
                                            onClick={() => setIsAddonsModalOpen(false)} 
                                            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
                                        >
                                            &times;
                                        </button>
                                    </div>
                                    
                                    <div className="bg-white border-b border-gray-200 px-6 flex gap-6">
                                        <button 
                                            type="button"
                                            onClick={() => setAddonsModalTab('rental')}
                                            className={`py-4 text-sm font-semibold border-b-2 transition-colors ${addonsModalTab === 'rental' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                                        >
                                            Peralatan (Sewa)
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => setAddonsModalTab('sale')}
                                            className={`py-4 text-sm font-semibold border-b-2 transition-colors ${addonsModalTab === 'sale' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                                        >
                                            Barang & Konsumsi
                                        </button>
                                    </div>

                                    <div className="p-6 overflow-y-auto flex-grow">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {addOns.filter(a => a.category === addonsModalTab).map(renderAddonCard)}
                                            {addOns.filter(a => a.category === addonsModalTab).length === 0 && (
                                                <div className="col-span-full py-12 text-center text-gray-500 italic">
                                                    Tidak ada item dalam kategori ini.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="p-4 bg-white border-t border-gray-200 flex justify-end">
                                        <button 
                                            type="button"
                                            onClick={() => setIsAddonsModalOpen(false)}
                                            className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
                                        >
                                            Selesai Memilih
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 4. GUEST INFO */}
                        <FadeIn delay={0.5}>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h2 className="text-lg font-bold text-gray-900 mb-4">Data Pemesan</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Nama Lengkap</label>
                                        <input
                                            type="text"
                                            value={guestName}
                                            onChange={(e) => setGuestName(e.target.value)}
                                            className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">WhatsApp</label>
                                        <input
                                            type="tel"
                                            value={guestPhone}
                                            onChange={(e) => setGuestPhone(e.target.value)}
                                            className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none"
                                            required
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Invoice dikirim ke nomor ini.</p>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Email (Opsional)</label>
                                        <input
                                            type="email"
                                            value={guestEmail}
                                            onChange={(e) => setGuestEmail(e.target.value)}
                                            placeholder="email@contoh.com"
                                            className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Konfirmasi booking akan dikirim ke email ini jika diisi.</p>
                                    </div>
                                </div>
                            </div>
                        </FadeIn>

                        {/* SUMMARY & SUBMIT */}
                        {totalPrice > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="sticky bottom-4 z-20"
                            >
                                <div className="bg-gray-900 text-white p-4 rounded-xl shadow-2xl flex flex-col md:flex-row items-center justify-between max-w-4xl mx-auto border border-gray-800 backdrop-blur-md bg-opacity-95">
                                    <div className="mb-4 md:mb-0">
                                        <p className="text-gray-400 text-sm">Total Estimasi</p>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-2xl font-bold">{formatCurrency(totalPrice)}</span>
                                            {Object.keys(addOnSelection).length > 0 && (
                                                <span className="text-xs bg-blue-600 px-2 py-0.5 rounded-full text-white">+ {Object.keys(addOnSelection).length} Add-ons</span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full md:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold transition-all shadow-lg shadow-blue-900/50 disabled:opacity-50"
                                    >
                                        {loading ? 'Memproses...' : 'Booking Sekarang →'}
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </form>
                </div>
            </main>
            <Footer />
        </div>
    )
}

export default function ReservationPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Memuat halaman reservasi...</p>
                </div>
            </div>
        }>
            <ReservationContent />
        </Suspense>
    )
}
