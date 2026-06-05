import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { parseISO, startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const courtId = searchParams.get('courtId')
        const date = searchParams.get('date')

        if (!date) {
            return NextResponse.json(
                { error: 'Date is required' },
                { status: 400 }
            )
        }

        const targetDate = parseISO(date)
        const whereClause: any = {
            date: {
                gte: startOfDay(targetDate),
                lte: endOfDay(targetDate)
            },
            // Include all reservations that are not cancelled
            // Either has successful payment OR has pending/confirmed status
            OR: [
                { payment: { status: 'success' } },
                { status: { in: ['pending', 'confirmed', 'playing'] } }
            ]
        }

        if (courtId) {
            whereClause.courtId = courtId
        }

        const reservations = await prisma.reservation.findMany({
            where: whereClause,
            select: {
                courtId: true,
                startTime: true,
                endTime: true,
                status: true,
                payment: { select: { status: true } }
            }
        })

        // Group by courtId
        const bookingsByCourt: Record<string, { start: string; end: string }[]> = {}
        reservations.forEach(r => {
            if (!bookingsByCourt[r.courtId]) bookingsByCourt[r.courtId] = []
            bookingsByCourt[r.courtId].push({ start: r.startTime, end: r.endTime })
        })

        return NextResponse.json({
            date,
            bookings: bookingsByCourt
        })
    } catch (error) {
        console.error('Error checking availability:', error)
        return NextResponse.json(
            { error: 'Failed to check availability' },
            { status: 500 }
        )
    }
}
