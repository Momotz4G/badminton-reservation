import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const body = await request.json()
        const updateData: any = {
            name: body.name,
            email: body.email,
            phone: body.phone,
            shiftStart: body.shiftStart,
            shiftEnd: body.shiftEnd,
        }

        if (body.password) {
            updateData.password = await bcrypt.hash(body.password, 10)
        }

        const worker = await prisma.admin.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true
            }
        })

        return NextResponse.json(worker)
    } catch (error) {
        return NextResponse.json(
            { error: 'Failed to update worker' },
            { status: 500 }
        )
    }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        await prisma.admin.delete({
            where: { id }
        })
        return NextResponse.json({ success: true })
    } catch (error) {
        return NextResponse.json(
            { error: 'Failed to delete worker' },
            { status: 500 }
        )
    }
}
