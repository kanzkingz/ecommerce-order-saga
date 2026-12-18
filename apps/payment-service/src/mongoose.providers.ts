import { Payment, PaymentSchema } from './modules/payment/payment.schema'

export const mongooseModels = [{ name: Payment.name, schema: PaymentSchema }]
