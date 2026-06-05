import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month' // 'today', 'week', 'month', 'year'

    const now = new Date()
    let startDate = new Date()
    startDate.setHours(0, 0, 0, 0)

    if (period === 'week') {
        startDate.setDate(now.getDate() - now.getDay())
    } else if (period === 'month') {
        startDate.setDate(1)
    } else if (period === 'year') {
        startDate.setMonth(0, 1)
    }

    try {
        // 1. Get all successful payments within period to calculate INCOME
        const payments = await prisma.payment.findMany({
            where: {
                status: 'success',
                paidAt: { gte: startDate }
            },
            include: {
                reservation: true
            }
        })

        let totalIncome = 0
        let courtIncome = 0
        let addOnIncome = 0

        const incomeTransactions = payments.map(p => {
            totalIncome += p.amount
            if (p.reservation) {
                courtIncome += p.reservation.courtPrice || 0
                addOnIncome += p.reservation.addOnPrice || 0
                // Fallback for old records before we split courtPrice and addOnPrice
                if (p.reservation.courtPrice === 0 && p.reservation.addOnPrice === 0) {
                    courtIncome += p.amount
                }
            } else {
                // If there's no reservation linked (unlikely in current schema), just dump to court
                courtIncome += p.amount
            }

            return {
                id: p.id,
                date: p.paidAt || p.createdAt,
                type: 'income',
                category: p.paymentMethod || 'QRIS',
                amount: p.amount,
                description: `Pemasukan: #${p.invoiceNumber}`
            }
        })

        // 2. Get all expenses within period
        const expensesData = await prisma.expense.findMany({
            where: {
                date: { gte: startDate }
            },
            orderBy: {
                date: 'desc'
            }
        })

        let totalExpense = 0
        const expenseTransactions = expensesData.map(e => {
            totalExpense += e.amount
            return {
                id: e.id,
                date: e.date,
                type: 'expense',
                category: e.category,
                amount: e.amount,
                description: e.description
            }
        })

        // 3. Combine into a cash flow timeline
        const cashFlow = [...incomeTransactions, ...expenseTransactions].sort((a, b) => 
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )

        const netProfit = totalIncome - totalExpense

        return NextResponse.json({
            summary: {
                totalIncome,
                courtIncome,
                addOnIncome,
                totalExpense,
                netProfit
            },
            cashFlow
        })

    } catch (error) {
        console.error('Error generating financial report:', error)
        return NextResponse.json(
            { error: 'Gagal membuat laporan keuangan' },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { category, amount, description } = body

        if (!category || !amount || !description) {
            return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
        }

        const expense = await prisma.expense.create({
            data: {
                category,
                amount: parseInt(amount),
                description,
                recordedBy: 'Admin'
            }
        })

        return NextResponse.json(expense)
    } catch (error) {
        console.error('Error creating expense:', error)
        return NextResponse.json({ error: 'Gagal mencatat pengeluaran' }, { status: 500 })
    }
}
