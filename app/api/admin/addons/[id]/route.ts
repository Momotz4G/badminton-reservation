import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const body = await request.json()

        const addon = await prisma.addOn.update({
            where: { id },
            data: {
                name: body.name,
                price: parseInt(body.price),
                stock: parseInt(body.stock),
                category: body.category,
                unit: body.unit,
                emoji: body.emoji,
                image: body.image,
                isFastCheckout: body.isFastCheckout !== undefined ? body.isFastCheckout : undefined
            }
        })
        return NextResponse.json(addon)
    } catch (error) {
        console.error('Error updating addon:', error)
        return NextResponse.json({ error: 'Failed to update addon' }, { status: 500 })
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        await prisma.addOn.delete({ where: { id } })
        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting addon:', error)
        return NextResponse.json({ error: 'Failed to delete addon' }, { status: 500 })
    }
}
