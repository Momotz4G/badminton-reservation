import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const date = searchParams.get('date')
        const startTime = searchParams.get('startTime')
        const endTime = searchParams.get('endTime')

        const addons = await prisma.addOn.findMany()

        // If no time slot provided, return base stock
        if (!date || !startTime || !endTime) {
            return NextResponse.json(addons)
        }

        // Find all confirmed reservations that overlap with the requested time slot
        const targetDate = new Date(date)
        const startOfDay = new Date(targetDate)
        startOfDay.setHours(0, 0, 0, 0)
        const endOfDay = new Date(targetDate)
        endOfDay.setHours(23, 59, 59, 999)

        const overlappingReservations = await prisma.reservation.findMany({
            where: {
                date: {
                    gte: startOfDay,
                    lte: endOfDay
                },
                OR: [
                    { payment: { status: 'success' } },
                    { status: { in: ['confirmed', 'playing'] } }
                ]
            },
            include: {
                addOns: true
            }
        })

        // Filter reservations that actually overlap with requested time
        const requestStartMin = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1] || '0')
        const requestEndMin = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1] || '0')

        const overlapping = overlappingReservations.filter(res => {
            const resStartMin = parseInt(res.startTime.split(':')[0]) * 60 + parseInt(res.startTime.split(':')[1] || '0')
            const resEndMin = parseInt(res.endTime.split(':')[0]) * 60 + parseInt(res.endTime.split(':')[1] || '0')
            // Check for overlap
            return Math.max(requestStartMin, resStartMin) < Math.min(requestEndMin, resEndMin)
        })

        // Calculate reserved quantities per add-on
        const reservedQuantities: Record<string, number> = {}
        overlapping.forEach(res => {
            res.addOns.forEach(item => {
                reservedQuantities[item.addOnId] = (reservedQuantities[item.addOnId] || 0) + item.quantity
            })
        })

        // Consumables are deducted permanently at time of purchase.
        // We no longer subtract all historical sales on the fly.

        // Calculate available stock based on category
        const addonsWithAvailability = addons.map(addon => {
            // Rental/Equipment uses time-based availability (only count overlapping reservations)
            // Sale/Consumables use permanent deduction (count all sales)
            const isRental = addon.category === 'equipment' || addon.category === 'rental'

            let availableStock: number
            if (isRental) {
                // Time-based: only subtract reservations that overlap with requested time
                availableStock = addon.stock - (reservedQuantities[addon.id] || 0)
            } else {
                // Permanent: stock is already deducted in DB, just return it
                availableStock = addon.stock
            }

            return {
                ...addon,
                availableStock: Math.max(0, availableStock),
                reservedDuringSlot: reservedQuantities[addon.id] || 0
            }
        })

        return NextResponse.json(addonsWithAvailability)
    } catch (error) {
        console.error('Error fetching addons:', error)
        return NextResponse.json(
            { error: 'Gagal mengambil data add-on' },
            { status: 500 }
        )
    }
}
