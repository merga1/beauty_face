import { useEffect, useState } from 'react';
import { BrandLogo, Button } from '@shared/components';
import { apiFetch } from '../lib/api.js';

export function PaymentReturn({ orderId, returnToken, onPaid, onExit }) {
  const [status, setStatus] = useState('Checking with Chapa…');
  const [failed, setFailed] = useState(false);

  const verify = async (attempt = 0, activeRef = { current: true }) => {
    setStatus('Checking with Chapa…');
    setFailed(false);
    try {
      const headers = returnToken ? { 'X-Order-Token': returnToken } : {};
      const response = await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/payment-status`, { headers });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Payment status is temporarily unavailable.');
      if (!activeRef.current) return;
      if (result.orderStatus === 'paid') {
        setStatus('Payment confirmed. Your order is on its way to our team.');
        onPaid();
      } else if (result.orderStatus === 'payment_failed') {
        setStatus('This payment did not complete. You can return to your bag and try again.');
      } else if (attempt < 2) {
        setStatus('Your payment is still being confirmed. Checking again…');
        window.setTimeout(() => { if (activeRef.current) verify(attempt + 1, activeRef); }, 3000);
      } else {
        setStatus('Your payment is still being confirmed. Please check again in a moment.');
      }
    } catch (error) {
      if (!activeRef.current) return;
      setFailed(true);
      setStatus(error.message);
    }
  };

  useEffect(() => {
    const activeRef = { current: true };
    verify(0, activeRef);
    return () => { activeRef.current = false; };
  }, [orderId]);

  return (
    <div className="payment-return">
      <BrandLogo href={null} />
      <span className="bf-eyebrow">ORDER PAYMENT</span>
      <h1>{status.includes('confirmed') ? 'Thank you' : 'Almost there'}</h1>
      <p>{status}</p>
      <div className="return-actions">
        <Button variant="primary" onClick={() => verify(0)}>Check payment status</Button>
        <button type="button" className="text-link" onClick={onExit}>Return to the shop</button>
      </div>
      {failed && (
        <span className="small-print">
          Your checkout may still be processing. Please retry before placing another order.
        </span>
      )}
    </div>
  );
}
