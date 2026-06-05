'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { signOut, getSession } from 'next-auth/react'

interface AddOn {
    id: string
    name: string
    unit: string
    stock: number
    category: string
}

interface RestockRequest {
    id: string
    requestedQty: number
    actualCost: number | null
    status: string
    proofImage: string | null
    createdAt: string
    addon: AddOn
}

export default function CashierRestockPage() {
    const [addons, setAddons] = useState<AddOn[]>([])
    const [requests, setRequests] = useState<RestockRequest[]>([])
    const [loading, setLoading] = useState(true)

    // Form states
    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
    const [requestForm, setRequestForm] = useState({ addonId: '', requestedQty: '' })
    
    // Upload Proof states
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
    const [uploadForm, setUploadForm] = useState({ id: '', actualCost: '', proofImage: '' })
    const [isUploading, setIsUploading] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        setLoading(true)
        try {
            const [addonsRes, reqsRes] = await Promise.all([
                fetch('/api/admin/addons'),
                fetch('/api/admin/restock')
            ])
            const addonsData = await addonsRes.json()
            const reqsData = await reqsRes.json()
            setAddons(addonsData)
            setRequests(reqsData)
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateRequest = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        try {
            const session = await getSession()
            const cashierName = session?.user?.name || 'Cashier'

            const res = await fetch('/api/admin/restock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...requestForm,
                    requestedBy: cashierName
                })
            })
            if (res.ok) {
                setIsRequestModalOpen(false)
                setRequestForm({ addonId: '', requestedQty: '' })
                fetchData()
            } else {
                alert('Gagal membuat request')
            }
        } catch (error) {
            console.error(error)
        } finally {
            setSubmitting(false)
        }
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setIsUploading(true)
        try {
            const formData = new FormData()
            formData.append('file', file)

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            })

            const data = await res.json()
            if (res.ok && data.url) {
                setUploadForm(prev => ({ ...prev, proofImage: data.url }))
            } else {
                alert('Gagal upload gambar')
            }
        } catch (error) {
            console.error(error)
            alert('Gagal upload gambar')
        } finally {
            setIsUploading(false)
        }
    }

    const handleUploadProof = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!uploadForm.proofImage) return alert('Wajib upload foto struk!')
        
        setSubmitting(true)
        try {
            const res = await fetch(`/api/admin/restock/${uploadForm.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    status: 'pending_verification',
                    actualCost: uploadForm.actualCost,
                    proofImage: uploadForm.proofImage
                })
            })
            if (res.ok) {
                setIsUploadModalOpen(false)
                setUploadForm({ id: '', actualCost: '', proofImage: '' })
                fetchData()
            } else {
                alert('Gagal menyimpan bukti')
            }
        } catch (error) {
            console.error(error)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans">
            {/* Header */}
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
                                <Link href="/admin/cashier" className="text-gray-400 hover:text-white">Cashier</Link>
                                <Link href="/admin/cashier/restock" className="text-white border-b sm:border-b-2 border-blue-500 sm:pb-1">Restock</Link>
                                <Link href="/admin/inventory" className="text-gray-400 hover:text-white">Inventory</Link>
                                <Link href="/admin/reports" className="text-gray-400 hover:text-white">Laporan</Link>
                                <Link href="/admin/courts" className="text-gray-400 hover:text-white">Courts</Link>
                            </nav>
                        </div>
                        <button onClick={() => signOut({ callbackUrl: '/admin/login' })} className="text-xs sm:text-sm bg-red-600 hover:bg-red-500 px-2 py-1 rounded">Logout</button>
                    </div>
                </div>
            </header>

            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold">Pengajuan Restock Barang</h1>
                        <p className="text-gray-400 text-sm">Ajukan pembelian stok baru jika barang hampir habis.</p>
                    </div>
                    <button 
                        onClick={() => setIsRequestModalOpen(true)}
                        className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg font-semibold"
                    >
                        + Minta Izin Beli
                    </button>
                </div>

                <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700">
                    <table className="w-full text-left">
                        <thead className="bg-gray-750 border-b border-gray-700 text-gray-400 text-sm uppercase">
                            <tr>
                                <th className="px-6 py-4">Tanggal</th>
                                <th className="px-6 py-4">Barang</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {loading ? (
                                <tr><td colSpan={4} className="text-center py-10">Loading...</td></tr>
                            ) : requests.length === 0 ? (
                                <tr><td colSpan={4} className="text-center py-10 text-gray-500">Belum ada request.</td></tr>
                            ) : requests.map(req => (
                                <tr key={req.id} className="hover:bg-gray-750">
                                    <td className="px-6 py-4 text-sm">{new Date(req.createdAt).toLocaleString()}</td>
                                    <td className="px-6 py-4">
                                        <p className="font-bold">{req.addon.name}</p>
                                        <p className="text-sm text-gray-400">Diminta: {req.requestedQty} {req.addon.unit}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        {req.status === 'pending_approval' && <span className="text-yellow-400 bg-yellow-400/10 px-2 py-1 rounded text-xs">Menunggu Izin Owner</span>}
                                        {req.status === 'approved_for_purchase' && <span className="text-blue-400 bg-blue-400/10 px-2 py-1 rounded text-xs">DIizinkan (Silakan Beli)</span>}
                                        {req.status === 'pending_verification' && <span className="text-purple-400 bg-purple-400/10 px-2 py-1 rounded text-xs">Menunggu Validasi Bukti</span>}
                                        {req.status === 'completed' && <span className="text-green-400 bg-green-400/10 px-2 py-1 rounded text-xs">Selesai (Stok Masuk)</span>}
                                        {req.status === 'rejected' && <span className="text-red-400 bg-red-400/10 px-2 py-1 rounded text-xs">Ditolak</span>}
                                    </td>
                                    <td className="px-6 py-4">
                                        {req.status === 'approved_for_purchase' && (
                                            <button 
                                                onClick={() => {
                                                    setUploadForm({ id: req.id, actualCost: '', proofImage: '' })
                                                    setIsUploadModalOpen(true)
                                                }}
                                                className="bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded text-sm font-semibold"
                                            >
                                                Lapor Belanja & Foto Struk
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </main>

            {/* Request Modal */}
            {isRequestModalOpen && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Minta Izin Beli Barang</h3>
                        <form onSubmit={handleCreateRequest} className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Pilih Barang</label>
                                <select 
                                    required
                                    value={requestForm.addonId}
                                    onChange={e => setRequestForm({...requestForm, addonId: e.target.value})}
                                    className="w-full bg-gray-700 rounded-lg px-4 py-2"
                                >
                                    <option value="">Pilih...</option>
                                    {addons.filter(a => a.category !== 'rental').map(a => (
                                        <option key={a.id} value={a.id}>{a.name} (Sisa Stok: {a.stock})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Jumlah yang Ingin Dibeli</label>
                                <input 
                                    type="number" required min="1"
                                    value={requestForm.requestedQty}
                                    onChange={e => setRequestForm({...requestForm, requestedQty: e.target.value})}
                                    className="w-full bg-gray-700 rounded-lg px-4 py-2"
                                />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setIsRequestModalOpen(false)} className="flex-1 bg-gray-600 hover:bg-gray-500 py-2 rounded-lg font-semibold">Batal</button>
                                <button type="submit" disabled={submitting} className="flex-1 bg-blue-600 hover:bg-blue-500 py-2 rounded-lg font-semibold disabled:opacity-50">Ajukan Izin</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Upload Modal */}
            {isUploadModalOpen && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-bold mb-4">Laporan Belanja & Struk</h3>
                        <form onSubmit={handleUploadProof} className="space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Total Uang Keluar (Sesuai Struk)</label>
                                <input 
                                    type="number" required min="1"
                                    value={uploadForm.actualCost}
                                    onChange={e => setUploadForm({...uploadForm, actualCost: e.target.value})}
                                    className="w-full bg-gray-700 rounded-lg px-4 py-2"
                                    placeholder="Contoh: 100000"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Foto Struk / Kwitansi *</label>
                                {uploadForm.proofImage ? (
                                    <div className="relative">
                                        <img src={uploadForm.proofImage} alt="Struk" className="w-full h-48 object-cover rounded-lg border border-gray-600" />
                                        <button 
                                            type="button" 
                                            onClick={() => setUploadForm({...uploadForm, proofImage: ''})}
                                            className="absolute top-2 right-2 bg-red-600 p-1 rounded"
                                        >
                                            X
                                        </button>
                                    </div>
                                ) : (
                                    <input 
                                        type="file" 
                                        accept="image/*"
                                        onChange={handleFileUpload}
                                        disabled={isUploading}
                                        className="w-full bg-gray-700 rounded-lg px-4 py-2 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-500"
                                    />
                                )}
                                {isUploading && <p className="text-sm text-blue-400 mt-2">Mengunggah gambar...</p>}
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setIsUploadModalOpen(false)} className="flex-1 bg-gray-600 hover:bg-gray-500 py-2 rounded-lg font-semibold">Batal</button>
                                <button type="submit" disabled={submitting || !uploadForm.proofImage} className="flex-1 bg-blue-600 hover:bg-blue-500 py-2 rounded-lg font-semibold disabled:opacity-50">Kirim Bukti</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
