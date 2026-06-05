import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'

const VM_API_KEY = process.env.VIOLET_API_KEY || '8TLbR1HxKrLBKVGcpZOHKIyVnOaJj9tQ'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        console.log('Violet callback received:', JSON.stringify(body, null, 2))

        const { status, ref, id_reference, signature } = body

        if (!ref || !signature) {
            console.error('Missing ref or signature in callback')
            return NextResponse.json({ status: false, message: 'Missing required fields' }, { status: 400 })
        }

        // Verify signature: HMAC-SHA256(ref, api_key)
        const expectedSignature = crypto.createHmac('sha256', VM_API_KEY)
            .update(ref)
            .digest('hex')

        // Get client IP
        const forwardedFor = request.headers.get('x-forwarded-for')
        const remoteAddr = forwardedFor?.split(',')[0]?.trim() || 'unknown'

        console.log('Callback verification:', {
            ref,
            expectedSignature,
            receivedSignature: signature,
            remoteAddr,
            signatureMatch: expectedSignature === signature
        })

        // For sandbox, we skip IP verification
        const isValidSignature = expectedSignature === signature

        if (!isValidSignature) {
            console.error('Signature verification failed')
            return NextResponse.json({ status: false, message: 'Invalid signature' }, { status: 400 })
        }

        // Extract payment ID from ref_kode (format: BAD-{paymentId}-{timestamp})
        const refParts = ref.split('-')
        if (refParts.length < 2) {
            console.error('Invalid ref format:', ref)
            return NextResponse.json({ status: false, message: 'Invalid ref format' }, { status: 400 })
        }

        const paymentId = refParts[1]

        // Find payment by ID or by violet reference
        const payment = await prisma.payment.findFirst({
            where: {
                OR: [
                    { id: paymentId },
                    { violetRefId: id_reference }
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
            console.error('Payment not found for ref:', ref, 'paymentId:', paymentId)
            return NextResponse.json({ status: false, message: 'Payment not found' }, { status: 404 })
        }

        const reservation = payment.reservation

        if (status === 'success') {
            // Update payment status
            await prisma.payment.update({
                where: { id: payment.id },
                data: {
                    status: 'success',
                    paidAt: new Date()
                }
            })

            // Update reservation status
            await prisma.reservation.update({
                where: { id: payment.reservationId },
                data: { status: 'confirmed' }
            })

            console.log('Payment successful:', payment.id)

            // Send email confirmation
            const customerEmail = reservation.guestEmail
            if (customerEmail) {
                try {
                    const { sendBookingConfirmation } = await import('@/lib/email')
                    await sendBookingConfirmation({
                        bookingCode: (reservation as any).bookingCode || 'N/A',
                        guestName: reservation.guestName || 'Guest',
                        guestEmail: customerEmail,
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
                    console.log('Email confirmation sent to:', customerEmail)
                } catch (emailError) {
                    console.error('Failed to send email:', emailError)
                }
            }

        } else if (status === 'kadaluarsa' || status === 'expired') {
            await prisma.payment.update({
                where: { id: payment.id },
                data: { status: 'expired' }
            })

            await prisma.reservation.update({
                where: { id: payment.reservationId },
                data: { status: 'cancelled' }
            })

            console.log('Payment expired:', payment.id)
        }

        return NextResponse.json({ status: true })

    } catch (error) {
        console.error('Violet callback error:', error)
        return NextResponse.json({ status: false, message: 'Internal error' }, { status: 500 })
    }
}
