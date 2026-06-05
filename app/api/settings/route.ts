import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    try {
        let settings = await prisma.settings.findUnique({
            where: { id: 'global' }
        })

        if (!settings) {
            settings = await prisma.settings.create({
                data: {
                    id: 'global',
                    courtLayoutCols: 5,
                    courtLayoutRows: 1,
                    exitPosition: 'top',
                    facilities: '[]'
                }
            })
        }

        return NextResponse.json(settings)
    } catch (error) {
        console.error('Error fetching settings:', error)
        return NextResponse.json(
            { error: 'Failed to fetch settings' },
            { status: 500 }
        )
    }
}
