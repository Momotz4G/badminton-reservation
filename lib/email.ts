'use server'

import { Resend } from 'resend'

// Lazy initialize Resend client to avoid build-time errors
let resend: Resend | null = null
function getResendClient() {
    if (!resend && process.env.RESEND_API_KEY) {
        resend = new Resend(process.env.RESEND_API_KEY)
    }
    return resend
}

interface BookingDetails {
    bookingCode: string
    guestName: string
    guestEmail: string
    courtName: string
    date: string
    startTime: string
    endTime: string
    totalPrice: number
    addOns?: Array<{ name: string; quantity: number }>
}

export async function sendBookingConfirmation(booking: BookingDetails) {
    if (!booking.guestEmail) {
        console.log('No email provided, skipping email notification')
        return null
    }

    const formatCurrency = (amount: number) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount)

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr)
        return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    }

    const addOnsHtml = booking.addOns && booking.addOns.length > 0
        ? `<tr><td style="padding: 8px; border-bottom: 1px solid #eee;">Add-ons</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${booking.addOns.map(a => `${a.name} x${a.quantity}`).join(', ')}</td></tr>`
        : ''

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #2563eb, #1d4ed8); padding: 32px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 28px;">🏸 BadminArena</h1>
            <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0;">Booking Confirmation</p>
        </div>
        
        <!-- Content -->
        <div style="padding: 32px;">
            <!-- Greeting -->
            <p style="font-size: 18px; color: #333; margin: 0 0 24px 0;">
                Halo <strong>${booking.guestName}</strong>,<br>
                Terima kasih! Reservasi Anda telah dikonfirmasi.
            </p>
            
            <!-- Booking Code -->
            <div style="background: linear-gradient(135deg, #2563eb, #1d4ed8); border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
                <p style="color: rgba(255,255,255,0.8); margin: 0 0 8px 0; font-size: 14px;">Kode Booking Anda</p>
                <p style="color: #ffffff; margin: 0; font-size: 36px; font-weight: bold; letter-spacing: 4px; font-family: monospace;">
                    ${booking.bookingCode}
                </p>
                <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0 0; font-size: 12px;">Tunjukkan kode ini saat datang</p>
            </div>
            
            <!-- Details -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                <tr>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; color: #666;">Lapangan</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">${booking.courtName}</td>
                </tr>
                <tr>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; color: #666;">Tanggal</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">${formatDate(booking.date)}</td>
                </tr>
                <tr>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; color: #666;">Waktu</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">${booking.startTime} - ${booking.endTime}</td>
                </tr>
                ${addOnsHtml}
                <tr>
                    <td style="padding: 12px; color: #666;">Total Pembayaran</td>
                    <td style="padding: 12px; font-weight: bold; color: #16a34a; font-size: 18px;">${formatCurrency(booking.totalPrice)}</td>
                </tr>
            </table>
            
            <!-- Footer Note -->
            <div style="background-color: #f0f9ff; border-radius: 8px; padding: 16px; border-left: 4px solid #2563eb;">
                <p style="margin: 0; color: #1e40af; font-size: 14px;">
                    📍 Harap datang 10 menit sebelum waktu bermain.<br>
                    📞 Hubungi kami jika ada pertanyaan.
                </p>
            </div>
        </div>
        
        <!-- Footer -->
        <div style="background-color: #f9fafb; padding: 24px; text-align: center; border-top: 1px solid #eee;">
            <p style="margin: 0; color: #666; font-size: 12px;">
                © ${new Date().getFullYear()} BadminArena. Semua hak dilindungi.
            </p>
        </div>
    </div>
</body>
</html>
`

    try {
        const client = getResendClient()
        if (!client) {
            console.log('Resend client not configured, skipping email')
            return null
        }

        const { data, error } = await client.emails.send({
            from: 'BadminArena <onboarding@resend.dev>',
            to: booking.guestEmail,
            subject: `🏸 Booking Confirmed - ${booking.bookingCode}`,
            html
        })

        if (error) {
            console.error('Email error:', error)
            return null
        }

        console.log('Email sent successfully:', data)
        return data
    } catch (error) {
        console.error('Failed to send email:', error)
        return null
    }
}
