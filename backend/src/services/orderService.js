const prisma = require('../config/db');

/**
 * Get all orders with optional filtering.
 * Customers see only their own orders; admins see all.
 */
async function getAllOrders(query = {}) {
    const where = {};

    if (query.userId) where.userId = parseInt(query.userId);
    if (query.status) where.status = query.status;

    return prisma.order.findMany({
        where,
        include: {
            user: { select: { id: true, fullName: true, username: true, role: true } },
            deliveryAddress: true,
            product: { include: { photos: true } },
            productionRecord: true,
            payments: true,
        },
        orderBy: { id: 'desc' },
    });
}

/**
 * Get a single order by ID with enriched relations.
 */
async function getOrderById(id) {
    const order = await prisma.order.findUnique({
        where: { id },
        include: {
            user: { select: { id: true, fullName: true, username: true, role: true } },
            deliveryAddress: true,
            product: { include: { category: true, photos: true } },
            productionRecord: { include: { category: true, materialUsages: { include: { stockMaterial: true } }, photos: true } },
            payments: true,
        },
    });
    if (!order) {
        const err = new Error('Order not found');
        err.statusCode = 404;
        throw err;
    }
    return order;
}

const ORDER_INCLUDE = {
    user: { select: { id: true, fullName: true, username: true, role: true } },
    deliveryAddress: true,
    product: true,
};

/** AH-<year>-<zero-padded id>, e.g. AH-2026-00042. */
const formatOrderNumber = (order) =>
    `AH-${new Date(order.createdAt).getFullYear()}-${String(order.id).padStart(5, '0')}`;

/** Create the order and stamp its human-friendly number in the same transaction. */
async function createWithNumber(tx, data) {
    const created = await tx.order.create({ data });
    return tx.order.update({
        where: { id: created.id },
        data: { orderNumber: formatOrderNumber(created) },
        include: ORDER_INCLUDE,
    });
}

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

/**
 * Create a new order.
 *
 * Catalogue orders (productId given):
 *   - price is always computed on the server from the product (client totals are ignored);
 *   - the chosen finish / size must be one of the product's options;
 *   - in stock and not made to order → ready-made: stock is deducted, full payment;
 *   - made to order (or not enough stock) → goes through production like a custom order
 *     (isCustom = true, 50% deposit) while keeping the product link.
 * Custom orders (no productId): created with status OrderSubmitted, no stock deduction.
 */
async function createOrder(data, userId) {
    const {
        productId = null,
        productName,
        quantity,
        deliveryAddressId = null,
        customNotes = null,
        totalPrice = null,
        selectedFinish = null,
        selectedSize = null,
    } = data;

    const addressId = deliveryAddressId ? parseInt(deliveryAddressId) : null;

    if (productId !== null && productId !== undefined) {
        return prisma.$transaction(async (tx) => {
            const product = await tx.finishedProduct.findUnique({ where: { id: parseInt(productId) } });
            if (!product || !product.isPublished) {
                const err = new Error('Product not found');
                err.statusCode = 404;
                throw err;
            }

            const finishes = Array.isArray(product.finishes) ? product.finishes : [];
            const sizes = Array.isArray(product.sizeOptions) ? product.sizeOptions : [];
            if (selectedFinish && !finishes.some((f) => f.name === selectedFinish)) {
                throw badRequest(`"${selectedFinish}" is not an available finish for this product`);
            }
            if (selectedSize && !sizes.includes(selectedSize)) {
                throw badRequest(`"${selectedSize}" is not an available size for this product`);
            }

            const serverTotal = product.price !== null ? Number(product.price) * quantity : null;
            const madeToOrder = product.isMadeToOrder || product.stockQuantity < quantity;

            const common = {
                userId,
                productId: product.id,
                productName: product.name,
                quantity,
                deliveryAddressId: addressId,
                customNotes,
                totalPrice: serverTotal,
                selectedFinish: selectedFinish || null,
                selectedSize: selectedSize || null,
                status: 'OrderSubmitted',
            };

            if (madeToOrder) {
                return createWithNumber(tx, {
                    ...common,
                    isCustom: true,
                    depositAmount: serverTotal !== null ? serverTotal * 0.5 : null,
                });
            }

            await tx.finishedProduct.update({
                where: { id: product.id },
                data: { stockQuantity: { decrement: quantity } },
            });
            return createWithNumber(tx, { ...common, isCustom: false, depositAmount: null });
        });
    }

    // ── Custom order: no stock deduction, calculate deposit ──
    const parsedTotalPrice = totalPrice ? parseFloat(totalPrice) : null;
    return prisma.$transaction((tx) =>
        createWithNumber(tx, {
            userId,
            productName,
            quantity,
            isCustom: true,
            deliveryAddressId: addressId,
            customNotes,
            totalPrice: parsedTotalPrice,
            depositAmount: parsedTotalPrice ? parsedTotalPrice * 0.5 : null,
            selectedFinish: selectedFinish || null,
            selectedSize: selectedSize || null,
            status: 'OrderSubmitted',
        })
    );
}

/**
 * Update an order's status with business-rule enforcement.
 *
 * Transitions:
 *   OrderSubmitted   → PaymentConfirmed | Cancelled
 *   PaymentConfirmed → UnderProcess (auto, via production creation) | Cancelled
 *   UnderProcess     → Completed (auto, via production completion)
 *
 * Cancellation restores stock for ready-made orders.
 * Cancellation is blocked once status is UnderProcess or later.
 */
async function updateOrderStatus(id, newStatus) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
        const err = new Error('Order not found');
        err.statusCode = 404;
        throw err;
    }

    const currentStatus = order.status;

    // ── Validate status transitions ──
    const allowedTransitions = {
        OrderSubmitted: ['PaymentConfirmed', 'Cancelled'],
        PaymentConfirmed: ['UnderProcess', 'ReadyForDelivery', 'Cancelled'],
        UnderProcess: ['Completed'],
        Completed: ['ReadyForDelivery'],      // after final payment for custom orders
        ReadyForDelivery: ['Delivered'],
        Delivered: [],
        Cancelled: [],
    };

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
        const err = new Error(`Cannot transition from ${currentStatus} to ${newStatus}`);
        err.statusCode = 400;
        throw err;
    }

    // ── Handle cancellation: restore stock for ready-made orders ──
    if (newStatus === 'Cancelled' && order.productId && !order.isCustom) {
        return prisma.$transaction(async (tx) => {
            await tx.finishedProduct.update({
                where: { id: order.productId },
                data: { stockQuantity: { increment: order.quantity } },
            });

            return tx.order.update({
                where: { id },
                data: { status: 'Cancelled' },
                include: {
                    user: { select: { id: true, fullName: true, username: true, role: true } },
                    deliveryAddress: true,
                    product: true,
                    productionRecord: true,
                },
            });
        });
    }

    // ── Ready-made auto-delivery: PaymentConfirmed → ReadyForDelivery ──
    if (newStatus === 'PaymentConfirmed' && !order.isCustom) {
        return prisma.order.update({
            where: { id },
            data: { status: 'ReadyForDelivery' },
            include: {
                user: { select: { id: true, fullName: true, username: true, role: true } },
                deliveryAddress: true,
                product: true,
                productionRecord: true,
            },
        });
    }

    // ── Standard status update ──
    return prisma.order.update({
        where: { id },
        data: { status: newStatus },
        include: {
            user: { select: { id: true, fullName: true, username: true, role: true } },
            deliveryAddress: true,
            product: true,
            productionRecord: true,
        },
    });
}

/**
 * Delete an order. Only allowed when status is OrderSubmitted or Cancelled.
 * If OrderSubmitted and ready-made, restore stock first.
 */
async function deleteOrder(id) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
        const err = new Error('Order not found');
        err.statusCode = 404;
        throw err;
    }

    if (!['OrderSubmitted', 'Cancelled'].includes(order.status)) {
        const err = new Error(`Cannot delete order with status ${order.status}. Only OrderSubmitted or Cancelled orders can be deleted.`);
        err.statusCode = 400;
        throw err;
    }

    // If deleting a ready-made order that hasn't been cancelled yet, restore stock
    if (order.status === 'OrderSubmitted' && order.productId && !order.isCustom) {
        return prisma.$transaction(async (tx) => {
            await tx.finishedProduct.update({
                where: { id: order.productId },
                data: { stockQuantity: { increment: order.quantity } },
            });
            await tx.order.delete({ where: { id } });
            return { message: 'Order deleted and stock restored' };
        });
    }

    await prisma.order.delete({ where: { id } });
    return { message: 'Order deleted' };
}

module.exports = {
    getAllOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    deleteOrder,
};
