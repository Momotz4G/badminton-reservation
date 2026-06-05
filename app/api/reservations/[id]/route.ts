import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const reservation = await prisma.reservation.findUnique({
            where: { id },
            include: {
                court: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true
                    }
                },
                payment: true
            }
        })

        if (!reservation) {
            return NextResponse.json(
                { error: 'Reservation not found' },
                { status: 404 }
            )
        }

        return NextResponse.json(reservation)
    } catch (error) {
        console.error('Error fetching reservation:', error)
        return NextResponse.json(
            { error: 'Failed to fetch reservation' },
            { status: 500 }
        )
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const body = await request.json()
        const { status } = body

        const reservation = await prisma.reservation.update({
            where: { id },
            data: { status }
        })

        return NextResponse.json(reservation)
    } catch (error) {
        console.error('Error updating reservation:', error)
        return NextResponse.json(
            { error: 'Failed to update reservation' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        await prisma.reservation.update({
            where: { id },
            data: { status: 'cancelled' }
        })

        return NextResponse.json({ message: 'Reservation cancelled successfully' })
    } catch (error) {
        console.error('Error cancelling reservation:', error)
        return NextResponse.json(
            { error: 'Failed to cancel reservation' },
            { status: 500 }
        )
    }
}
