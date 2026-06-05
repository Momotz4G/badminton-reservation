'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils'
import { signOut } from 'next-auth/react'
import { Plus } from 'lucide-react'

interface CashFlowItem {
    id: string
    date: string
    type: 'income' | 'expense'
    category: string
    amount: number
    description: string
}

interface FinancialSummary {
    totalIncome: number
    courtIncome: number
    addOnIncome: number
    totalExpense: number
    netProfit: number
}

export default function ReportsPage() {
    const [period, setPeriod] = useState('month')
    const [summary, setSummary] = useState<FinancialSummary | null>(null)
    const [cashFlow, setCashFlow] = useState<CashFlowItem[]>([])
    const [loading, setLoading] = useState(true)

    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false)
    const [expenseForm, setExpenseForm] = useState({
        category: 'operational',
        amount: '',
        description: ''
    })
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        fetchReports()
    }, [period])

    const fetchReports = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/admin/reports?period=${period}`)
            const data = await res.json()
            if (res.ok) {
                setSummary(data.summary)
                setCashFlow(data.cashFlow)
            }
        } catch (error) {
            console.error('Error fetching reports:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAddExpense = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)
        try {
            const res = await fetch('/api/admin/reports', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...expenseForm,
                    amount: parseInt(expenseForm.amount)
                })
            })
            if (res.ok) {
                setIsExpenseModalOpen(false)
                setExpenseForm({ category: 'operational', amount: '', description: '' })
                fetchReports()
            } else {
                alert('Gagal mencatat pengeluaran')
            }
        } catch (error) {
            console.error(error)
            alert('Terjadi kesalahan')
        } finally {
            setSubmitting(false)
        }
    }

    const handleExport = () => {
        // Simple CSV export for now
        if (cashFlow.length === 0) return alert('Tidak ada data untuk diexport')

        const headers = ['Tanggal', 'Tipe', 'Kategori', 'Deskripsi', 'Jumlah (Rp)']
        const csvData = cashFlow.map(item => [
            formatDate(new Date(item.date), 'dd MMM yyyy HH:mm'),
            item.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
            item.category.toUpperCase(),
            item.description,
            item.amount
        ])

        const csvContent = [
            headers.join(','),
            ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n')

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.setAttribute('href', url)
        link.setAttribute('download', `Laporan_Keuangan_${period}_${Date.now()}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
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
                                <Link href="/admin/inventory/restock" className="text-gray-300 hover:text-white transition-colors">Validasi Restock</Link>
                                <Link href="/admin/reports" className="text-white font-medium border-b-2 border-white pb-1">Laporan</Link>
                                <Link href="/admin/courts" className="text-gray-300 hover:text-white transition-colors">Courts</Link>
                                <Link href="/admin/workers" className="text-gray-300 hover:text-white transition-colors">Workers</Link>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <a href="/" className="text-sm text-gray-300 hover:text-white transition-colors">Lihat Website →</a>
                            <button onClick={() => signOut({ callbackUrl: '/admin/login' })} className="text-sm bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors">Logout</button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Laporan Keuangan & Arus Kas</h1>
                        <p className="text-sm text-gray-500 mt-1">Analisa performa bisnis dan operasional harian.</p>
                    </div>
                    <div className="flex gap-3">
                        <select
                            value={period}
                            onChange={e => setPeriod(e.target.value)}
                            className="bg-white border border-gray-300 rounded-lg px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="today">Hari Ini</option>
                            <option value="week">Minggu Ini</option>
                            <option value="month">Bulan Ini</option>
                            <option value="year">Tahun Ini</option>
                        </select>
                        <button
                            onClick={() => setIsExpenseModalOpen(true)}
                            className="bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                        >
                            <Plus size={16} /> Catat Pengeluaran
                        </button>
                        <button
                            onClick={handleExport}
                            className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                            Download CSV
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-20">
                        <div className="w-10 h-10 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
                    </div>
                ) : summary && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between">
                                <p className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Gross Income</p>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{formatCurrency(summary.totalIncome)}</p>
                                <div className="mt-4 text-xs text-gray-500 flex justify-between">
                                    <span>Lapangan: {formatCurrency(summary.courtIncome)}</span>
                                    <span>Toko: {formatCurrency(summary.addOnIncome)}</span>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-red-100 flex flex-col justify-between">
                                <p className="text-red-500 text-sm font-semibold uppercase tracking-wider">Total Expenses</p>
                                <p className="text-3xl font-bold text-red-600 mt-2">-{formatCurrency(summary.totalExpense)}</p>
                                <p className="mt-4 text-xs text-gray-500">Restock & Operasional</p>
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-green-200 md:col-span-2 flex flex-col justify-between bg-green-50/30">
                                <p className="text-green-700 text-sm font-semibold uppercase tracking-wider">Net Profit (Laba Bersih)</p>
                                <p className="text-4xl font-bold text-green-700 mt-2">{formatCurrency(summary.netProfit)}</p>
                                <p className="mt-4 text-xs text-green-600">Total Pemasukan dikurangi Total Pengeluaran</p>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100">
                                <h2 className="text-lg font-bold text-gray-900">Arus Kas (Cash Flow)</h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Waktu</th>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tipe</th>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Deskripsi</th>
                                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Jumlah (Rp)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 bg-white">
                                        {cashFlow.length === 0 ? (
                                            <tr><td colSpan={4} className="px-6 py-12 text-center text-gray-400">Belum ada transaksi di periode ini.</td></tr>
                                        ) : cashFlow.map((item) => (
                                            <tr key={item.id} className="hover:bg-gray-50/50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {formatDate(new Date(item.date), 'dd MMM HH:mm')}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium uppercase ${
                                                        item.type === 'income' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                                    }`}>
                                                        {item.type === 'income' ? 'IN' : 'OUT'} • {item.category}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-900 truncate max-w-md">
                                                    {item.description}
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap text-right text-sm font-bold ${
                                                    item.type === 'income' ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                    {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </main>

            {/* Expense Form Modal */}
            {isExpenseModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-900">Catat Pengeluaran</h2>
                            <button onClick={() => setIsExpenseModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
                        </div>
                        <form onSubmit={handleAddExpense} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                                <select 
                                    value={expenseForm.category}
                                    onChange={e => setExpenseForm({...expenseForm, category: e.target.value})}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="operational">Operasional (Listrik, Air, dll)</option>
                                    <option value="restock">Kulakan / Restock</option>
                                    <option value="maintenance">Perawatan Lapangan</option>
                                    <option value="salary">Gaji / Honor</option>
                                    <option value="other">Lain-lain</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Total Pengeluaran (Rp)</label>
                                <input 
                                    type="number" required min="1"
                                    value={expenseForm.amount}
                                    onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="Contoh: 150000"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan Tambahan</label>
                                <textarea 
                                    required rows={3}
                                    value={expenseForm.description}
                                    onChange={e => setExpenseForm({...expenseForm, description: e.target.value})}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="Contoh: Beli token listrik bulan Juni"
                                ></textarea>
                            </div>
                            <div className="pt-4 flex gap-3">
                                <button type="button" onClick={() => setIsExpenseModalOpen(false)} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg">Batal</button>
                                <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg disabled:opacity-50">
                                    {submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
