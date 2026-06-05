'use client'

import { useState, useEffect } from 'react'
import { use } from 'react'
import Image from 'next/image'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import { formatCurrency, formatDate } from '@/lib/utils'

interface Payment {
    id: string
    amount: number
    status: string
    qrisCode: string
    checkoutUrl: string | null
    expiresAt: string
    invoiceNumber: string
    reservation: {
        bookingCode: string | null
        guestName: string
        guestPhone: string
        date: string
        startTime: string
        endTime: string
        duration: number
        court: {
            name: string
            pricePerHour: number
        }
        addOns: Array<{
            quantity: number
            addOn: {
                name: string
                price: number
                unit: string
            }
        }>
    }
}

export default function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params)
    const [payment, setPayment] = useState<Payment | null>(null)
    const [loading, setLoading] = useState(true)
    const [checking, setChecking] = useState(false)
    const [remainingTime, setRemainingTime] = useState(0)

    useEffect(() => {
        fetchPayment()
        const interval = setInterval(checkPaymentStatus, 5000)
        return () => clearInterval(interval)
    }, [resolvedParams.id])

    useEffect(() => {
        if (payment) {
            const timer = setInterval(() => {
                const now = new Date().getTime()
                const expiry = new Date(payment.expiresAt).getTime()
                const remaining = Math.max(0, expiry - now)
                setRemainingTime(remaining)

                if (remaining === 0) {
                    alert('Waktu pembayaran habis. Silakan buat reservasi baru.')
                    window.location.href = '/reservation'
                }
            }, 1000)

            return () => clearInterval(timer)
        }
    }, [payment])

    const fetchPayment = async () => {
        try {
            const response = await fetch(`/api/payments?id=${resolvedParams.id}`)
            const data = await response.json()
            setPayment(data)

            if (data.status === 'success') {
                showSuccessMessage()
            }
        } catch (error) {
            console.error('Error fetching payment:', error)
        } finally {
            setLoading(false)
        }
    }

    const checkPaymentStatus = async () => {
        if (checking || !payment) return

        setChecking(true)
        try {
            const response = await fetch(`/api/payments?id=${resolvedParams.id}`)
            const data = await response.json()

            if (data.status === 'success' && payment.status !== 'success') {
                setPayment(data)
                showSuccessMessage()
            }
        } catch (error) {
            console.error('Error checking status:', error)
        } finally {
            setChecking(false)
        }
    }

    const simulatePayment = async () => {
        if (confirm('MOCK: Simulasikan pembayaran berhasil?')) {
            try {
                await fetch('/api/payments/webhook', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        paymentId: resolvedParams.id,
                        status: 'success'
                    })
                })

                await fetchPayment()
            } catch (error) {
                console.error('Error simulating payment:', error)
            }
        }
    }

    const showSuccessMessage = () => {
        // Success screen is now shown inline, no redirect needed
    }

    const formatTime = (ms: number) => {
        const minutes = Math.floor(ms / 60000)
        const seconds = Math.floor((ms % 60000) / 1000)
        return `${minutes}:${seconds.toString().padStart(2, '0')}`
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    if (!payment) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-3xl font-bold mb-4">Pembayaran tidak ditemukan</h1>
                    <a href="/reservation" className="btn-primary">
                        Buat Reservasi Baru
                    </a>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
            <Navbar />

            <main className="flex-grow pt-24 pb-20">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-8 animate-fade-in">
                        <h1 className="text-4xl font-bold mb-2 text-gray-900 tracking-tight">
                            Pembayaran
                        </h1>
                        <p className="text-lg text-gray-600">Invoice #{payment.invoiceNumber}</p>
                    </div>

                    {payment.status === 'pending' && (
                        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-8 text-yellow-800 rounded-r-lg max-w-2xl mx-auto flex items-center justify-center">
                            <span className="font-semibold mr-2">⏱ Sisa Waktu:</span>
                            <span className="text-xl font-bold font-mono">{formatTime(remainingTime)}</span>
                        </div>
                    )}

                    {payment.status === 'success' && (
                        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 text-center animate-fade-in max-w-2xl mx-auto border border-green-200">
                            <div className="text-6xl mb-4">✅</div>
                            <h2 className="text-2xl font-bold text-green-700 mb-2">Pembayaran Berhasil!</h2>
                            <p className="text-gray-600 mb-6">
                                Screenshot halaman ini sebagai bukti reservasi Anda
                            </p>

                            {/* Booking Code - Highlighted */}
                            {payment.reservation.bookingCode && (
                                <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl p-6 mb-6">
                                    <p className="text-sm opacity-80 mb-1">Kode Booking Anda</p>
                                    <p className="text-4xl font-bold font-mono tracking-widest">
                                        {payment.reservation.bookingCode}
                                    </p>
                                    <p className="text-xs opacity-70 mt-2">Tunjukkan kode ini saat datang</p>
                                </div>
                            )}

                            {/* Reservation Details */}
                            <div className="bg-gray-50 rounded-xl p-6 text-left space-y-3 mb-6">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Nama</span>
                                    <span className="font-semibold text-gray-800">{payment.reservation.guestName}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Lapangan</span>
                                    <span className="font-semibold text-gray-800">{payment.reservation.court.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Tanggal</span>
                                    <span className="font-semibold text-gray-800">{formatDate(payment.reservation.date)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Waktu</span>
                                    <span className="font-semibold text-gray-800">{payment.reservation.startTime} - {payment.reservation.endTime}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Total</span>
                                    <span className="font-bold text-green-600">{formatCurrency(payment.amount)}</span>
                                </div>
                                {payment.reservation.addOns && payment.reservation.addOns.length > 0 && (
                                    <div className="pt-3 border-t">
                                        <span className="text-gray-600 text-sm">Add-ons:</span>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {payment.reservation.addOns.map((item, idx) => (
                                                <span key={idx} className="bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded">
                                                    {item.addOn.name} x{item.quantity}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Home Button */}
                            <a
                                href="/"
                                className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all"
                            >
                                🏠 Kembali ke Beranda
                            </a>
                        </div>
                    )}

                    {/* Only show QR and details when payment is pending */}
                    {payment.status !== 'success' && (
                        <>
                            <div className="grid md:grid-cols-2 gap-8">
                                {/* LEFT: QR CODE */}
                                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
                                    <h2 className="text-xl font-bold mb-6 text-center text-gray-800">Scan QR Code</h2>

                                    <div className="bg-gray-50 p-6 rounded-xl mb-6 border border-gray-100 flex items-center justify-center">
                                        {payment.qrisCode ? (
                                            <img
                                                src={payment.qrisCode}
                                                alt="QRIS Code"
                                                className="w-full max-w-[300px] h-auto"
                                            />
                                        ) : (
                                            <div className="text-center text-gray-500 py-8">
                                                <p>QR Code tidak tersedia</p>
                                                {payment.checkoutUrl && (
                                                    <p className="text-sm mt-2">Silakan gunakan tombol di bawah</p>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {payment.checkoutUrl && (
                                        <a
                                            href={payment.checkoutUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors text-center mb-4"
                                        >
                                            🔗 Buka Halaman Pembayaran
                                        </a>
                                    )}

                                    <div className="text-center space-y-4 flex-grow">
                                        <p className="text-sm text-gray-600">
                                            Dukungan Pembayaran:
                                        </p>
                                        <div className="flex justify-center gap-2 flex-wrap text-xs">
                                            {['GoPay', 'OVO', 'Dana', 'LinkAja', 'ShopeePay', 'Semua E-Wallet'].map(wallet => (
                                                <span key={wallet} className="px-2 py-1 bg-gray-100 text-gray-600 rounded">
                                                    {wallet}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-6 border-t border-gray-100">
                                        <button
                                            onClick={simulatePayment}
                                            className="w-full px-4 py-3 bg-gray-100 text-gray-600 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors"
                                        >
                                            [DEV] Simulasi Bayar
                                        </button>
                                    </div>
                                </div>

                                {/* RIGHT: INVOICE DETAILS */}
                                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                                    <h2 className="text-xl font-bold mb-6 text-gray-800">Detail Pesanan</h2>

                                    <div className="space-y-4 text-sm">
                                        {/* CUSTOMER INFO */}
                                        <div className="pb-4 border-b border-gray-50 space-y-2">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Nama Pemesan</span>
                                                <span className="font-semibold text-gray-900">{payment.reservation.guestName}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">WhatsApp</span>
                                                <span className="font-semibold text-gray-900">{payment.reservation.guestPhone}</span>
                                            </div>
                                        </div>

                                        {/* BOOKING INFO */}
                                        <div className="pb-4 border-b border-gray-50 space-y-2">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Lapangan</span>
                                                <span className="font-semibold text-gray-900">{payment.reservation.court.name}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Tanggal</span>
                                                <span className="font-semibold text-gray-900">
                                                    {formatDate(new Date(payment.reservation.date))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Waktu</span>
                                                <span className="font-semibold text-gray-900">
                                                    {payment.reservation.startTime} - {payment.reservation.endTime} ({payment.reservation.duration} Jam)
                                                </span>
                                            </div>
                                        </div>

                                        {/* ITEMS BREAKDOWN */}
                                        <div className="space-y-2 pt-2">
                                            <p className="font-medium text-gray-900">Rincian Biaya</p>

                                            {/* Court Fee */}
                                            <div className="flex justify-between text-gray-600">
                                                <span>Sewa Lapangan ({payment.reservation.duration} Jam)</span>
                                                <span>
                                                    {formatCurrency(payment.reservation.duration * payment.reservation.court.pricePerHour)}
                                                </span>
                                            </div>

                                            {/* Add-ons */}
                                            {payment.reservation.addOns && payment.reservation.addOns.length > 0 && (
                                                <div className="pl-2 border-l-2 border-gray-100 space-y-1 mt-2">
                                                    {payment.reservation.addOns.map((item, idx) => (
                                                        <div key={idx} className="flex justify-between text-gray-600 text-xs">
                                                            <span>{item.quantity}x {item.addOn.name}</span>
                                                            <span>{formatCurrency(item.quantity * item.addOn.price)}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* TOTAL */}
                                        <div className="bg-blue-50 rounded-xl p-6 mt-6 border border-blue-100">
                                            <div className="flex justify-between items-center text-blue-900">
                                                <span className="font-semibold">Total Tagihan</span>
                                                <span className="text-3xl font-bold text-blue-700">{formatCurrency(payment.amount)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 text-center text-sm text-gray-500 max-w-lg mx-auto">
                                <p>Silakan selesaikan pembayaran sebelum waktu habis. Jika ada kendala, hubungi admin melalui WhatsApp.</p>
                            </div>
                        </>
                    )}
                </div>
            </main >

            <Footer />
        </div >
    )
}
