import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

export async function GET() {
    try {
        const specialDates = await prisma.specialDate.findMany({
            orderBy: { date: 'asc' }
        })
        return NextResponse.json(specialDates)
    } catch (error) {
        console.error('Error fetching special dates:', error)
        return NextResponse.json({ error: 'Failed to fetch special dates' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await auth()
        const role = session?.user?.role
        if (role !== 'owner' && role !== 'admin' && role !== 'superadmin') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { date, priceOverride, isClosed, note } = body

        if (!date) {
            return NextResponse.json({ error: 'Date is required' }, { status: 400 })
        }

        const specialDate = await prisma.specialDate.upsert({
            where: { date },
            update: {
                priceOverride: priceOverride || null,
                isClosed: isClosed || false,
                note: note || ''
            },
            create: {
                date,
                priceOverride: priceOverride || null,
                isClosed: isClosed || false,
                note: note || ''
            }
        })

        return NextResponse.json(specialDate)
    } catch (error) {
        console.error('Error creating special date:', error)
        return NextResponse.json({ error: 'Failed to create special date' }, { status: 500 })
    }
}
