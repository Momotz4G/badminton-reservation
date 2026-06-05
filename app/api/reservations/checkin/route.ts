import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
    try {
        const { reservationId } = await request.json()

        if (!reservationId) {
            return NextResponse.json(
                { error: 'Reservation ID is required' },
                { status: 400 }
            )
        }

        const reservation = await prisma.reservation.findUnique({
            where: { id: reservationId },
            include: { payment: true }
        })

        if (!reservation) {
            return NextResponse.json(
                { error: 'Reservation not found' },
                { status: 404 }
            )
        }

        // Only allow check-in if payment is successful
        if (reservation.payment?.status !== 'success') {
            return NextResponse.json(
                { error: 'Payment not completed' },
                { status: 400 }
            )
        }

        // Update status to 'playing'
        const updated = await prisma.reservation.update({
            where: { id: reservationId },
            data: { status: 'playing' }
        })

        return NextResponse.json({ success: true, reservation: updated })
    } catch (error) {
        console.error('Check-in error:', error)
        return NextResponse.json(
            { error: 'Failed to check in' },
            { status: 500 }
        )
    }
}
