import { useState } from 'react';
import { Alert, Button, FormField, Modal } from '@shared/components';
import { getFields, SINGULAR_LABELS, toInitial } from '../lib/schemas.js';
import { ProductImageUpload } from './ProductImageUpload.jsx';

export function RecordEditor({ apiBase, type, item, sellers, onSave, onClose }) {
  const fields = getFields(type, item, sellers);
  const [form, setForm] = useState(() => toInitial(type, item));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { ...form };
      if (type === 'products') {
        if (imageDataUrl) payload.image = imageDataUrl;
        else if (removeImage) payload.removeImage = true;
      }
      await onSave(payload);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      eyebrow={item ? 'UPDATE RECORD' : 'NEW RECORD'}
      title={`${item ? 'Edit' : 'Add'} ${SINGULAR_LABELS[type]}`}
      size="wide"
      labelledBy="editor-title"
      onClose={onClose}
    >
      <form className="admin-form" onSubmit={submit}>
        <div className="admin-form-grid">
          {type === 'products' && (
            <ProductImageUpload
              currentImageUrl={item?.image_url ? `${apiBase}${item.image_url}` : null}
              image={imageDataUrl}
              removeImage={removeImage}
              onChange={(dataUrl) => { setImageDataUrl(dataUrl); setRemoveImage(false); }}
              onRemove={() => { setImageDataUrl(null); setRemoveImage(true); }}
              onRestore={() => { setImageDataUrl(null); setRemoveImage(false); }}
              onError={setError}
            />
          )}
          {fields.map((field) => (
            <FormField
              key={field.key}
              label={field.label}
              type={field.type || 'text'}
              options={field.options}
              hint={field.hint}
              min={field.min}
              step={field.step}
              rows={field.type === 'textarea' ? 4 : undefined}
              required={field.type === 'checkbox' ? false : field.required !== false}
              checked={field.type === 'checkbox' ? Boolean(form[field.key]) : undefined}
              value={field.type === 'checkbox' ? undefined : (form[field.key] ?? (field.options?.[0]?.[0] ?? ''))}
              onChange={(event) => update(
                field.key,
                field.type === 'checkbox' ? event.target.checked : event.target.value,
              )}
            />
          ))}
        </div>
        {error && <Alert variant="error">{error}</Alert>}
        <footer className="admin-modal-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
