import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendBookingConfirmation } from '@/lib/whatsapp'
import { createInvoiceData } from '@/lib/invoice'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { paymentId, status } = body

        if (!paymentId || !status) {
            return NextResponse.json(
                { error: 'Payment ID and status are required' },
                { status: 400 }
            )
        }

        const payment = await prisma.payment.findUnique({
            where: { id: paymentId },
            include: {
                reservation: {
                    include: {
                        court: true,
                        user: true,
                        addOns: {
                            include: { addOn: true }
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

        if (status === 'success') {
            await prisma.$transaction(async (tx) => {
                // 1. Update payment status
                await tx.payment.update({
                    where: { id: paymentId },
                    data: {
                        status: 'success',
                        paidAt: new Date()
                    }
                })

                // 2. Update reservation status
                await tx.reservation.update({
                    where: { id: payment.reservationId },
                    data: {
                        status: 'confirmed'
                    }
                })

                // 3. Deduct stock for consumables permanently
                const addonsToUpdate = payment.reservation.addOns.filter(a => a.addOn.category === 'sale')
                for (const a of addonsToUpdate) {
                    await tx.addOn.update({
                        where: { id: a.addOnId },
                        data: {
                            stock: {
                                decrement: a.quantity
                            }
                        }
                    })
                }
            })

            const customerPhone = payment.reservation.guestPhone || payment.reservation.user?.phone
            const customerEmail = payment.reservation.guestEmail || payment.reservation.user?.email

            // Send Email Confirmation (dynamic import to avoid build-time errors)
            if (customerEmail) {
                try {
                    const { sendBookingConfirmation: sendEmailConfirmation } = await import('@/lib/email')
                    await sendEmailConfirmation({
                        bookingCode: (payment.reservation as any).bookingCode || 'N/A',
                        guestName: payment.reservation.guestName || 'Guest',
                        guestEmail: customerEmail,
                        courtName: payment.reservation.court.name,
                        date: payment.reservation.date.toISOString(),
                        startTime: payment.reservation.startTime,
                        endTime: payment.reservation.endTime,
                        totalPrice: payment.amount,
                        addOns: payment.reservation.addOns.map(a => ({
                            name: a.addOn.name,
                            quantity: a.quantity
                        }))
                    })
                    console.log('Email confirmation sent to:', customerEmail)
                } catch (emailError) {
                    console.error('Failed to send email notification:', emailError)
                }
            }

            // Send WhatsApp Confirmation
            if (customerPhone) {
                const invoiceData = createInvoiceData(payment.reservation, payment)

                try {
                    await sendBookingConfirmation(customerPhone, invoiceData)

                    await prisma.payment.update({
                        where: { id: paymentId },
                        data: {
                            whatsappSent: true,
                            whatsappSentAt: new Date()
                        }
                    })
                } catch (whatsappError) {
                    console.error('Failed to send WhatsApp notification:', whatsappError)
                }
            }
        } else if (status === 'failed') {
            await prisma.payment.update({
                where: { id: paymentId },
                data: {
                    status: 'failed'
                }
            })

            await prisma.reservation.update({
                where: { id: payment.reservationId },
                data: {
                    status: 'cancelled'
                }
            })
        }

        return NextResponse.json({ message: 'Webhook processed successfully' })
    } catch (error) {
        console.error('Error processing webhook:', error)
        return NextResponse.json(
            { error: 'Failed to process webhook' },
            { status: 500 }
        )
    }
}
