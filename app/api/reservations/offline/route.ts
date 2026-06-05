import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateTimeSlots, calculateDuration } from '@/lib/utils'

// Create offline reservation (cashier-created, already paid via cash)
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { courtId, guestName, guestPhone, date, startTime, endTime, paymentMethod = 'cash' } = body

        if (!courtId || !guestName || !date || !startTime || !endTime) {
            return NextResponse.json(
                { error: 'Semua field wajib diisi' },
                { status: 400 }
            )
        }

        // Get court info
        const court = await prisma.court.findUnique({ where: { id: courtId } })
        if (!court) {
            return NextResponse.json(
                { error: 'Lapangan tidak ditemukan' },
                { status: 404 }
            )
        }

        // Check for conflicts
        const targetDate = new Date(date)
        const startOfDay = new Date(targetDate)
        startOfDay.setHours(0, 0, 0, 0)
        const endOfDay = new Date(targetDate)
        endOfDay.setHours(23, 59, 59, 999)

        const existingReservations = await prisma.reservation.findMany({
            where: {
                courtId,
                date: { gte: startOfDay, lte: endOfDay },
                status: { in: ['pending', 'confirmed', 'playing'] }
            }
        })

        // Check overlap
        const startMin = parseInt(startTime.split(':')[0]) * 60
        const endMin = parseInt(endTime.split(':')[0]) * 60

        for (const res of existingReservations) {
            const resStartMin = parseInt(res.startTime.split(':')[0]) * 60
            const resEndMin = parseInt(res.endTime.split(':')[0]) * 60

            if (Math.max(startMin, resStartMin) < Math.min(endMin, resEndMin)) {
                return NextResponse.json(
                    { error: 'Jam yang dipilih sudah terisi' },
                    { status: 409 }
                )
            }
        }

        // Calculate duration and price
        const duration = calculateDuration(startTime, endTime)
        const courtPrice = court.pricePerHour * duration
        const addOnPrice = 0
        const totalPrice = courtPrice + addOnPrice

        // Generate invoice number and booking code
        const invoiceNumber = `OFF-${Date.now()}`
        const bookingCode = Array.from({ length: 8 }, () =>
            'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]
        ).join('')

        // Create reservation with confirmed status and success payment
        const reservation = await prisma.$transaction(async (tx) => {
            // 1. Create the reservation
            const res = await tx.reservation.create({
                data: {
                    bookingCode,
                    courtId,
                    guestName,
                    guestPhone: guestPhone || '-',
                    date: targetDate,
                    startTime,
                    endTime,
                    duration,
                    courtPrice,
                    addOnPrice,
                    totalPrice,
                    status: 'confirmed',
                    payment: {
                        create: {
                            amount: totalPrice,
                            invoiceNumber,
                            paymentMethod,
                            qrisCode: paymentMethod.toUpperCase(),
                            status: 'success',
                            paidAt: new Date(),
                            expiresAt: new Date()
                        }
                    }
                    // Note: If offline bookings support add-ons, we would create them here
                    // and decrement stock similarly to midtrans webhook. 
                    // Currently offline bookings only have court price.
                },
                include: {
                    court: true,
                    payment: true
                }
            })
            return res
        })

        return NextResponse.json(reservation)
    } catch (error) {
        console.error('Error creating offline reservation:', error)
        return NextResponse.json(
            { error: 'Gagal membuat reservasi' },
            { status: 500 }
        )
    }
}
