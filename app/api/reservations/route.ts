import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateQRISCode } from '@/lib/payment'
import { generateInvoiceNumber } from '@/lib/invoice'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const phone = searchParams.get('phone')
    const email = searchParams.get('email')
    const bookingCode = searchParams.get('bookingCode')

    try {
        const where: any = {}
        if (phone || email || bookingCode) {
            where.OR = [
                { guestPhone: phone || undefined },
                { guestEmail: email || undefined },
                { bookingCode: bookingCode || undefined }
            ].filter(condition => Object.values(condition)[0] !== undefined)
        }

        const reservations = await prisma.reservation.findMany({
            where,
            include: {
                court: true,
                payment: true,
                addOns: {
                    include: {
                        addOn: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return NextResponse.json(reservations)
    } catch (error) {
        return NextResponse.json(
            { error: 'Gagal mengambil data reservasi' },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const {
            courtId,
            guestName,
            guestPhone,
            guestEmail,
            date,
            startTime,
            endTime,
            duration,
            addOns = [] // Array of { id: string, quantity: number }
        } = body

        // 1. Calculate Total Price Server-Side
        const court = await prisma.court.findUnique({ where: { id: courtId } })
        if (!court) {
            return NextResponse.json({ error: 'Lapangan tidak ditemukan' }, { status: 404 })
        }

        let pricePerHour = court.pricePerHour
        
        const dateObj = new Date(date)
        const day = dateObj.getDay()
        const isWeekend = day === 0 || day === 6

        const specialDate = await prisma.specialDate.findUnique({ where: { date } })
        
        if (specialDate) {
            if (specialDate.isClosed) {
                return NextResponse.json({ error: 'Arena tutup pada tanggal tersebut' }, { status: 400 })
            }
            if (specialDate.priceOverride !== null) {
                pricePerHour = specialDate.priceOverride
            } else if (court.weekendPricePerHour !== null) {
                // If it's a special date but no override is provided, treat it like a weekend
                pricePerHour = court.weekendPricePerHour
            }
        } else if (isWeekend && court.weekendPricePerHour !== null) {
            // Normal Weekend check
            pricePerHour = court.weekendPricePerHour
        }

        const courtPrice = pricePerHour * duration
        let calculatedTotal = courtPrice
        let addOnPrice = 0

        // Calculate Add-ons
        let dbAddOns: any[] = []
        if (addOns.length > 0) {
            const addOnIds = addOns.map((a: any) => a.id)
            dbAddOns = await prisma.addOn.findMany({ where: { id: { in: addOnIds } } })

            for (const item of addOns) {
                const dbItem = dbAddOns.find(a => a.id === item.id)
                if (dbItem) {
                    const itemTotal = dbItem.price * item.quantity
                    addOnPrice += itemTotal
                    calculatedTotal += itemTotal
                }
            }
        }

        // Generate booking code (8 uppercase letters)
        const bookingCode = Array.from({ length: 8 }, () =>
            'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]
        ).join('')

        // 2. Create Reservation
        const reservation = await prisma.reservation.create({
            data: {
                bookingCode,
                courtId,
                guestName,
                guestPhone,
                guestEmail,
                date: new Date(date),
                startTime,
                endTime,
                duration,
                courtPrice,
                addOnPrice,
                totalPrice: calculatedTotal,
                status: 'pending',
                addOns: {
                    create: addOns.map((item: any) => ({
                        addOnId: item.id,
                        quantity: item.quantity
                    }))
                }
            },
            include: {
                court: true,
                addOns: {
                    include: { addOn: true }
                }
            }
        })

        // 3. Generate Invoice & Payment
        const invoiceNumber = generateInvoiceNumber()

        // Generate Midtrans payment (with fallback if API fails)
        let qrImageUrl = ''
        let checkoutUrl = ''
        let midtransRefId = ''

        try {
            const midtransResponse = await generateQRISCode(
                reservation.id,
                calculatedTotal,
                guestName,
                guestEmail || '',
                guestPhone,
                ''
            )
            qrImageUrl = midtransResponse.qrImageUrl
            checkoutUrl = midtransResponse.checkoutUrl
            midtransRefId = midtransResponse.refId
        } catch (midtransError) {
            console.error('Midtrans failed, continuing without checkout URL:', midtransError)
            // Continue without checkout URL - user can use manual payment or retry
        }

        const payment = await prisma.payment.create({
            data: {
                reservationId: reservation.id,
                amount: calculatedTotal,
                invoiceNumber,
                qrisCode: qrImageUrl || null,
                checkoutUrl: checkoutUrl || null,
                violetRefId: midtransRefId || null,
                expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes expiry for Midtrans
            }
        })

        return NextResponse.json({
            reservation,
            payment,
            qris: qrImageUrl,
            checkoutUrl: checkoutUrl
        })

    } catch (error) {
        console.error('Reservation Error:', error)
        return NextResponse.json(
            { error: 'Gagal membuat reservasi' },
            { status: 500 }
        )
    }
}
