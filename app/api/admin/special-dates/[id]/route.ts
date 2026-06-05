import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth()
        const role = session?.user?.role
        if (role !== 'owner' && role !== 'admin' && role !== 'superadmin') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const params = await props.params
        const { id } = params

        await prisma.specialDate.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting special date:', error)
        return NextResponse.json({ error: 'Failed to delete special date' }, { status: 500 })
    }
}
