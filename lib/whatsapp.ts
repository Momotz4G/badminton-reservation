import { formatCurrency, formatDate } from './utils'
import { formatPhone } from './validation'

export interface WhatsAppMessage {
    to: string
    message: string
    mediaUrl?: string
}

export interface InvoiceData {
    invoiceNumber: string
    reservationId: string
    customerName: string
    customerPhone: string
    courtName: string
    date: string
    startTime: string
    endTime: string
    duration: number
    totalPrice: number
    paidAt: Date
}

export async function sendWhatsAppMessage(
    phoneNumber: string,
    message: string,
    mediaUrl?: string
): Promise<boolean> {
    const formattedPhone = formatPhone(phoneNumber)

    console.log('[MOCK WHATSAPP] Sending message to:', formattedPhone)
    console.log('[MOCK WHATSAPP] Message:', message)
    if (mediaUrl) {
        console.log('[MOCK WHATSAPP] Media URL:', mediaUrl)
    }

    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('[MOCK WHATSAPP] Message sent successfully!')
            resolve(true)
        }, 1000)
    })
}

export function generateBookingConfirmationMessage(invoice: InvoiceData): string {
    return `
*BOOKING CONFIRMATION* 🏸
${process.env.COMPANY_NAME || 'Badminton Arena'}

Invoice: *${invoice.invoiceNumber}*

Detail Booking:
📅 Tanggal: ${formatDate(new Date(invoice.date))}
⏰ Jam: ${invoice.startTime} - ${invoice.endTime}
🏟️ Lapangan: ${invoice.courtName}
⏱️ Duration: ${invoice.duration} jam

Pembayaran:
💰 Total: ${formatCurrency(invoice.totalPrice)}
✅ Status: LUNAS

Pelanggan:
👤 Nama: ${invoice.customerName}
📱 No. HP: ${invoice.customerPhone}

Terima kasih telah memesan! Sampai jumpa di lapangan! 🏸

Info: ${process.env.COMPANY_PHONE || '+6281234567890'}
`.trim()
}

export async function sendBookingConfirmation(
    phoneNumber: string,
    invoiceData: InvoiceData
): Promise<boolean> {
    const message = generateBookingConfirmationMessage(invoiceData)
    return sendWhatsAppMessage(phoneNumber, message)
}
