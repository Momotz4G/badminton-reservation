'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { Utensils, Cookie, Coffee, Moon, Car, Bike, Bath, ShowerHead, Shirt, Wifi, CheckCircle, Plus, X } from 'lucide-react'

const PREDEFINED_FACILITIES = [
  { id: 'cafe', icon: 'Utensils', name: 'Cafe & Resto' },
  { id: 'snack', icon: 'Cookie', name: 'Jual Makanan Ringan' },
  { id: 'drink', icon: 'Coffee', name: 'Jual Minuman' },
  { id: 'pray', icon: 'Moon', name: 'Musholla' },
  { id: 'car', icon: 'Car', name: 'Parkir Mobil' },
  { id: 'motor', icon: 'Bike', name: 'Parkir Motor' },
  { id: 'toilet', icon: 'Bath', name: 'Toilet' },
  { id: 'shower', icon: 'ShowerHead', name: 'Shower' },
  { id: 'changing_room', icon: 'Shirt', name: 'Ruang Ganti' },
  { id: 'wifi', icon: 'Wifi', name: 'WiFi Gratis' },
]

const IconByName = ({ name, className }: { name: string, className?: string }) => {
  const icons = { Utensils, Cookie, Coffee, Moon, Car, Bike, Bath, ShowerHead, Shirt, Wifi, CheckCircle };
  const Icon = icons[name as keyof typeof icons] || CheckCircle;
  return <Icon className={className} />;
}

interface Facility {
    id: string
    icon: string
    name: string
}

interface Court {
    id: string
    name: string
    description: string | null
    pricePerHour: number
    weekendPricePerHour: number | null
    image: string | null
    isActive: boolean
}

interface SpecialDate {
    id: string
    date: string
    priceOverride: number | null
    isClosed: boolean
    note: string | null
}

export default function CourtsPage() {
    const [courts, setCourts] = useState<Court[]>([])
    const [loading, setLoading] = useState(true)
    const [isEditing, setIsEditing] = useState<string | null>(null)
    const [isUploading, setIsUploading] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        pricePerHour: 0,
        weekendPricePerHour: '' as number | string,
        image: '',
        isActive: true
    })

    const [layoutCols, setLayoutCols] = useState(5)
    const [layoutRows, setLayoutRows] = useState(1)
    const [hoverCols, setHoverCols] = useState(0)
    const [hoverRows, setHoverRows] = useState(0)
    const [showLayoutGrid, setShowLayoutGrid] = useState(false)
    const [draftCols, setDraftCols] = useState(0)
    const [draftRows, setDraftRows] = useState(0)
    const [exitPosition, setExitPosition] = useState('top')
    const [draftExit, setDraftExit] = useState<string | null>(null)
    const [openTime, setOpenTime] = useState(6)
    const [closeTime, setCloseTime] = useState(23)
    const [draftOpenTime, setDraftOpenTime] = useState<number | null>(null)
    const [draftCloseTime, setDraftCloseTime] = useState<number | null>(null)

    const [facilities, setFacilities] = useState<Facility[]>([])
    const [draftFacilities, setDraftFacilities] = useState<Facility[]>([])
    const [newFacilityName, setNewFacilityName] = useState('')

    const [specialDates, setSpecialDates] = useState<SpecialDate[]>([])
    const [newSpecialDate, setNewSpecialDate] = useState({ date: '', priceOverride: '' as number | string, isClosed: false, note: '' })

    useEffect(() => {
        fetchCourts()
        fetchSettings()
        fetchSpecialDates()
    }, [])

    const fetchSpecialDates = async () => {
        try {
            const res = await fetch('/api/admin/special-dates')
            const data = await res.json()
            setSpecialDates(data)
        } catch (error) {
            console.error('Error fetching special dates:', error)
        }
    }

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/settings')
            const data = await res.json()
            if (data) {
                setLayoutCols(data.courtLayoutCols || 5)
                setLayoutRows(data.courtLayoutRows || 1)
                setExitPosition(data.exitPosition || 'top')
                setOpenTime(data.openTime ?? 6)
                setCloseTime(data.closeTime ?? 23)
                if (data.facilities) {
                    try {
                        const parsed = JSON.parse(data.facilities)
                        setFacilities(parsed)
                        setDraftFacilities(parsed)
                    } catch (e) {
                        console.error("Failed to parse facilities", e)
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching settings:', error)
        }
    }

    const saveSettings = async () => {
        const finalCols = draftCols > 0 ? draftCols : layoutCols
        const finalRows = draftRows > 0 ? draftRows : layoutRows
        const finalExit = draftExit || exitPosition
        const finalOpen = draftOpenTime !== null ? draftOpenTime : openTime
        const finalClose = draftCloseTime !== null ? draftCloseTime : closeTime

        try {
            const res = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    courtLayoutCols: finalCols, 
                    courtLayoutRows: finalRows,
                    exitPosition: finalExit,
                    openTime: finalOpen,
                    closeTime: finalClose,
                    facilities: JSON.stringify(draftFacilities)
                })
            })
            if (res.ok) {
                setLayoutCols(finalCols)
                setLayoutRows(finalRows)
                setExitPosition(finalExit)
                setOpenTime(finalOpen)
                setCloseTime(finalClose)
                setFacilities(draftFacilities)
                setDraftCols(0)
                setDraftRows(0)
                setDraftExit(null)
                setDraftOpenTime(null)
                setDraftCloseTime(null)
                setShowLayoutGrid(false)
            } else {
                alert('Failed to save settings')
            }
        } catch (error) {
            console.error('Error saving settings:', error)
        }
    }

    const fetchCourts = async () => {
        try {
            const res = await fetch('/api/courts')
            const data = await res.json()
            setCourts(data)
        } catch (error) {
            console.error('Error fetching courts:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAddSpecialDate = async (e: React.FormEvent) => {
        e.preventDefault()
        
        if (newSpecialDate.priceOverride && !newSpecialDate.isClosed) {
            const price = Number(newSpecialDate.priceOverride);
            if (courts.length > 0 && price > 0) {
                const maxPrice = Math.max(...courts.map(c => c.pricePerHour));
                const minPrice = Math.min(...courts.map(c => c.pricePerHour));
                
                if (price > maxPrice * 1.6 || price < minPrice * 0.4) {
                    if (!confirm(`Peringatan: Harga Rp ${formatCurrency(price)} tampaknya terlalu tinggi atau terlalu rendah (lebih/kurang dari 60% harga normal). Apakah Anda yakin ingin melanjutkannya?`)) {
                        return;
                    }
                }
            }
        }

        try {
            const res = await fetch('/api/admin/special-dates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date: newSpecialDate.date,
                    priceOverride: newSpecialDate.priceOverride ? Number(newSpecialDate.priceOverride) : null,
                    isClosed: newSpecialDate.isClosed,
                    note: newSpecialDate.note
                })
            })
            if (res.ok) {
                fetchSpecialDates()
                setNewSpecialDate({ date: '', priceOverride: '', isClosed: false, note: '' })
            } else {
                alert('Failed to add special date')
            }
        } catch (e) {
            console.error(e)
        }
    }

    const handleDeleteSpecialDate = async (id: string) => {
        if (!confirm('Hapus tanggal spesial ini?')) return
        try {
            const res = await fetch(`/api/admin/special-dates/${id}`, { method: 'DELETE' })
            if (res.ok) {
                fetchSpecialDates()
            }
        } catch (e) {
            console.error(e)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const url = isEditing
                ? `/api/courts/${isEditing}`
                : '/api/courts'

            const method = isEditing ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                fetchCourts()
                resetForm()
            } else {
                alert('Failed to save court')
            }
        } catch (error) {
            console.error('Error saving court:', error)
        }
    }

    const toggleStatus = async (court: Court) => {
        try {
            const res = await fetch(`/api/courts/${court.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...court, isActive: !court.isActive })
            })
            if (res.ok) {
                fetchCourts()
            }
        } catch (error) {
            console.error('Error updating court status:', error)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this court?')) return

        try {
            const res = await fetch(`/api/courts/${id}`, {
                method: 'DELETE'
            })
            
            if (res.ok) {
                fetchCourts()
            } else {
                const data = await res.json()
                alert(data.error || 'Failed to delete court')
            }
        } catch (error) {
            console.error('Error deleting court:', error)
            alert('An unexpected error occurred while deleting the court.')
        }
    }

    const startEdit = (court: Court) => {
        setIsEditing(court.id)
        setFormData({
            name: court.name,
            description: court.description || '',
            pricePerHour: court.pricePerHour,
            weekendPricePerHour: court.weekendPricePerHour || '',
            image: court.image || '',
            isActive: court.isActive
        })
    }

    const resetForm = () => {
        setIsEditing(null)
        setFormData({
            name: '',
            description: '',
            pricePerHour: 0,
            weekendPricePerHour: '',
            image: '',
            isActive: true
        })
    }

    const handleFileUpload = async (file: File) => {
        setIsUploading(true)
        try {
            const uploadData = new FormData()
            uploadData.append('file', file)

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: uploadData
            })

            const data = await res.json()
            if (res.ok && data.url) {
                setFormData(prev => ({ ...prev, image: data.url }))
            } else {
                alert('Failed to upload image')
            }
        } catch (error) {
            console.error('Error uploading image:', error)
            alert('Failed to upload image')
        } finally {
            setIsUploading(false)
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
                                <Link href="/admin" className="text-gray-300 hover:text-white transition-colors">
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
                                <Link href="/admin/courts" className="text-white font-medium border-b-2 border-white pb-1">
                                    Courts
                                </Link>
                                <Link href="/admin/workers" className="text-gray-300 hover:text-white transition-colors">
                                    Workers
                                </Link>
                            </div>
                        </div>
                        <a href="/" className="text-sm text-gray-300 hover:text-white transition-colors">
                            View Site →
                        </a>
                    </div>
                </div>
            </nav>

            <div className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                
                {/* JAM OPERASIONAL */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8 p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">Jam Operasional</h2>
                    <div className="flex gap-4 items-center">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Buka</label>
                            <select 
                                value={draftOpenTime !== null ? draftOpenTime : openTime} 
                                onChange={(e) => setDraftOpenTime(parseInt(e.target.value))}
                                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white min-w-[100px]"
                            >
                                {Array.from({ length: 24 }).map((_, i) => (
                                    <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                                ))}
                            </select>
                        </div>
                        <span className="text-gray-400 mt-5">-</span>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Tutup</label>
                            <select 
                                value={draftCloseTime !== null ? draftCloseTime : closeTime} 
                                onChange={(e) => setDraftCloseTime(parseInt(e.target.value))}
                                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white min-w-[100px]"
                            >
                                {Array.from({ length: 24 }).map((_, i) => (
                                    <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                                ))}
                            </select>
                        </div>
                        {(draftOpenTime !== null || draftCloseTime !== null) && (
                            <button
                                onClick={saveSettings}
                                className="ml-4 mt-5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
                            >
                                Simpan Waktu
                            </button>
                        )}
                    </div>
                </div>

                {/* FASILITAS ARENA */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8 p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Fasilitas Arena</h2>
                        {JSON.stringify(facilities) !== JSON.stringify(draftFacilities) && (
                            <button
                                onClick={saveSettings}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
                            >
                                Simpan Fasilitas
                            </button>
                        )}
                    </div>
                    
                    <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Fasilitas Standar</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {PREDEFINED_FACILITIES.map(fac => {
                                const isSelected = draftFacilities.some(f => f.id === fac.id)
                                return (
                                    <label key={fac.id} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                        <input 
                                            type="checkbox" 
                                            className="w-4 h-4 text-blue-600 rounded"
                                            checked={isSelected}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setDraftFacilities([...draftFacilities, fac])
                                                } else {
                                                    setDraftFacilities(draftFacilities.filter(f => f.id !== fac.id))
                                                }
                                            }}
                                        />
                                        <IconByName name={fac.icon} className={`w-5 h-5 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`} />
                                        <span className={`text-sm font-medium ${isSelected ? 'text-blue-900' : 'text-gray-700'}`}>{fac.name}</span>
                                    </label>
                                )
                            })}
                        </div>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Fasilitas Tambahan (Custom)</h3>
                        <div className="flex flex-wrap gap-3 mb-4">
                            {draftFacilities.filter(f => !PREDEFINED_FACILITIES.some(pf => pf.id === f.id)).map(fac => (
                                <div key={fac.id} className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-full border border-gray-200">
                                    <IconByName name={fac.icon} className="w-4 h-4 text-gray-600" />
                                    <span className="text-sm text-gray-800 font-medium">{fac.name}</span>
                                    <button 
                                        onClick={() => setDraftFacilities(draftFacilities.filter(f => f.id !== fac.id))}
                                        className="text-gray-400 hover:text-red-500 ml-1"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                            {draftFacilities.filter(f => !PREDEFINED_FACILITIES.some(pf => pf.id === f.id)).length === 0 && (
                                <span className="text-sm text-gray-400 italic">Belum ada fasilitas custom.</span>
                            )}
                        </div>
                        
                        <div className="flex gap-2 max-w-sm">
                            <input 
                                type="text"
                                placeholder="Nama fasilitas baru..."
                                className="flex-grow px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                value={newFacilityName}
                                onChange={e => setNewFacilityName(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (newFacilityName.trim()) {
                                            setDraftFacilities([...draftFacilities, { id: 'custom-' + Date.now(), icon: 'CheckCircle', name: newFacilityName.trim() }])
                                            setNewFacilityName('')
                                        }
                                    }
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (newFacilityName.trim()) {
                                        setDraftFacilities([...draftFacilities, { id: 'custom-' + Date.now(), icon: 'CheckCircle', name: newFacilityName.trim() }])
                                        setNewFacilityName('')
                                    }
                                }}
                                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 flex items-center gap-1"
                            >
                                <Plus className="w-4 h-4" /> Tambah
                            </button>
                        </div>
                    </div>
                </div>

                {/* MANAJEMEN TANGGAL SPESIAL */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8 p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">Manajemen Tanggal Spesial & Libur</h2>
                    
                    <form onSubmit={handleAddSpecialDate} className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6 flex flex-col md:flex-row gap-4 items-end">
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Tanggal</label>
                            <input 
                                type="date" 
                                required
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                value={newSpecialDate.date}
                                onChange={e => setNewSpecialDate({...newSpecialDate, date: e.target.value})}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Harga Custom (Opsional)</label>
                            <input 
                                type="number" 
                                placeholder="Biarkan kosong jika default"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50"
                                value={newSpecialDate.priceOverride}
                                onChange={e => setNewSpecialDate({...newSpecialDate, priceOverride: e.target.value})}
                                disabled={newSpecialDate.isClosed}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Catatan</label>
                            <input 
                                type="text" 
                                placeholder="Contoh: Idul Fitri"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                value={newSpecialDate.note}
                                onChange={e => setNewSpecialDate({...newSpecialDate, note: e.target.value})}
                            />
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                            <input 
                                type="checkbox" 
                                id="isClosed"
                                className="w-4 h-4 text-red-600 rounded"
                                checked={newSpecialDate.isClosed}
                                onChange={e => setNewSpecialDate({...newSpecialDate, isClosed: e.target.checked, priceOverride: e.target.checked ? '' : newSpecialDate.priceOverride})}
                            />
                            <label htmlFor="isClosed" className="text-sm font-semibold text-red-700">Tutup Full</label>
                        </div>
                        <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm">
                            Tambah
                        </button>
                    </form>

                    <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Daftar Tanggal Spesial</h3>
                        {specialDates.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {specialDates.map(sd => (
                                    <div key={sd.id} className={`p-3 border rounded-lg flex flex-col relative ${sd.isClosed ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}>
                                        <button 
                                            onClick={() => handleDeleteSpecialDate(sd.id)}
                                            className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                        <span className="font-bold text-gray-900">{new Date(sd.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                        <span className="text-xs text-gray-600 mb-2">{sd.note || 'Tidak ada catatan'}</span>
                                        {sd.isClosed ? (
                                            <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-1 rounded inline-block w-fit">ARENA TUTUP</span>
                                        ) : (
                                            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-1 rounded inline-block w-fit">
                                                {sd.priceOverride ? `Harga: Rp ${formatCurrency(sd.priceOverride)}` : 'Harga Weekend/Default'}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500 italic">Belum ada tanggal spesial yang dikonfigurasi.</p>
                        )}
                    </div>
                </div>

                {/* ARENA LAYOUT GRID */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">Arena Layout Grid</h2>
                            <p className="text-sm text-gray-500 mt-1">Current Layout: {layoutCols} columns x {layoutRows} rows</p>
                        </div>
                        <button 
                            onClick={() => setShowLayoutGrid(!showLayoutGrid)}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-sm font-medium transition-colors"
                        >
                            {showLayoutGrid ? 'Close Layout' : 'Configure Layout'}
                        </button>
                    </div>
                    
                    {showLayoutGrid && (
                        <div className="p-6 bg-gray-50/50">
                            <p className="text-sm text-gray-600 mb-4">Hover and click to define the physical dimension of the courts (max 10x10).</p>
                            <div 
                                className="inline-block border border-gray-200 bg-white p-3 rounded-xl shadow-sm" 
                                onMouseLeave={() => { setHoverCols(0); setHoverRows(0); }}
                            >
                                {Array.from({ length: 10 }).map((_, rIndex) => {
                                    const row = rIndex + 1
                                    return (
                                        <div key={row} className="flex">
                                            {Array.from({ length: 10 }).map((_, cIndex) => {
                                                const col = cIndex + 1
                                                const activeCols = draftCols > 0 ? draftCols : layoutCols
                                                const activeRows = draftRows > 0 ? draftRows : layoutRows
                                                
                                                const isSelected = col <= activeCols && row <= activeRows
                                                const isHovered = col <= hoverCols && row <= hoverRows
                                                return (
                                                    <div
                                                        key={col}
                                                        onMouseEnter={() => { setHoverCols(col); setHoverRows(row); }}
                                                        onClick={() => { setDraftCols(col); setDraftRows(row); }}
                                                        className={`w-8 h-8 m-0.5 border cursor-pointer transition-colors rounded-sm ${
                                                            isHovered ? 'bg-blue-300 border-blue-400' : 
                                                            isSelected ? 'bg-blue-500 border-blue-600 shadow-sm' : 
                                                            'bg-gray-50 border-gray-200 hover:bg-gray-100'
                                                        }`}
                                                    />
                                                )
                                            })}
                                        </div>
                                    )
                                })}
                            </div>
                            
                            <div className="mt-8 border-t border-gray-200 pt-6">
                                <h3 className="text-sm font-bold text-gray-900 mb-3">Exit Door Position</h3>
                                <div className="flex gap-4">
                                    {['top', 'bottom', 'left', 'right'].map((pos) => {
                                        const currentVal = draftExit || exitPosition;
                                        return (
                                            <label key={pos} className={`flex items-center gap-2 cursor-pointer px-4 py-2 border rounded-lg transition-colors ${currentVal === pos ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                                                <input 
                                                    type="radio" 
                                                    name="exitPos" 
                                                    value={pos}
                                                    checked={currentVal === pos}
                                                    onChange={() => setDraftExit(pos)}
                                                    className="hidden"
                                                />
                                                <span className="capitalize font-medium text-sm">{pos}</span>
                                            </label>
                                        )
                                    })}
                                </div>
                            </div>
                            

                            
                            <div className="mt-8 flex items-center justify-between">
                                <div className="font-bold text-gray-700">
                                    {(draftCols > 0 && draftRows > 0) || draftExit ? (
                                        <span className="text-blue-600">
                                            New Configuration Selected 
                                            {draftCols > 0 && ` (${draftCols}x${draftRows})`}
                                            {draftExit && ` (Exit: ${draftExit})`}
                                        </span>
                                    ) : (
                                        <span>Current: {layoutCols} x {layoutRows} (Exit: {exitPosition})</span>
                                    )}
                                    {(hoverCols > 0 || hoverRows > 0) && <span className="text-gray-400 ml-2">Preview: {hoverCols} x {hoverRows}</span>}
                                </div>
                                
                                {((draftCols > 0 && draftRows > 0) || draftExit) && (
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => { setDraftCols(0); setDraftRows(0); setDraftExit(null); }}
                                            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors text-sm"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={saveSettings}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm transition-colors text-sm"
                                        >
                                            Save Configuration
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-900">Add New Court</h2>
                    </div>
                    <div className="p-6">
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Court Name</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={!isEditing ? formData.name : ''}
                                    onChange={e => !isEditing && setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Price Per Hour (IDR)</label>
                                <input
                                    type="number"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={!isEditing ? formData.pricePerHour || '' : ''}
                                    onChange={e => !isEditing && setFormData({ ...formData, pricePerHour: parseInt(e.target.value) || 0 })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Weekend Price (IDR, Optional)</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={!isEditing ? formData.weekendPricePerHour || '' : ''}
                                    onChange={e => !isEditing && setFormData({ ...formData, weekendPricePerHour: e.target.value ? parseInt(e.target.value) : '' })}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={!isEditing ? formData.description : ''}
                                    onChange={e => !isEditing && setFormData({ ...formData, description: e.target.value })}
                                    placeholder="e.g. Lapangan Vinyl Pro"
                                />
                            </div>
                            
                            <div className="md:col-span-2 flex justify-end gap-3 mt-2">
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md transition-colors"
                                    disabled={!!isEditing}
                                >
                                    Add Court
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {isEditing && (
                    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full overflow-hidden">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                                <h2 className="text-xl font-bold text-gray-900">Edit Court</h2>
                                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <div className="p-6">
                                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Court Name</label>
                                        <input
                                            type="text"
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            value={formData.name}
                                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Price Per Hour (IDR)</label>
                                        <input
                                            type="number"
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            value={formData.pricePerHour || ''}
                                            onChange={e => setFormData({ ...formData, pricePerHour: parseInt(e.target.value) || 0 })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Weekend Price (IDR, Optional)</label>
                                        <input
                                            type="number"
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            value={formData.weekendPricePerHour || ''}
                                            onChange={e => setFormData({ ...formData, weekendPricePerHour: e.target.value ? parseInt(e.target.value) : '' })}
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            value={formData.description}
                                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="e.g. Lapangan Vinyl Pro"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Image Upload (Optional)</label>
                                        <div
                                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true) }}
                                            onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false) }}
                                            onDrop={(e) => {
                                                e.preventDefault(); e.stopPropagation(); setIsDragging(false);
                                                const file = e.dataTransfer.files?.[0];
                                                if (file) handleFileUpload(file);
                                            }}
                                            className={`relative flex items-center justify-center p-6 border-2 border-dashed rounded-xl transition-colors ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400 bg-gray-50'}`}
                                        >
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) handleFileUpload(file);
                                                }}
                                                disabled={isUploading}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                                            />
                                            {isUploading ? (
                                                <div className="flex flex-col items-center gap-2">
                                                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                                                    <p className="text-sm font-medium text-blue-600">Uploading...</p>
                                                </div>
                                            ) : formData.image ? (
                                                <div className="flex flex-col items-center gap-2">
                                                    <div className="w-48 h-32 rounded-lg overflow-hidden border shadow-sm">
                                                        <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                                                    </div>
                                                    <p className="text-xs text-gray-500">Click or drag to replace</p>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2 text-gray-500">
                                                    <div className="w-12 h-12 bg-white border rounded-full flex items-center justify-center shadow-sm">
                                                        📸
                                                    </div>
                                                    <p className="text-sm font-medium">Click or drag image here</p>
                                                    <p className="text-xs">PNG, JPG up to 5MB</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="md:col-span-2 flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                                        <button
                                            type="button"
                                            onClick={resetForm}
                                            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md transition-colors"
                                        >
                                            Update Court
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-900">Manage Courts</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Court</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Price/Hour</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 bg-white">
                                {loading ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-12 text-center">
                                            <div className="inline-block w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                                        </td>
                                    </tr>
                                ) : courts.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                                            No courts found
                                        </td>
                                    </tr>
                                ) : (
                                    courts.map((court) => (
                                        <tr key={court.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <button
                                                    onClick={() => toggleStatus(court)}
                                                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                                                        court.isActive 
                                                        ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                                                        : 'bg-red-100 text-red-800 hover:bg-red-200'
                                                    }`}
                                                >
                                                    {court.isActive ? 'Active' : 'Inactive'}
                                                </button>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-bold text-gray-900">{court.name}</div>
                                                <div className="text-xs text-gray-500">{court.description}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900">{formatCurrency(court.pricePerHour)}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => startEdit(court)}
                                                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit"
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(court.id)}
                                                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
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
