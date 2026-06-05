'use client'

import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { formatCurrency } from '@/lib/utils'

interface Product {
    id: string
    name: string
    description: string
    price: number
    stock: number
    availableStock: number
    unit: string
    category: string
    image?: string | null
    emoji?: string | null
}

interface CartItem {
    product: Product
    quantity: number
}

export default function ShopPage() {
    const [products, setProducts] = useState<Product[]>([])
    const [cart, setCart] = useState<CartItem[]>([])
    const [loading, setLoading] = useState(true)
    const [checkout, setCheckout] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    // Customer info
    const [customerName, setCustomerName] = useState('')
    const [customerPhone, setCustomerPhone] = useState('')
    const [customerEmail, setCustomerEmail] = useState('')

    useEffect(() => {
        fetchProducts()
    }, [])

    const fetchProducts = async () => {
        try {
            const response = await fetch('/api/shop')
            const data = await response.json()
            setProducts(data)
        } catch (error) {
            console.error('Error fetching products:', error)
        } finally {
            setLoading(false)
        }
    }

    const addToCart = (product: Product) => {
        const existing = cart.find(item => item.product.id === product.id)
        if (existing) {
            if (existing.quantity < product.availableStock) {
                setCart(cart.map(item =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                ))
            } else {
                alert('Stok tidak mencukupi!')
            }
        } else {
            if (product.availableStock > 0) {
                setCart([...cart, { product, quantity: 1 }])
            } else {
                alert('Stok habis!')
            }
        }
    }

    const removeFromCart = (productId: string) => {
        setCart(cart.filter(item => item.product.id !== productId))
    }

    const updateQuantity = (productId: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(productId)
            return
        }
        const item = cart.find(i => i.product.id === productId)
        if (item && quantity > item.product.availableStock) {
            alert('Stok tidak mencukupi!')
            return
        }
        setCart(cart.map(item =>
            item.product.id === productId
                ? { ...item, quantity }
                : item
        ))
    }

    const getTotalPrice = () => {
        return cart.reduce((total, item) => total + item.product.price * item.quantity, 0)
    }

    const handleCheckout = async (e: React.FormEvent) => {
        e.preventDefault()
        if (cart.length === 0) {
            alert('Keranjang kosong!')
            return
        }
        if (!customerName || !customerPhone) {
            alert('Nama dan No. HP wajib diisi!')
            return
        }

        setSubmitting(true)
        try {
            const response = await fetch('/api/shop', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customerName,
                    customerPhone,
                    customerEmail,
                    items: cart.map(item => ({
                        addOnId: item.product.id,
                        quantity: item.quantity
                    }))
                })
            })

            const data = await response.json()
            if (response.ok) {
                // Redirect to payment page
                window.location.href = `/payment/${data.payment.id}`
            } else {
                alert(data.error || 'Gagal membuat pesanan')
            }
        } catch (error) {
            console.error('Checkout error:', error)
            alert('Terjadi kesalahan')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar />

            <main className="max-w-7xl mx-auto px-4 py-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Toko</h1>
                <p className="text-gray-600 mb-8">Beli perlengkapan badminton tanpa perlu reservasi</p>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Products Grid */}
                    <div className="lg:col-span-2">
                        {loading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                                <p className="mt-4 text-gray-600">Memuat produk...</p>
                            </div>
                        ) : products.length === 0 ? (
                            <div className="text-center py-12 bg-white rounded-xl">
                                <p className="text-gray-500">Tidak ada produk tersedia</p>
                            </div>
                        ) : (
                            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {products.map(product => (
                                    <div key={product.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                        <div className="aspect-square bg-gray-100 rounded-lg mb-3 flex items-center justify-center text-4xl overflow-hidden relative">
                                            {product.image ? (
                                                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                            ) : (
                                                product.name.toLowerCase().includes('shuttle') ? '🏸' :
                                                product.name.toLowerCase().includes('air') || product.name.toLowerCase().includes('mineral') ? '💧' :
                                                product.name.toLowerCase().includes('grip') ? '🎾' : '📦'
                                            )}
                                        </div>
                                        <h3 className="font-semibold text-gray-900 mb-1">{product.name}</h3>
                                        {product.description && (
                                            <p className="text-sm text-gray-500 mb-2 line-clamp-2">{product.description}</p>
                                        )}
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="font-bold text-blue-600">{formatCurrency(product.price)}</span>
                                            <span className="text-xs text-gray-500">Stok: {product.availableStock}</span>
                                        </div>
                                        <button
                                            onClick={() => addToCart(product)}
                                            disabled={product.availableStock <= 0}
                                            className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${product.availableStock > 0
                                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                                }`}
                                        >
                                            {product.availableStock > 0 ? '+ Keranjang' : 'Stok Habis'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Cart Sidebar */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 sticky top-24">
                            <div className="p-4 border-b border-gray-100">
                                <h2 className="font-bold text-gray-900 flex items-center gap-2">
                                    🛒 Keranjang
                                    {cart.length > 0 && (
                                        <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                                            {cart.reduce((sum, item) => sum + item.quantity, 0)}
                                        </span>
                                    )}
                                </h2>
                            </div>

                            {cart.length === 0 ? (
                                <div className="p-8 text-center text-gray-500">
                                    <p>Keranjang kosong</p>
                                </div>
                            ) : !checkout ? (
                                <>
                                    <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
                                        {cart.map(item => (
                                            <div key={item.product.id} className="flex items-center gap-3">
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-gray-900">{item.product.name}</p>
                                                    <p className="text-xs text-gray-500">{formatCurrency(item.product.price)}</p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                                        className="w-6 h-6 rounded bg-gray-100 text-gray-600 hover:bg-gray-200"
                                                    >
                                                        -
                                                    </button>
                                                    <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                                                    <button
                                                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                                        className="w-6 h-6 rounded bg-gray-100 text-gray-600 hover:bg-gray-200"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="p-4 border-t border-gray-100">
                                        <div className="flex justify-between mb-4">
                                            <span className="font-medium text-gray-700">Total</span>
                                            <span className="font-bold text-lg text-blue-600">{formatCurrency(getTotalPrice())}</span>
                                        </div>
                                        <button
                                            onClick={() => setCheckout(true)}
                                            className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                                        >
                                            Checkout
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <form onSubmit={handleCheckout} className="p-4 space-y-4">
                                    <button
                                        type="button"
                                        onClick={() => setCheckout(false)}
                                        className="text-sm text-blue-600 hover:underline"
                                    >
                                        ← Kembali ke keranjang
                                    </button>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Nama *</label>
                                        <input
                                            type="text"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="Nama Anda"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">No. HP *</label>
                                        <input
                                            type="tel"
                                            value={customerPhone}
                                            onChange={(e) => setCustomerPhone(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="08xxxxxxxxxx"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                        <input
                                            type="email"
                                            value={customerEmail}
                                            onChange={(e) => setCustomerEmail(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            placeholder="email@contoh.com"
                                        />
                                    </div>

                                    <div className="border-t border-gray-100 pt-4">
                                        <div className="flex justify-between mb-4">
                                            <span className="font-medium text-gray-700">Total</span>
                                            <span className="font-bold text-lg text-blue-600">{formatCurrency(getTotalPrice())}</span>
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                                        >
                                            {submitting ? 'Memproses...' : 'Bayar Sekarang'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    )
}
