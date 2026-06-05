'use client'

import { useState, useEffect } from 'react'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { Eye, EyeOff, Edit, Trash2 } from 'lucide-react'

interface AddOn {
    id: string
    name: string
    price: number
    stock: number
    category: string
    unit: string
    emoji?: string
    image?: string
    isFastCheckout: boolean
}

export default function InventoryPage() {
    const [addons, setAddons] = useState<AddOn[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isEditing, setIsEditing] = useState<string | null>(null)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [formData, setFormData] = useState<Partial<AddOn>>({
        name: '',
        price: 0,
        stock: 0,
        category: 'rental',
        unit: 'pcs',
        emoji: '',
        image: ''
    })

    useEffect(() => {
        fetchAddons()
    }, [])

    const fetchAddons = async () => {
        try {
            const res = await fetch('/api/admin/addons')
            const data = await res.json()
            setAddons(data)
        } catch (error) {
            console.error('Error fetching addons:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleFileUpload = async (file: File) => {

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const url = isEditing
                ? `/api/admin/addons/${isEditing}`
                : '/api/admin/addons'

            const method = isEditing ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                fetchAddons()
                resetForm()
            }
        } catch (error) {
            console.error('Error saving addon:', error)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this item?')) return

        try {
            const res = await fetch(`/api/admin/addons/${id}`, {
                method: 'DELETE'
            })
            if (res.ok) {
                fetchAddons()
            }
        } catch (error) {
            console.error('Error deleting addon:', error)
        }
    }

    const toggleFastCheckout = async (addon: AddOn) => {
        const newValue = !addon.isFastCheckout;
        
        if (newValue) {
            // Validate limits
            const categoryCount = addons.filter(a => a.category === addon.category && a.isFastCheckout).length;
            if (categoryCount >= 3) {
                setError(`Maksimal 3 item "Fast Checkout" untuk kategori ${addon.category === 'rental' ? 'Penyewaan Alat' : 'Barang & Konsumsi'}.`);
                setTimeout(() => setError(null), 4000);
                return;
            }
        }

        try {
            const res = await fetch(`/api/admin/addons/${addon.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...addon, isFastCheckout: newValue })
            })
            if (res.ok) {
                fetchAddons()
            }
        } catch (error) {
            console.error('Error toggling fast checkout:', error)
        }
    }

    const startEdit = (addon: AddOn) => {
        setIsEditing(addon.id)
        setFormData(addon)
        setIsModalOpen(true)
    }

    const startAdd = () => {
        setIsEditing(null)
        setFormData({
            name: '',
            price: 0,
            stock: 0,
            category: 'rental',
            unit: 'pcs',
            emoji: '',
            image: ''
        })
        setIsModalOpen(true)
    }

    const resetForm = () => {
        setIsEditing(null)
        setFormData({
            name: '',
            price: 0,
            stock: 0,
            category: 'rental',
            unit: 'pcs',
            emoji: '',
            image: ''
        })
        setIsModalOpen(false)
    }

    const renderTable = (title: string, filteredAddons: AddOn[], showAddButton = false) => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">{title}</h2>
                {showAddButton && (
                    <button
                        onClick={startAdd}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors flex items-center gap-2"
                    >
                        <span>+</span> Add New Item
                    </button>
                )}
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Item</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Price/Unit</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                        {loading ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center">
                                    <div className="inline-block w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                                </td>
                            </tr>
                        ) : filteredAddons.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                                    No items found in this category
                                </td>
                            </tr>
                        ) : (
                            filteredAddons.map((addon) => (
                                <tr key={addon.id} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            {addon.image ? (
                                                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-gray-200 bg-gray-50">
                                                    <img src={addon.image} alt={addon.name} className="w-full h-full object-cover" />
                                                </div>
                                            ) : addon.emoji ? (
                                                <span className="text-2xl w-10 h-10 flex items-center justify-center bg-gray-50 rounded-lg border border-gray-200">{addon.emoji}</span>
                                            ) : (
                                                <span className="text-2xl w-10 h-10 flex items-center justify-center bg-gray-50 rounded-lg border border-gray-200 text-gray-400">📦</span>
                                            )}
                                            <div className="text-sm font-medium text-gray-900">{addon.name}</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${addon.category === 'rental'
                                            ? 'bg-purple-100 text-purple-800'
                                            : addon.category === 'sale'
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-gray-100 text-gray-800'
                                            }`}>
                                            {addon.category}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-900">{formatCurrency(addon.price)}</div>
                                        <div className="text-xs text-gray-500">per {addon.unit}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className={`text-sm font-bold ${addon.stock < 5 ? 'text-red-600' : 'text-gray-900'
                                            }`}>
                                            {addon.stock}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => toggleFastCheckout(addon)}
                                                title={addon.isFastCheckout ? "Remove from fast checkout" : "Add to fast checkout"}
                                                className={`p-2 rounded-lg transition-colors flex items-center justify-center ${addon.isFastCheckout ? 'text-green-600 bg-green-50 hover:bg-green-100 border border-green-200' : 'text-gray-400 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-600'}`}
                                            >
                                                {addon.isFastCheckout ? <Eye size={18} /> : <EyeOff size={18} />}
                                            </button>
                                            <button
                                                onClick={() => startEdit(addon)}
                                                className="p-2 text-blue-600 bg-white border border-transparent hover:border-blue-200 hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center"
                                            >
                                                <Edit size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(addon.id)}
                                                className="p-2 text-red-600 bg-white border border-transparent hover:border-red-200 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
                                            >
                                                <Trash2 size={18} />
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
    )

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
                                <Link href="/admin/inventory" className="text-white font-medium border-b-2 border-white pb-1">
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
                        <a href="/" className="text-sm text-gray-300 hover:text-white transition-colors">
                            View Site →
                        </a>
                    </div>
                </div>
            </nav>

            <div className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                {error && (
                    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200 border-t-4 border-red-500 flex flex-col items-center text-center">
                            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                                <span className="text-red-500 text-2xl leading-none">⚠️</span>
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Batas Tercapai</h3>
                            <p className="text-sm text-gray-600 mb-6">
                                {error}
                            </p>
                            <button 
                                onClick={() => setError(null)} 
                                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-lg transition-colors"
                            >
                                Mengerti
                            </button>
                        </div>
                    </div>
                )}
                
                {isModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                                <h2 className="text-xl font-bold text-gray-900">
                                    {isEditing ? 'Edit Item' : 'Add New Item'}
                                </h2>
                                <button type="button" onClick={resetForm} className="text-gray-400 hover:text-gray-600 text-xl font-bold">
                                    &times;
                                </button>
                            </div>
                            <div className="p-6 max-h-[80vh] overflow-y-auto">
                                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Item Name</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. Pro Racket"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <select
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.category}
                                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                                >
                                    <option value="rental">Rental Equipment</option>
                                    <option value="sale">For Sale (Consumables)</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Price (IDR)</label>
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.price}
                                    onChange={e => setFormData({ ...formData, price: parseInt(e.target.value) || 0 })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.stock}
                                    onChange={e => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.unit}
                                    onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                    placeholder="e.g. pcs, hours"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Emoji</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.emoji || ''}
                                    onChange={e => setFormData({ ...formData, emoji: e.target.value })}
                                    placeholder="e.g. 🏸"
                                />
                            </div>
                            <div>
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
                                            <div className="w-20 h-20 rounded-lg overflow-hidden border shadow-sm">
                                                <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                                            </div>
                                            <p className="text-xs text-gray-500">Click or drag to replace</p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center gap-2 text-gray-500">
                                            <span className="text-3xl">📸</span>
                                            <p className="text-sm font-medium">Click or drag image here</p>
                                            <p className="text-xs text-gray-400">PNG, JPG up to 5MB</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="md:col-span-2 flex justify-end gap-3 mt-4">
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
                                    {isEditing ? 'Update Item' : 'Add Item'}
                                </button>
                            </div>
                        </form>
                            </div>
                        </div>
                    </div>
                )}

                {renderTable("Rental Items", addons.filter(a => a.category === 'rental'), true)}
                {renderTable("Barang Jualan & Konsumsi", addons.filter(a => a.category === 'sale' || a.category === 'other'))}
                
            </div>
        </div>
    )
}
