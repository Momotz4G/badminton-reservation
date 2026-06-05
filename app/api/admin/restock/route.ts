import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const requests = await prisma.restockRequest.findMany({
            include: {
                addon: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        })
        return NextResponse.json(requests)
    } catch (error) {
        console.error('Error fetching restock requests:', error)
        return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { addonId, requestedQty, requestedBy, notes } = body

        if (!addonId || !requestedQty || !requestedBy) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const newRequest = await prisma.restockRequest.create({
            data: {
                addonId,
                requestedQty: parseInt(requestedQty),
                requestedBy,
                notes,
                status: 'pending_approval'
            },
            include: {
                addon: true
            }
        })

        return NextResponse.json(newRequest)
    } catch (error) {
        console.error('Error creating restock request:', error)
        return NextResponse.json({ error: 'Failed to create request' }, { status: 500 })
    }
}
