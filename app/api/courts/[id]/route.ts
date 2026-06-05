import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const court = await prisma.court.findUnique({
            where: { id }
        })

        if (!court) {
            return NextResponse.json(
                { error: 'Court not found' },
                { status: 404 }
            )
        }

        return NextResponse.json(court)
    } catch (error) {
        console.error('Error fetching court:', error)
        return NextResponse.json(
            { error: 'Failed to fetch court' },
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
        const { name, type, description, pricePerHour, weekendPricePerHour, image, isActive } = body

        const court = await prisma.court.update({
            where: { id },
            data: {
                name,
                description,
                pricePerHour: parseInt(pricePerHour),
                weekendPricePerHour: weekendPricePerHour ? parseInt(weekendPricePerHour) : null,
                image,
                isActive
            }
        })

        return NextResponse.json(court)
    } catch (error) {
        console.error('Error updating court:', error)
        return NextResponse.json(
            { error: 'Failed to update court' },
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
        
        // Attempt to hard delete the court
        await prisma.court.delete({
            where: { id }
        })

        return NextResponse.json({ message: 'Court deleted successfully' })
    } catch (error: any) {
        console.error('Error deleting court:', error)
        
        // Prisma error for Foreign Key Constraint failure
        if (error.code === 'P2003') {
            return NextResponse.json(
                { error: 'Tidak bisa menghapus lapangan ini karena sudah memiliki riwayat reservasi. Silakan nonaktifkan status lapangan sebagai gantinya.' },
                { status: 400 }
            )
        }
        
        return NextResponse.json(
            { error: 'Failed to delete court' },
            { status: 500 }
        )
    }
}
