import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateQRISCode } from '@/lib/payment'

// Generate invoice number
function generateInvoiceNumber() {
    const date = new Date()
    const dateStr = date.toISOString().slice(2, 10).replace(/-/g, '')
    const random = Math.floor(1000 + Math.random() * 9000)
    return `SHOP-${dateStr}-${random}`
}

// GET: Fetch consumables (category = 'sale')
export async function GET() {
    try {
        const addons = await prisma.addOn.findMany({
            where: {
                category: 'sale'
            },
            orderBy: { name: 'asc' }
        })

        // Calculate sold quantities for consumables
        const soldItems = await prisma.reservationAddOn.findMany({
            where: {
                addOn: { category: 'sale' },
                reservation: {
                    OR: [
                        { status: { in: ['confirmed', 'playing', 'completed'] } },
                        { payment: { status: 'success' } }
                    ]
                }
            }
        })

        const soldQuantities: Record<string, number> = {}
        for (const item of soldItems) {
            soldQuantities[item.addOnId] = (soldQuantities[item.addOnId] || 0) + item.quantity
        }

        const productsWithStock = addons.map(addon => ({
            id: addon.id,
            name: addon.name,
            description: '',
            price: addon.price,
            stock: addon.stock,
            availableStock: Math.max(0, addon.stock - (soldQuantities[addon.id] || 0)),
            unit: addon.unit,
            category: addon.category,
            image: addon.image,
            emoji: addon.emoji
        }))

        return NextResponse.json(productsWithStock)
    } catch (error) {
        console.error('Shop GET error:', error)
        return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 })
    }
}

// POST: Create shop order
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { customerName, customerPhone, customerEmail, items } = body

        if (!customerName || !customerPhone || !items || items.length === 0) {
            return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
        }

        // Calculate total
        let total = 0
        const itemDetails: { addOnId: string; quantity: number; price: number }[] = []

        for (const item of items) {
            const addon = await prisma.addOn.findUnique({ where: { id: item.addOnId } })
            if (!addon) {
                return NextResponse.json({ error: `Produk tidak ditemukan: ${item.addOnId}` }, { status: 400 })
            }
            total += addon.price * item.quantity
            itemDetails.push({
                addOnId: addon.id,
                quantity: item.quantity,
                price: addon.price
            })
        }

        // Create a dummy court for shop orders (we'll use the first court)
        const court = await prisma.court.findFirst({ orderBy: { name: 'asc' } })
        if (!court) {
            return NextResponse.json({ error: 'Tidak ada lapangan terdaftar' }, { status: 500 })
        }

        // Create a shop "reservation" (type: shop, no actual court booking)
        const now = new Date()
        const localDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T00:00:00.000Z`

        const reservation = await prisma.reservation.create({
            data: {
                courtId: court.id,
                date: new Date(localDateStr),
                startTime: '00:00',
                endTime: '00:00',
                duration: 0,
                status: 'pending',
                guestName: customerName,
                guestPhone: customerPhone,
                guestEmail: customerEmail,
                totalPrice: total,
                bookingCode: `SHOP-${Date.now().toString(36).toUpperCase()}`,
                addOns: {
                    create: itemDetails.map(item => ({
                        addOnId: item.addOnId,
                        quantity: item.quantity
                    }))
                }
            }
        })

        // Generate payment
        const invoiceNumber = generateInvoiceNumber()

        // Try Midtrans payment
        let qrImageUrl = ''
        let checkoutUrl = ''
        let midtransRefId = ''

        try {
            const midtransResponse = await generateQRISCode(
                reservation.id,
                total,
                customerName,
                customerEmail || '',
                customerPhone,
                ''
            )
            qrImageUrl = midtransResponse.qrImageUrl
            checkoutUrl = midtransResponse.checkoutUrl
            midtransRefId = midtransResponse.refId
        } catch (midtransError) {
            console.error('Midtrans failed for shop order:', midtransError)
        }

        const payment = await prisma.payment.create({
            data: {
                reservationId: reservation.id,
                amount: total,
                invoiceNumber,
                qrisCode: qrImageUrl || null,
                checkoutUrl: checkoutUrl || null,
                violetRefId: midtransRefId || null,
                expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
            }
        })

        return NextResponse.json({
            reservation,
            payment,
            qris: qrImageUrl,
            checkoutUrl
        })

    } catch (error) {
        console.error('Shop POST error:', error)
        return NextResponse.json({ error: 'Gagal membuat pesanan' }, { status: 500 })
    }
}
