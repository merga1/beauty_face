import { useEffect, useState } from 'react';
import { Alert, Button, FormField, Modal } from '@shared/components';
import { apiClient } from '../lib/api.js';

export function ConsultationDialog({ cities, onClose }) {
  const [form, setForm] = useState({ name: '', phone: '', city: 'Addis Ababa', preferredMode: 'text', privacyConsent: false });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cities.length && !cities.includes(form.city)) setForm((current) => ({ ...current, city: cities[0] }));
  }, [cities, form.city]);

  const change = (event) => setForm((current) => ({
    ...current,
    [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await apiClient.requestJson('/api/consultation-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }, 'We could not save your request.');
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal eyebrow="CLINICAL PILOT" title="Let's keep in touch" onClose={onClose}>
      {message ? (
        <div className="success-state">
          <span className="success-circle">✓</span>
          <h3>You're on the list</h3>
          <p>{message} This is not a booked appointment or medical advice.</p>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </div>
      ) : (
        <>
          <p className="form-intro">
            We're building a network of licensed skin specialists. Leave a callback request for the pilot. No photos or health details are collected here.
          </p>
          <form className="stack-form" onSubmit={submit}>
            <FormField label="Full name" name="name" value={form.name} onChange={change} required minLength={2} maxLength={120} />
            <FormField label="Phone number" name="phone" type="tel" placeholder="+251 …" value={form.phone} onChange={change} required />
            <FormField label="City" name="city" type="select" options={cities} value={form.city} onChange={change} required />
            <FormField
              label="Preferred contact"
              name="preferredMode"
              type="select"
              options={[['text', 'Text'], ['voice', 'Voice call'], ['video', 'Video call']]}
              value={form.preferredMode}
              onChange={change}
              required
            />
            <FormField
              type="checkbox"
              name="privacyConsent"
              checked={form.privacyConsent}
              onChange={change}
              required
              label="I agree to be contacted about the pilot. My contact details will be encrypted and used only for this request."
            />
            {error && <Alert variant="error">{error}</Alert>}
            <Button type="submit" variant="primary" full loading={busy}>
              {busy ? 'Sending…' : 'Request a callback'}
            </Button>
          </form>
        </>
      )}
    </Modal>
  );
}
