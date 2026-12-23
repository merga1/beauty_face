import { useState } from 'react';
import { Alert, Button, FormField, Modal } from '@shared/components';
import { apiClient } from '../lib/api.js';

export function SafetyReportDialog({ products, onClose }) {
  const [form, setForm] = useState({
    reportType: 'product_quality',
    productId: '',
    orderId: '',
    details: '',
    contactName: '',
    contactPhone: '',
    privacyConsent: false,
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm((current) => ({
    ...current,
    [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await apiClient.requestJson('/api/safety-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }, 'We could not send this report.');
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal eyebrow="PRODUCT SAFETY" title="Tell us what happened" size="wide" onClose={onClose}>
      {message ? (
        <div className="success-state">
          <span className="success-circle">✓</span>
          <h3>Report received</h3>
          <p>{message}</p>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </div>
      ) : (
        <>
          <p className="form-intro">
            Reports are encrypted and reviewed by the safety team. Do not include photos. If you need medical care, contact a licensed health professional.
          </p>
          <form className="stack-form" onSubmit={submit}>
            <FormField
              label="Report type"
              name="reportType"
              type="select"
              value={form.reportType}
              onChange={update}
              options={[
                ['product_quality', 'Product quality'],
                ['counterfeit', 'Possible counterfeit'],
                ['reaction', 'Product reaction'],
                ['labeling', 'Label or expiry concern'],
                ['other', 'Other safety concern'],
              ]}
            />
            <FormField
              label="Product (optional)"
              name="productId"
              type="select"
              value={form.productId}
              onChange={update}
              options={[['', 'Not listed or unknown'], ...products.map((product) => [product.id, product.name])]}
            />
            <FormField label="Order reference (optional)" name="orderId" placeholder="Paste the order ID if available" value={form.orderId} onChange={update} />
            <FormField label="What should we review?" name="details" type="textarea" rows={4} minLength={10} maxLength={5000} value={form.details} onChange={update} required />
            <div className="form-pair">
              <FormField label="Your name (optional)" name="contactName" value={form.contactName} onChange={update} maxLength={120} />
              <FormField label="Phone (optional)" name="contactPhone" type="tel" placeholder="+251 …" value={form.contactPhone} onChange={update} />
            </div>
            <FormField
              type="checkbox"
              name="privacyConsent"
              checked={form.privacyConsent}
              onChange={update}
              required
              label="I agree to send this report for product-safety review. Any contact details are optional and encrypted."
            />
            {error && <Alert variant="error">{error}</Alert>}
            <Button type="submit" variant="primary" full loading={busy}>
              {busy ? 'Sending report…' : 'Send safety report'}
            </Button>
          </form>
        </>
      )}
    </Modal>
  );
}
