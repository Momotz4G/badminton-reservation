import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding database...')

    // Clear existing data to prevent duplicates
    await prisma.reservationAddOn.deleteMany()
    await prisma.payment.deleteMany()
    await prisma.reservation.deleteMany()
    await prisma.addOn.deleteMany()
    await prisma.court.deleteMany()

    // 1. Seed Admin
    const adminEmail = 'admin@badmintonarena.com'
    const adminPassword = await bcrypt.hash('admin123', 10)

    const admin = await prisma.admin.upsert({
        where: { email: adminEmail },
        update: {},
        create: {
            email: adminEmail,
            name: 'Super Admin',
            password: adminPassword,
            role: 'superadmin',
        },
    })

    console.log({ admin })

    // 2. Seed Courts (5 Courts for Arena Layout)
    const courts = [
        {
            name: 'Lapangan 1',
            pricePerHour: 80000,
            description: 'Lapangan Vinyl Pro - Sisi Kiri',
            image: null,
        },
        {
            name: 'Lapangan 2',
            pricePerHour: 80000,
            description: 'Lapangan Vinyl Pro',
            image: null,
        },
        {
            name: 'Lapangan 3',
            pricePerHour: 80000,
            description: 'Lapangan Vinyl Pro - Tengah',
            image: null,
        },
        {
            name: 'Lapangan 4',
            pricePerHour: 80000,
            description: 'Lapangan Vinyl Pro',
            image: null,
        },
        {
            name: 'Lapangan 5',
            pricePerHour: 80000,
            description: 'Lapangan Vinyl Pro - Sisi Kanan',
            image: null,
        },
    ]

    for (const court of courts) {
        await prisma.court.create({
            data: court,
        })
    }

    console.log(`Seeded ${courts.length} courts.`)

    // 3. Seed Add-ons
    const addOns = [
        { name: 'Sewa Raket Pro', price: 15000, stock: 10, category: 'rental', unit: 'pcs', emoji: '🏸' },
        { name: 'Shuttlecock JP Gold', price: 25000, stock: 50, category: 'sale', unit: 'slop', emoji: '🪶' },
        { name: 'Air Mineral 600ml', price: 5000, stock: 100, category: 'sale', unit: 'botol', emoji: '💧' },
        { name: 'Sewa Sepatu', price: 20000, stock: 15, category: 'rental', unit: 'pasang', emoji: '👟' },
    ]

    for (const addon of addOns) {
        await prisma.addOn.create({
            data: addon,
        })
    }

    console.log(`Seeded ${addOns.length} add-ons.`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
