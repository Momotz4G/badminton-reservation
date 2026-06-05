'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'

interface AddOn {
    id: string
    name: string
    unit: string
    stock: number
}

interface RestockRequest {
    id: string
    requestedQty: number
    actualCost: number | null
    status: string
    proofImage: string | null
    createdAt: string
    requestedBy: string
    addon: AddOn
}

export default function AdminRestockPage() {
    const [requests, setRequests] = useState<RestockRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState<string | null>(null)
    const [viewingProof, setViewingProof] = useState<RestockRequest | null>(null)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/admin/restock')
            const data = await res.json()
            setRequests(data)
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const handleUpdateStatus = async (id: string, newStatus: string) => {
        setSubmitting(id)
        try {
            const res = await fetch(`/api/admin/restock/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            })
            if (res.ok) {
                setViewingProof(null)
                fetchData()
            } else {
                alert('Gagal mengupdate status')
            }
        } catch (error) {
            console.error(error)
        } finally {
            setSubmitting(null)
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
                                <Link href="/admin" className="text-gray-300 hover:text-white transition-colors">Dashboard</Link>
                                <Link href="/admin/cashier" className="text-gray-300 hover:text-white transition-colors">Cashier</Link>
                                <Link href="/admin/inventory" className="text-gray-300 hover:text-white transition-colors">Inventory</Link>
                                <Link href="/admin/inventory/restock" className="text-white font-medium border-b-2 border-white pb-1">Validasi Restock</Link>
                                <Link href="/admin/reports" className="text-gray-300 hover:text-white transition-colors">Laporan</Link>
                                <Link href="/admin/courts" className="text-gray-300 hover:text-white transition-colors">Courts</Link>
                            </div>
                        </div>
                        <button onClick={() => signOut({ callbackUrl: '/admin/login' })} className="text-sm bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors">Logout</button>
                    </div>
                </div>
            </nav>

            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">Validasi Pengadaan Stok</h1>
                    <p className="text-gray-500 text-sm mt-1">Review permintaan belanja dari kasir, beri izin, dan validasi foto struk.</p>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Waktu & Oleh</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Barang (Diminta)</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status & Harga Aktual</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Aksi Owner</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {loading ? (
                                    <tr><td colSpan={4} className="text-center py-10">Loading...</td></tr>
                                ) : requests.length === 0 ? (
                                    <tr><td colSpan={4} className="text-center py-10 text-gray-500">Belum ada request.</td></tr>
                                ) : requests.map(req => (
                                    <tr key={req.id} className="hover:bg-gray-50/50">
                                        <td className="px-6 py-4">
                                            <p className="text-sm text-gray-900 font-medium">{new Date(req.createdAt).toLocaleString()}</p>
                                            <p className="text-xs text-gray-500">Kasir: {req.requestedBy}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="font-bold text-gray-900">{req.addon.name}</p>
                                            <p className="text-sm text-gray-500">Minta {req.requestedQty} {req.addon.unit}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            {req.status === 'pending_approval' && <span className="text-yellow-700 bg-yellow-100 px-2.5 py-0.5 rounded-full text-xs font-medium">1. Menunggu Izin</span>}
                                            {req.status === 'approved_for_purchase' && <span className="text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full text-xs font-medium">2. Diizinkan (Proses Belanja)</span>}
                                            {req.status === 'pending_verification' && (
                                                <div>
                                                    <span className="text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full text-xs font-medium">3. Menunggu Validasi Struk</span>
                                                    <p className="text-sm font-bold text-gray-900 mt-2">Rp {req.actualCost?.toLocaleString()}</p>
                                                    {req.proofImage && (
                                                        <a href={req.proofImage} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">Lihat Foto Struk</a>
                                                    )}
                                                </div>
                                            )}
                                            {req.status === 'completed' && <span className="text-green-700 bg-green-100 px-2.5 py-0.5 rounded-full text-xs font-medium">4. Selesai</span>}
                                            {req.status === 'rejected' && <span className="text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full text-xs font-medium">Ditolak</span>}
                                        </td>
                                        <td className="px-6 py-4 flex gap-2">
                                            {req.status === 'pending_approval' && (
                                                <>
                                                    <button 
                                                        disabled={submitting === req.id}
                                                        onClick={() => handleUpdateStatus(req.id, 'approved_for_purchase')}
                                                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                                                    >
                                                        Izinkan Belanja
                                                    </button>
                                                    <button 
                                                        disabled={submitting === req.id}
                                                        onClick={() => handleUpdateStatus(req.id, 'rejected')}
                                                        className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                                                    >
                                                        Tolak
                                                    </button>
                                                </>
                                            )}
                                            {req.status === 'pending_verification' && (
                                                <button 
                                                    disabled={submitting === req.id}
                                                    onClick={() => setViewingProof(req)}
                                                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                                                >
                                                    Lihat Struk & Validasi
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {/* View Proof Modal */}
            {viewingProof && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl">
                        <h3 className="text-xl font-bold text-gray-900 mb-4">Validasi Struk Belanja</h3>
                        
                        <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-gray-500">Barang</p>
                                    <p className="font-bold text-gray-900">{viewingProof.addon.name}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Stok Masuk</p>
                                    <p className="font-bold text-gray-900">+{viewingProof.requestedQty} {viewingProof.addon.unit}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Total Harga</p>
                                    <p className="font-bold text-red-600">Rp {viewingProof.actualCost?.toLocaleString()}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Kasir</p>
                                    <p className="font-bold text-gray-900">{viewingProof.requestedBy}</p>
                                </div>
                            </div>
                        </div>

                        <div className="mb-6">
                            <p className="text-sm font-medium text-gray-700 mb-2">Foto Struk:</p>
                            {viewingProof.proofImage ? (
                                <img 
                                    src={viewingProof.proofImage} 
                                    alt="Bukti Struk" 
                                    className="w-full rounded-lg border border-gray-200 max-h-80 object-contain bg-gray-100"
                                />
                            ) : (
                                <p className="text-sm text-gray-500 italic">Tidak ada foto struk.</p>
                            )}
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button 
                                onClick={() => setViewingProof(null)} 
                                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold transition-colors"
                            >
                                Kembali
                            </button>
                            <button 
                                disabled={submitting === viewingProof.id}
                                onClick={() => handleUpdateStatus(viewingProof.id, 'rejected')} 
                                className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl font-semibold transition-colors"
                            >
                                Tolak Struk
                            </button>
                            <button 
                                disabled={submitting === viewingProof.id}
                                onClick={() => handleUpdateStatus(viewingProof.id, 'completed')} 
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl font-semibold shadow-sm transition-colors"
                            >
                                Validasi (Selesai)
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
