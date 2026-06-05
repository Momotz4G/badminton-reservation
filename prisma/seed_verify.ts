import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

function generateInvoiceNumber() {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
    return `INV-${year}${month}${day}-${random}`
}

async function main() {
    console.log('Seeding verification data (standalone)...')

    // Get Court and AddOns
    const court = await prisma.court.findFirst()
    const racket = await prisma.addOn.findFirst({ where: { name: { contains: 'Raket' } } })
    const shuttlecock = await prisma.addOn.findFirst({ where: { name: { contains: 'Shuttlecock' } } })

    if (!court || !racket || !shuttlecock) {
        throw new Error('Base data not found (run seed first)')
    }

    const duration = 2
    // Simple calc
    const totalAmount = (court.pricePerHour * duration) + (racket.price * 2) + (shuttlecock.price * 1)
    const invoiceNumber = generateInvoiceNumber()

    // Create Reservation with AddOns
    const reservation = await prisma.reservation.create({
        data: {
            courtId: court.id,
            date: new Date(new Date().setDate(new Date().getDate() + 1)), // Tomorrow
            startTime: '10:00',
            endTime: '12:00',
            duration: duration,
            guestName: 'Verification User',
            guestPhone: '081299998888',
            totalPrice: totalAmount,
            status: 'pending',
            addOns: {
                create: [
                    { addOnId: racket.id, quantity: 2 },
                    { addOnId: shuttlecock.id, quantity: 1 }
                ]
            }
        }
    })

    // Create Payment
    const payment = await prisma.payment.create({
        data: {
            reservationId: reservation.id,
            amount: totalAmount,
            invoiceNumber: invoiceNumber,
            qrisCode: 'mock-qris-code',
            status: 'pending',
            expiresAt: new Date(Date.now() + 3600000)
        }
    })

    console.log(`Created Reservation: ${reservation.id}`)
    console.log(`Created Payment: ${payment.id}`)
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
