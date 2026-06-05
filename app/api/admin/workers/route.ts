import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function GET() {
    try {
        const workers = await prisma.admin.findMany({
            where: {
                role: 'cashier'
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                shiftStart: true,
                shiftEnd: true,
                isActive: true,
                lastActiveAt: true,
                createdAt: true
            }
        })
        return NextResponse.json(workers)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch workers' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const hashedPassword = await bcrypt.hash(body.password, 10)

        const worker = await prisma.admin.create({
            data: {
                name: body.name,
                email: body.email,
                password: hashedPassword,
                phone: body.phone,
                shiftStart: body.shiftStart,
                shiftEnd: body.shiftEnd,
                role: 'cashier'
            },
            select: {
                id: true,
                name: true,
                email: true
            }
        })

        return NextResponse.json(worker)
    } catch (error: any) {
        return NextResponse.json(
            { error: error?.message || 'Failed to create worker' },
            { status: 500 }
        )
    }
}
