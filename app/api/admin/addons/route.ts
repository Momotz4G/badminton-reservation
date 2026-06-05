import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
    try {
        const addons = await prisma.addOn.findMany({
            orderBy: { name: 'asc' }
        })
        return NextResponse.json(addons)
    } catch (error) {
        console.error('Error fetching addons:', error)
        return NextResponse.json({ error: 'Failed to fetch addons' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const addon = await prisma.addOn.create({
            data: {
                name: body.name,
                price: parseInt(body.price),
                stock: parseInt(body.stock),
                category: body.category,
                unit: body.unit,
                emoji: body.emoji,
                image: body.image,
                isFastCheckout: body.isFastCheckout || false
            }
        })
        return NextResponse.json(addon)
    } catch (error) {
        console.error('Error creating addon:', error)
        return NextResponse.json({ error: 'Failed to create addon' }, { status: 500 })
    }
}
