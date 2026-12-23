import { useEffect, useRef, useState } from 'react';
import { Alert, Button, FormField, Modal } from '@shared/components';
import { formatCurrencyEtb } from '@shared/lib/format.js';
import { apiFetch } from '../lib/api.js';

const CHECKOUT_IDEMPOTENCY_STORAGE_KEY = 'beauty-face-checkout-idempotency-key';

function newCheckoutIdempotencyKey() {
  return window.crypto.randomUUID();
}

export function clearCheckoutIdempotencyKey() {
  try {
    sessionStorage.removeItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY);
  } catch {
    // Restricted browser storage
  }
}

export function CheckoutDialog({ cart, cities, fees, onClose, onOrder }) {
  const idempotencyKeyRef = useRef(null);
  if (idempotencyKeyRef.current === null) {
    try {
      idempotencyKeyRef.current = sessionStorage.getItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY) || newCheckoutIdempotencyKey();
      sessionStorage.setItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY, idempotencyKeyRef.current);
    } catch {
      idempotencyKeyRef.current = newCheckoutIdempotencyKey();
    }
  }

  const [form, setForm] = useState({ name: '', phone: '', city: 'Addis Ababa', subcity: '', woreda: '', landmark: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.product.price_cents) * item.quantity, 0);
  const deliveryFee = Number(fees[form.city] ?? 0);

  useEffect(() => {
    if (cities.length && !cities.includes(form.city)) setForm((current) => ({ ...current, city: cities[0] }));
  }, [cities, form.city]);

  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await apiFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKeyRef.current },
        body: JSON.stringify({
          items: cart.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          customer: { name: form.name, phone: form.phone },
          delivery: { city: form.city, subcity: form.subcity, woreda: form.woreda, landmark: form.landmark },
        }),
      });
      const result = await response.json();
      if (['IDEMPOTENCY_KEY_REUSED', 'IDEMPOTENCY_KEY_CLOSED'].includes(result.code)) {
        idempotencyKeyRef.current = newCheckoutIdempotencyKey();
        try { sessionStorage.setItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY, idempotencyKeyRef.current); } catch { /* ignore */ }
      }
      if (!response.ok) throw new Error(result.error || 'We could not start checkout. Please try again.');
      onOrder(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal eyebrow="DELIVERY DETAILS" title="Where should we send it?" size="wide" onClose={onClose}>
      <p className="form-intro">
        Your details are encrypted before storage and used to fulfill this order. Payment takes place on Chapa's hosted checkout.
      </p>
      <form className="stack-form" onSubmit={submit}>
        <FormField label="Full name" name="name" autoComplete="name" value={form.name} onChange={change} required minLength={2} maxLength={120} />
        <FormField label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="+251 …" value={form.phone} onChange={change} required />
        <FormField label="City" name="city" type="select" options={cities} value={form.city} onChange={change} required />
        <div className="form-pair">
          <FormField label="Sub-city" name="subcity" value={form.subcity} onChange={change} required maxLength={160} />
          <FormField label="Woreda" name="woreda" value={form.woreda} onChange={change} required maxLength={160} />
        </div>
        <FormField label="Landmark or delivery directions" name="landmark" placeholder="A nearby landmark helps your rider find you" value={form.landmark} onChange={change} required maxLength={160} />
        {error && <Alert variant="error">{error}</Alert>}
        <div className="checkout-price-breakdown">
          <div><span>Items subtotal</span><strong>{formatCurrencyEtb(subtotal)}</strong></div>
          <div><span>Delivery estimate</span><strong>{formatCurrencyEtb(deliveryFee)}</strong></div>
          <div className="estimate-total"><span>Estimated total</span><strong>{formatCurrencyEtb(subtotal + deliveryFee)}</strong></div>
        </div>
        <Button type="submit" variant="primary" full arrow loading={busy}>
          {busy ? 'Preparing secure checkout…' : 'Continue to Chapa'}
        </Button>
        <p className="small-print">
          The API recalculates this estimate when you place the order. Orders are not confirmed until payment is verified by Beauty Face.
        </p>
      </form>
    </Modal>
  );
}
