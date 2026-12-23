import { useState } from 'react';
import { Alert, Button, FormField, Modal } from '@shared/components';

export function PasswordEditor({ onSave, onClose }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (event) => setForm((value) => ({ ...value, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.newPassword !== form.confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await onSave({ currentPassword: form.currentPassword, newPassword: form.newPassword });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal eyebrow="ACCOUNT SECURITY" title="Change password" size="small" onClose={onClose}>
      <form className="admin-form" onSubmit={submit}>
        <FormField label="Current password" type="password" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={change} required />
        <FormField label="New password" type="password" name="newPassword" autoComplete="new-password" minLength={14} hint="Use at least 14 characters." value={form.newPassword} onChange={change} required />
        <FormField label="Confirm new password" type="password" name="confirmPassword" autoComplete="new-password" minLength={14} value={form.confirmPassword} onChange={change} required />
        {error && <Alert variant="error">{error}</Alert>}
        <footer className="admin-modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
