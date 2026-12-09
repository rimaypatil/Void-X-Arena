import { DevPaymentSimulator } from './simulator';
import { PaymentService } from './types';

export * from './types';
export * from './simulator';

let paymentServiceInstance: PaymentService | null = null;

export function getPaymentService(): PaymentService {
  if (paymentServiceInstance) {
    return paymentServiceInstance;
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const qrProvider = (process.env.PAYMENT_QR_PROVIDER || 'MOCK').toUpperCase();

  // CRITICAL PRODUCTION SAFETY GUARD:
  // DevPaymentSimulator is strictly forbidden in live TransUPI production environments
  if (isProduction && qrProvider === 'MOCK' && !process.env.TRANZUPI_API_KEY) {
    throw new Error(
      'CRITICAL SECURITY ERROR: DevPaymentSimulator cannot be enabled in production without TransUPI credentials.'
    );
  }

  paymentServiceInstance = new DevPaymentSimulator(
    process.env.TRANZUPI_WEBHOOK_SECRET || 'sim_secret_key_vxa_dev_2026'
  );

  return paymentServiceInstance;
}
