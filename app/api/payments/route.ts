import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json(
                { error: 'Payment ID is required' },
                { status: 400 }
            )
        }

        const payment = await prisma.payment.findUnique({
            where: { id },
            include: {
                reservation: {
                    include: {
                        court: true,
                        addOns: {
                            include: {
                                addOn: true
                            }
                        }
                    }
                }
            }
        })

        if (!payment) {
            return NextResponse.json(
                { error: 'Payment not found' },
                { status: 404 }
            )
        }

        return NextResponse.json(payment)
    } catch (error) {
        console.error('Error fetching payment:', error)
        return NextResponse.json(
            { error: 'Failed to fetch payment' },
            { status: 500 }
        )
    }
}
