import { Button, EmptyState, Modal } from '@shared/components';
import { formatCurrencyEtb } from '@shared/lib/format.js';
import { ProductMedia } from './ProductMedia.jsx';

export function CartDrawer({ cart, setCart, onClose, onCheckout }) {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.product.price_cents) * item.quantity, 0);

  return (
    <Modal
      drawer
      eyebrow="YOUR SELECTION"
      title={`Your bag (${count})`}
      onClose={onClose}
      labelledBy="cart-title"
    >
      {cart.length === 0 ? (
        <EmptyState
          icon="♡"
          title="Your bag is waiting"
          description="Take a look around and find something that feels right for your routine."
          action={<Button variant="primary" arrow onClick={onClose}>Explore the shop</Button>}
        />
      ) : (
        <div className="drawer-body">
          <div className="cart-items">
            {cart.map(({ product, quantity }) => {
              const maxQty = Math.max(1, Math.min(20, Number(product.stock_count) || 20));
              return (
                <div className="cart-row" key={product.id}>
                  <ProductMedia product={product} index={product.name.length} className="cart-thumb" />
                  <div className="cart-product">
                    <span className="product-brand">{product.brand}</span>
                    <strong>{product.name}</strong>
                    <span className="cart-line-price">{formatCurrencyEtb(product.price_cents)}</span>
                    <div className="quantity-control">
                      <button
                        type="button"
                        onClick={() => setCart((items) => items.map((item) => (
                          item.product.id === product.id
                            ? { ...item, quantity: Math.max(1, item.quantity - 1) }
                            : item
                        )))}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setCart((items) => items.map((item) => (
                          item.product.id === product.id
                            ? { ...item, quantity: Math.min(maxQty, item.quantity + 1) }
                            : item
                        )))}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="remove-item"
                        onClick={() => setCart((items) => items.filter((item) => item.product.id !== product.id))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cart-summary">
            <div className="cart-summary-row">
              <span>Subtotal</span>
              <strong>{formatCurrencyEtb(subtotal)}</strong>
            </div>
            <p className="cart-summary-note">Delivery fee is confirmed for your area at checkout.</p>
            <Button variant="primary" full arrow onClick={onCheckout}>Continue to checkout</Button>
            <p className="secure-note"><span>✦</span> Secure hosted checkout with Chapa</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
