import crypto from 'crypto'

// Midtrans Configuration
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || ''
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || ''
const IS_PRODUCTION = process.env.MIDTRANS_PRODUCTION === 'true'

// Use Core API for QRIS (direct QR code)
const MIDTRANS_API_URL = IS_PRODUCTION
    ? 'https://api.midtrans.com/v2/charge'
    : 'https://api.sandbox.midtrans.com/v2/charge'

export interface MidtransQRISResponse {
    status_code?: string
    status_message?: string
    transaction_id?: string
    order_id?: string
    gross_amount?: string
    payment_type?: string
    transaction_time?: string
    transaction_status?: string
    actions?: Array<{
        name: string
        method: string
        url: string
    }>
    qr_string?: string
    acquirer?: string
}

export async function generateQRISCode(
    paymentId: string,
    amount: number,
    customerName: string = 'Guest',
    customerEmail: string = '',
    customerPhone: string = '',
    _callbackUrl: string = ''
): Promise<{ qrImageUrl: string; checkoutUrl: string; refId: string }> {
    try {
        const orderId = `BAD-${paymentId}-${Date.now()}`

        // Use Core API for QRIS
        const payload = {
            payment_type: 'qris',
            transaction_details: {
                order_id: orderId,
                gross_amount: amount
            },
            customer_details: {
                first_name: customerName,
                email: customerEmail || 'guest@badminarena.com',
                phone: customerPhone || '08000000000'
            },
            qris: {
                acquirer: 'gopay' // Can be 'gopay' or 'airpay shopee'
            }
        }

        console.log('Midtrans QRIS Request:', JSON.stringify(payload, null, 2))

        const auth = Buffer.from(MIDTRANS_SERVER_KEY + ':').toString('base64')

        const response = await fetch(MIDTRANS_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Basic ${auth}`
            },
            body: JSON.stringify(payload)
        })

        const data: MidtransQRISResponse = await response.json()
        console.log('Midtrans QRIS Response:', JSON.stringify(data, null, 2))

        if (data.status_code === '201' && data.actions) {
            // Find the generate-qr-code action
            const qrAction = data.actions.find(a => a.name === 'generate-qr-code')
            const deepLinkAction = data.actions.find(a => a.name === 'deeplink-redirect')

            if (qrAction) {
                return {
                    qrImageUrl: qrAction.url, // This is the QR code image URL
                    checkoutUrl: deepLinkAction?.url || '',
                    refId: orderId
                }
            }
        }

        // Fallback error
        throw new Error(data.status_message || 'Failed to create QRIS transaction')

    } catch (error) {
        console.error('Midtrans QRIS error:', error)
        throw error
    }
}

export function verifyMidtransSignature(
    orderId: string,
    statusCode: string,
    grossAmount: string,
    signatureKey: string
): boolean {
    const hash = crypto.createHash('sha512')
        .update(orderId + statusCode + grossAmount + MIDTRANS_SERVER_KEY)
        .digest('hex')
    return hash === signatureKey
}

export function getClientKey(): string {
    return MIDTRANS_CLIENT_KEY
}
