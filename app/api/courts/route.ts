import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    try {
        const courts = await prisma.court.findMany()
        return NextResponse.json(courts)
    } catch (error: any) {
        return NextResponse.json(
            { error: error?.message || 'Gagal mengambil data lapangan', details: error },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const court = await prisma.court.create({
            data: {
                name: body.name,
                description: body.description,
                pricePerHour: parseInt(body.pricePerHour),
                weekendPricePerHour: body.weekendPricePerHour ? parseInt(body.weekendPricePerHour) : null,
                image: body.image || null,
                isActive: true
            }
        })
        return NextResponse.json(court)
    } catch (error) {
        return NextResponse.json(
            { error: 'Gagal membuat lapangan' },
            { status: 500 }
        )
    }
}
