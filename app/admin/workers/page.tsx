'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Worker {
    id: string
    name: string
    email: string
    phone: string | null
    shiftStart: string | null
    shiftEnd: string | null
    isActive: boolean
    lastActiveAt: string | null
}

export default function WorkersPage() {
    const [workers, setWorkers] = useState<Worker[]>([])
    const [loading, setLoading] = useState(true)
    const [isEditing, setIsEditing] = useState<string | null>(null)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
        shiftStart: '',
        shiftEnd: ''
    })

    useEffect(() => {
        fetchWorkers()
        // Auto-refresh worker status every minute
        const interval = setInterval(fetchWorkers, 60000)
        return () => clearInterval(interval)
    }, [])

    const fetchWorkers = async () => {
        try {
            const res = await fetch('/api/admin/workers')
            const data = await res.json()
            setWorkers(data)
        } catch (error) {
            console.error('Error fetching workers:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const url = isEditing
                ? `/api/admin/workers/${isEditing}`
                : '/api/admin/workers'

            const method = isEditing ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                fetchWorkers()
                resetForm()
            } else {
                alert('Failed to save worker')
            }
        } catch (error) {
            console.error('Error saving worker:', error)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this worker account?')) return

        try {
            const res = await fetch(`/api/admin/workers/${id}`, {
                method: 'DELETE'
            })
            if (res.ok) {
                fetchWorkers()
            }
        } catch (error) {
            console.error('Error deleting worker:', error)
        }
    }

    const startEdit = (worker: Worker) => {
        setIsEditing(worker.id)
        setFormData({
            name: worker.name,
            email: worker.email,
            password: '', // Don't prefill password
            phone: worker.phone || '',
            shiftStart: worker.shiftStart || '',
            shiftEnd: worker.shiftEnd || ''
        })
    }

    const resetForm = () => {
        setIsEditing(null)
        setFormData({
            name: '',
            email: '',
            password: '',
            phone: '',
            shiftStart: '',
            shiftEnd: ''
        })
    }

    const checkIsOnline = (worker: Worker) => {
        if (!worker.isActive || !worker.lastActiveAt) return false
        
        // Consider offline if no heartbeat for 3 minutes
        const lastActive = new Date(worker.lastActiveAt).getTime()
        const now = new Date().getTime()
        return (now - lastActive) < 180000 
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
                                <Link href="/admin/courts" className="text-gray-300 hover:text-white transition-colors">
                                    Courts
                                </Link>
                                <Link href="/admin/workers" className="text-white font-medium border-b-2 border-white pb-1">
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
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-900">
                            {isEditing ? 'Edit Cashier' : 'Add New Cashier'}
                        </h2>
                    </div>
                    <div className="p-6">
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email (Login ID)</label>
                                <input
                                    type="email"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Password {isEditing && <span className="text-gray-400 text-xs">(Leave blank to keep current)</span>}
                                </label>
                                <input
                                    type="password"
                                    required={!isEditing}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                <input
                                    type="tel"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.phone}
                                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shift Start</label>
                                <input
                                    type="time"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.shiftStart}
                                    onChange={e => setFormData({ ...formData, shiftStart: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Shift End</label>
                                <input
                                    type="time"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={formData.shiftEnd}
                                    onChange={e => setFormData({ ...formData, shiftEnd: e.target.value })}
                                />
                            </div>
                            
                            <div className="md:col-span-2 lg:col-span-3 flex justify-end gap-3 mt-4">
                                {isEditing && (
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
                                    >
                                        Cancel
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md transition-colors"
                                >
                                    {isEditing ? 'Update Cashier' : 'Add Cashier'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100">
                        <h2 className="text-xl font-bold text-gray-900">Staff Roster</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Name / Contact</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Shift</th>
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
                                ) : workers.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                                            No workers found
                                        </td>
                                    </tr>
                                ) : (
                                    workers.map((worker) => {
                                        const isOnline = checkIsOnline(worker)
                                        return (
                                            <tr key={worker.id} className="hover:bg-gray-50/50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                                                        isOnline ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                                    }`}>
                                                        <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></span>
                                                        {isOnline ? 'Online' : 'Offline'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-bold text-gray-900">{worker.name}</div>
                                                    <div className="text-xs text-gray-500">{worker.email}</div>
                                                    {worker.phone && <div className="text-xs text-gray-500">📱 {worker.phone}</div>}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {worker.shiftStart && worker.shiftEnd ? (
                                                        <div className="text-sm text-gray-900">
                                                            {worker.shiftStart} - {worker.shiftEnd}
                                                        </div>
                                                    ) : (
                                                        <span className="text-sm text-gray-400">Not set</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => startEdit(worker)}
                                                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Edit"
                                                        >
                                                            ✏️
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(worker.id)}
                                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Delete"
                                                        >
                                                            🗑️
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}
