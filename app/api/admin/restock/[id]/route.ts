import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const body = await request.json()
        const { status, actualCost, proofImage } = body

        // Validate the state transition
        const existingRequest = await prisma.restockRequest.findUnique({ where: { id } })
        if (!existingRequest) {
            return NextResponse.json({ error: 'Request not found' }, { status: 404 })
        }

        const updatedRequest = await prisma.$transaction(async (tx) => {
            // State: pending_approval -> approved_for_purchase
            if (status === 'approved_for_purchase' && existingRequest.status === 'pending_approval') {
                return await tx.restockRequest.update({
                    where: { id },
                    data: { status: 'approved_for_purchase' },
                    include: { addon: true }
                })
            }

            // State: approved_for_purchase -> pending_verification (Cashier uploads proof)
            if (status === 'pending_verification' && existingRequest.status === 'approved_for_purchase') {
                if (!actualCost || !proofImage) {
                    throw new Error('Actual cost and proof image are required')
                }
                return await tx.restockRequest.update({
                    where: { id },
                    data: {
                        status: 'pending_verification',
                        actualCost: parseInt(actualCost),
                        proofImage
                    },
                    include: { addon: true }
                })
            }

            // State: pending_verification -> completed (Owner verifies and stocks are updated)
            if (status === 'completed' && existingRequest.status === 'pending_verification') {
                // 1. Update status
                const req = await tx.restockRequest.update({
                    where: { id },
                    data: { status: 'completed' },
                    include: { addon: true }
                })

                // 2. Add stock to AddOn
                await tx.addOn.update({
                    where: { id: req.addonId },
                    data: { stock: { increment: req.requestedQty } }
                })

                // 3. Create Expense
                await tx.expense.create({
                    data: {
                        category: 'restock',
                        amount: req.actualCost || 0,
                        description: `Restock Item: ${req.addon.name} (+${req.requestedQty} ${req.addon.unit}) (Requested by: ${req.requestedBy})`,
                        recordedBy: 'Admin'
                    }
                })

                return req
            }

            // Rejecting at any point
            if (status === 'rejected') {
                return await tx.restockRequest.update({
                    where: { id },
                    data: { status: 'rejected' },
                    include: { addon: true }
                })
            }

            throw new Error('Invalid state transition')
        })

        return NextResponse.json(updatedRequest)
    } catch (error: any) {
        console.error('Error updating restock request:', error)
        return NextResponse.json({ error: error.message || 'Failed to update request' }, { status: 500 })
    }
}
