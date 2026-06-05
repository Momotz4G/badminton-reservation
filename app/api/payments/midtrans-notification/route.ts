import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyMidtransSignature } from '@/lib/payment'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        console.log('Midtrans notification received:', JSON.stringify(body, null, 2))

        const {
            order_id,
            status_code,
            gross_amount,
            signature_key,
            transaction_status,
            fraud_status,
            transaction_id
        } = body

        // Verify signature
        const isValidSignature = verifyMidtransSignature(
            order_id,
            status_code,
            gross_amount,
            signature_key
        )

        if (!isValidSignature) {
            console.error('Invalid Midtrans signature')
            return NextResponse.json({ status: 'error', message: 'Invalid signature' }, { status: 400 })
        }

        // Extract payment ID from order_id (format: BAD-{paymentId}-{timestamp})
        const orderParts = order_id.split('-')
        const paymentId = orderParts.length >= 2 ? orderParts[1] : order_id

        // Find payment
        const payment = await prisma.payment.findFirst({
            where: {
                OR: [
                    { id: paymentId },
                    { violetRefId: order_id }
                ]
            },
            include: {
                reservation: {
                    include: {
                        court: true,
                        addOns: { include: { addOn: true } }
                    }
                }
            }
        })

        if (!payment || !payment.reservation) {
            console.error('Payment not found for order_id:', order_id)
            return NextResponse.json({ status: 'error', message: 'Payment not found' }, { status: 404 })
        }

        const reservation = payment.reservation

        // Handle transaction status
        if (transaction_status === 'capture' || transaction_status === 'settlement') {
            if (fraud_status === 'accept' || !fraud_status) {
                // Payment successful - Use a transaction for atomic updates
                await prisma.$transaction(async (tx) => {
                    // 1. Update payment status
                    await tx.payment.update({
                        where: { id: payment.id },
                        data: {
                            status: 'success',
                            transactionId: transaction_id,
                            paidAt: new Date()
                        }
                    })

                    // 2. Update reservation status
                    await tx.reservation.update({
                        where: { id: payment.reservationId },
                        data: { status: 'confirmed' }
                    })

                    // 3. Deduct stock for consumables
                    const addonsToUpdate = reservation.addOns.filter(a => a.addOn.category === 'sale')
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

                console.log('Payment successful:', payment.id)

                // Send email confirmation
                if (reservation.guestEmail) {
                    try {
                        const { sendBookingConfirmation } = await import('@/lib/email')
                        await sendBookingConfirmation({
                            bookingCode: reservation.bookingCode || 'N/A',
                            guestName: reservation.guestName || 'Guest',
                            guestEmail: reservation.guestEmail,
                            courtName: reservation.court.name,
                            date: reservation.date.toISOString(),
                            startTime: reservation.startTime,
                            endTime: reservation.endTime,
                            totalPrice: payment.amount,
                            addOns: reservation.addOns.map(a => ({
                                name: a.addOn.name,
                                quantity: a.quantity
                            }))
                        })
                        console.log('Email sent to:', reservation.guestEmail)
                    } catch (emailError) {
                        console.error('Failed to send email:', emailError)
                    }
                }
            }
        } else if (transaction_status === 'pending') {
            // Payment pending
            await prisma.payment.update({
                where: { id: payment.id },
                data: {
                    status: 'pending',
                    transactionId: transaction_id
                }
            })
        } else if (['deny', 'cancel', 'expire', 'failure'].includes(transaction_status)) {
            // Payment failed/expired
            await prisma.payment.update({
                where: { id: payment.id },
                data: {
                    status: transaction_status === 'expire' ? 'expired' : 'failed'
                }
            })

            await prisma.reservation.update({
                where: { id: payment.reservationId },
                data: { status: 'cancelled' }
            })

            console.log('Payment failed/expired:', payment.id)
        }

        return NextResponse.json({ status: 'ok' })

    } catch (error) {
        console.error('Midtrans notification error:', error)
        return NextResponse.json({ status: 'error', message: 'Internal error' }, { status: 500 })
    }
}
