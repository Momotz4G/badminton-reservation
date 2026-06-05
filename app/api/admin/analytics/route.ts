import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { startOfDay, endOfDay, subDays, format } from 'date-fns'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const period = searchParams.get('period') || 'today'

        // Use local timezone by creating dates without time component
        const now = new Date()
        const todayStr = format(now, 'yyyy-MM-dd')
        const today = new Date(todayStr + 'T00:00:00')

        let startDate: Date
        let endDate: Date

        switch (period) {
            case 'today':
                startDate = today
                endDate = new Date(todayStr + 'T23:59:59')
                break
            case 'week':
                startDate = subDays(today, 7)
                endDate = new Date(todayStr + 'T23:59:59')
                break
            case 'month':
                startDate = subDays(today, 30)
                endDate = new Date(todayStr + 'T23:59:59')
                break
            default:
                startDate = today
                endDate = new Date(todayStr + 'T23:59:59')
        }

        // Revenue: sum of confirmed/playing reservations for the date range
        const totalRevenue = await prisma.reservation.aggregate({
            where: {
                status: { in: ['confirmed', 'playing', 'completed'] },
                date: {
                    gte: startDate,
                    lte: endDate
                },
                payment: {
                    status: 'success'
                }
            },
            _sum: {
                totalPrice: true
            }
        })

        // Total reservations for the date range
        const totalReservations = await prisma.reservation.count({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate
                }
            }
        })

        // Confirmed reservations
        const confirmedReservations = await prisma.reservation.count({
            where: {
                status: { in: ['confirmed', 'playing', 'completed'] },
                date: {
                    gte: startDate,
                    lte: endDate
                }
            }
        })

        const pendingPayments = await prisma.payment.count({
            where: {
                status: 'pending'
            }
        })

        const revenueByDay = await prisma.payment.groupBy({
            by: ['paidAt'],
            where: {
                status: 'success',
                paidAt: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: {
                amount: true
            }
        })

        const courtPopularity = await prisma.reservation.groupBy({
            by: ['courtId'],
            where: {
                status: {
                    in: ['confirmed', 'playing', 'completed']
                },
                date: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _count: {
                id: true
            }
        })

        return NextResponse.json({
            totalRevenue: totalRevenue._sum.totalPrice || 0,
            totalReservations,
            confirmedReservations,
            pendingPayments,
            revenueByDay,
            courtPopularity
        })
    } catch (error) {
        console.error('Error fetching analytics:', error)
        return NextResponse.json(
            { error: 'Failed to fetch analytics' },
            { status: 500 }
        )
    }
}
