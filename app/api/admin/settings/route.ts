import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

export async function PUT(request: Request) {
    try {
        const session = await auth()
        const role = session?.user?.role
        if (role !== 'owner' && role !== 'admin' && role !== 'superadmin') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { courtLayoutCols, courtLayoutRows, exitPosition, openTime, closeTime, facilities } = body

        const settings = await prisma.settings.upsert({
            where: { id: 'global' },
            update: {
                courtLayoutCols,
                courtLayoutRows,
                openTime,
                closeTime,
                ...(exitPosition ? { exitPosition } : {}),
                ...(facilities !== undefined ? { facilities } : {})
            },
            create: {
                id: 'global',
                courtLayoutCols,
                courtLayoutRows,
                openTime: openTime ?? 6,
                closeTime: closeTime ?? 23,
                exitPosition: exitPosition || 'top',
                facilities: facilities || '[]'
            }
        })

        return NextResponse.json(settings)
    } catch (error) {
        console.error('Error updating settings:', error)
        return NextResponse.json(
            { error: 'Failed to update settings' },
            { status: 500 }
        )
    }
}
