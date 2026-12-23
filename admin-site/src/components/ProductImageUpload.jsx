import { useRef } from 'react';
import { Button } from '@shared/components';

export function ProductImageUpload({ currentImageUrl, image, removeImage, onChange, onRemove, onRestore, onError }) {
  const inputRef = useRef(null);
  const preview = image || (removeImage ? null : currentImageUrl);

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      onError?.('Upload a JPEG, PNG, WebP, or GIF image.');
      event.target.value = '';
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onError?.('Image must be 3 MB or smaller.');
      event.target.value = '';
      return;
    }
    onError?.('');
    const reader = new FileReader();
    reader.onload = (loadEvent) => onChange(loadEvent.target.result);
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div className="bf-field bf-field--wide product-image-upload">
      <span className="bf-field-label">Product image</span>
      <div className="image-upload-area">
        {preview ? (
          <div className="image-preview-wrap">
            <img src={preview} alt="Product preview" className="image-preview" />
            <div className="image-preview-actions">
              <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>Replace</Button>
              <Button variant="danger" size="sm" onClick={onRemove}>Remove image</Button>
            </div>
          </div>
        ) : (
          <button type="button" className="image-upload-placeholder" onClick={() => inputRef.current?.click()}>
            <span className="upload-icon" aria-hidden="true">🖼</span>
            <strong>Click to upload a product image</strong>
            <small>JPEG, PNG, WebP, or GIF · Max 3 MB</small>
          </button>
        )}
        {removeImage && currentImageUrl && (
          <Button variant="secondary" size="sm" onClick={onRestore}>
            Undo remove (keep existing image)
          </Button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          style={{ display: 'none' }}
          onChange={handleFile}
        />
      </div>
      <span className="bf-field-hint">Upload a clear photo of the product. Images are stored securely on the server.</span>
    </div>
  );
}
