import { z } from 'zod'

export const phoneSchema = z.string().refine(
    (phone) => {
        const cleaned = phone.replace(/[\s-]/g, '')
        return /^(\+62|62|0)8[0-9]{8,11}$/.test(cleaned)
    },
    {
        message: 'Nomor telepon harus format Indonesia (08xx-xxxx-xxxx atau +628xx-xxxx-xxxx)'
    }
)

export const emailSchema = z.string().email('Format email tidak valid').optional()

export const nameSchema = z
    .string()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter')
    .regex(/^[a-zA-Z\s.'-]+$/, 'Nama hanya boleh mengandung huruf dan spasi')

export const guestBookingSchema = z.object({
    guestName: nameSchema,
    guestPhone: phoneSchema,
    guestEmail: emailSchema,
    courtId: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    duration: z.number().min(1),
    totalPrice: z.number().min(0)
})

export function formatPhone(phone: string): string {
    const cleaned = phone.replace(/[\s-]/g, '')

    if (cleaned.startsWith('0')) {
        return '+62' + cleaned.substring(1)
    }

    if (cleaned.startsWith('62')) {
        return '+' + cleaned
    }

    if (cleaned.startsWith('+62')) {
        return cleaned
    }

    return '+62' + cleaned
}

export function validateIndonesianPhone(phone: string): boolean {
    const cleaned = phone.replace(/[\s-]/g, '')
    return /^(\+62|62|0)8[0-9]{8,11}$/.test(cleaned)
}
