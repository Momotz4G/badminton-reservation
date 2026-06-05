import { InvoiceData } from './whatsapp'

export function generateInvoiceNumber(): string {
    const date = new Date()
    const year = date.getFullYear().toString().slice(-2)
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')

    return `INV-${year}${month}${day}-${random}`
}

export function createInvoiceData(
    reservationData: any,
    paymentData: any
): InvoiceData {
    return {
        invoiceNumber: paymentData.invoiceNumber,
        reservationId: reservationData.id,
        customerName: reservationData.guestName || reservationData.user?.name || 'Guest',
        customerPhone: reservationData.guestPhone || reservationData.user?.phone || '',
        courtName: reservationData.court?.name || 'Court',
        date: reservationData.date,
        startTime: reservationData.startTime,
        endTime: reservationData.endTime,
        duration: reservationData.duration,
        totalPrice: reservationData.totalPrice,
        paidAt: paymentData.paidAt || new Date()
    }
}
