import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Tag, Truck, ShieldCheck } from 'lucide-react';
import { CartItem } from '../types';
import { formatPrice } from '../utils/format';
import { ImagePreview } from './ImagePreview';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (cartItemId: string, quantity: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedCheckout: (sellerId?: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onProceedCheckout,
}) => {
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(null);
  if (!isOpen) return null;

  // 3. AUTOMATIC PRICE CALCULATION
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const totalOriginal = items.reduce(
    (sum, item) =>
      sum + (item.product.originalPrice > item.product.price ? item.product.originalPrice : item.product.price) * item.quantity,
    0
  );

  const totalDiscount = Math.max(0, totalOriginal - subtotal);
  const freeDeliveryThreshold = 25000;
  const shippingCharge = subtotal >= freeDeliveryThreshold ? 0 : items.length > 0 ? 1500 : 0;
  const finalOrderTotal = subtotal + shippingCharge;

  const progressToFreeDelivery = Math.min(
    100,
    Math.round((subtotal / freeDeliveryThreshold) * 100)
  );
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);

  return (
    <div className="kk-cart-overlay fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#031b14]/75 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="kk-cart-drawer z-10 flex w-screen max-w-lg flex-col border-l border-emerald-700 bg-[#0A4A26] text-white shadow-2xl animate-in slide-in-from-right duration-300">
          
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-[#063b2a] to-[#0b6846] text-white flex items-center justify-between border-b border-[#1b2b4e]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[#E6007E] rounded-xl text-white shadow-xs">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-base tracking-tight">Shopping Cart</h3>
                <span className="text-xs text-pink-200 font-medium">
                  {items.length} {items.length === 1 ? 'product' : 'products'} • Kasuwar Kanawa
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart delivery threshold information */}
          <div className="border-b border-emerald-700 bg-[#0b6846] p-3.5 text-xs">
            {remainingForFree > 0 ? (
              <p className="font-medium leading-relaxed text-green-50">
                Add <span className="font-bold text-[#f6b84b]">{formatPrice(remainingForFree)}</span> to reach the cart's current delivery-charge threshold. Delivery fees and eligibility depend on the seller and destination and are confirmed at checkout.
              </p>
            ) : (
              <p className="flex items-start gap-2 font-semibold leading-relaxed text-green-100">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#f6b84b]" />
                <span>Your cart has reached its current delivery-charge threshold. The seller will confirm delivery availability and any applicable charges at checkout.</span>
              </p>
            )}
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#063b2a]" role="progressbar" aria-label="Cart delivery threshold progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressToFreeDelivery}>
              <div className="h-full rounded-full bg-[#f6b84b] transition-all duration-300" style={{ width: `${progressToFreeDelivery}%` }} />
            </div>
          </div>

          {/* Checkout is grouped by seller because each order is fulfilled and tracked by one seller. */}
          {items.length > 0 && (() => {
            const sellerGroups = Array.from(items.reduce((groups, item) => {
              const sellerId = item.product.sellerId || 'unknown-seller';
              const group = groups.get(sellerId) || { sellerId, name: item.product.sellerBusinessName || item.product.sellerName || 'Marketplace seller', items: [], total: 0 };
              group.items.push(item);
              group.total += item.product.price * item.quantity;
              groups.set(sellerId, group);
              return groups;
            }, new Map<string, { sellerId: string; name: string; items: CartItem[]; total: number }>() ).values());
            return sellerGroups.length > 1 ? (
              <div className="border-b border-emerald-700 bg-[#063b2a] p-3 space-y-2">
                <p className="text-xs font-bold text-white">Checkout by seller</p>
                <p className="text-[10px] text-green-100/80">Products from different sellers are placed as separate orders. Choose a seller to continue.</p>
                {sellerGroups.map((group) => (
                  <div key={group.sellerId} className="flex items-center justify-between gap-2 rounded-lg bg-[#0b6846] p-2">
                    <div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{group.name}</p><p className="text-[10px] text-green-100">{group.items.reduce((n, item) => n + item.quantity, 0)} item(s) · {formatPrice(group.total)}</p></div>
                    <button type="button" onClick={() => onProceedCheckout(group.sellerId)} className="shrink-0 rounded-lg bg-[#f68b1e] px-3 py-2 text-[10px] font-extrabold text-[#17210d]">Checkout seller</button>
                  </div>
                ))}
              </div>
            ) : null;
          })()}

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-green-100">
                <div className="w-16 h-16 rounded-full bg-[#063b2a] flex items-center justify-center text-[#E6007E] mb-3">
                  <ShoppingBag className="w-8 h-8 opacity-60" />
                </div>
                <h4 className="font-bold text-base text-white">Your shopping cart is empty</h4>
                <p className="text-xs text-green-100/80 mt-1 max-w-xs">
                  Discover flash sales, authentic Kano shadda, gadgets and special offers!
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-4 px-5 py-2.5 bg-[#E6007E] text-white text-xs font-bold rounded-xl hover:bg-[#D00071] transition-all cursor-pointer shadow-xs"
                >
                  Start Shopping Now
                </button>
              </div>
            ) : (
              items.map((item) => {
                const itemTotal = item.product.price * item.quantity;
                const hasDiscount = item.product.originalPrice > item.product.price;
                const selectedColorIndex = item.selectedColor ? (item.product.colors || []).indexOf(item.selectedColor) : -1;
                const cartImage = selectedColorIndex >= 0 ? (item.product.images?.[selectedColorIndex + 1] || (item.product.images?.length === item.product.colors?.length ? item.product.images[selectedColorIndex] : undefined) || item.product.image) : item.product.image;

                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl border border-emerald-700 bg-[#0b6846] hover:bg-[#116b49] transition-colors space-y-2.5"
                  >
                    <div className="flex gap-3">
                      {/* Product Image */}
                      <div className="shrink-0 flex flex-col items-center gap-1">
                        <button type="button" onClick={() => setPreviewImage({ src: cartImage, alt: item.product.name })} className="rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E6007E]" aria-label={`Preview ${item.product.name} image`}>
                          <img src={cartImage} alt={item.product.name} className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-contain bg-white border border-slate-200 shadow-2xs" />
                        </button>
                        <span className="text-[9px] text-[#E6007E] font-semibold">Tap to preview</span>
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight">
                            {item.product.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="text-slate-400 hover:text-red-600 p-1 rounded-md transition-colors cursor-pointer shrink-0"
                            title="Remove product"
                            aria-label={`Remove ${item.product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Selected Color, Size & Variation (Section 1) */}
                        <div className="flex flex-wrap gap-1.5 mt-1.5 text-[10px]">
                          {item.selectedColor && (
                            <span className="px-2 py-0.5 bg-[#063b2a] border border-emerald-700 rounded-md text-green-100 font-semibold">
                              Selected design: <strong className="text-white">{item.selectedColor}</strong>
                            </span>
                          )}
                          {item.selectedSize && (
                            <span className="px-2 py-0.5 bg-[#063b2a] border border-emerald-700 rounded-md text-green-100 font-semibold">
                              Size: <strong className="text-white">{item.selectedSize}</strong>
                            </span>
                          )}
                          {item.selectedVariation && (
                            <span className="px-2 py-0.5 bg-[#063b2a] border border-emerald-700 rounded-md text-green-100 font-semibold">
                              Opt: <strong className="text-white">{item.selectedVariation}</strong>
                            </span>
                          )}
                        </div>

                        {/* Price & Discount */}
                        <div className="flex items-baseline gap-1.5 mt-2">
                          <span className="text-xs font-black text-white">
                            {formatPrice(item.product.price)}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-[10px] text-slate-400 line-through">
                                {formatPrice(item.product.originalPrice)}
                              </span>
                              <span className="text-[9px] font-black bg-pink-100 text-[#E6007E] px-1 py-0.2 rounded-sm">
                                -{item.product.discountPercentage}%
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantity Controls & Individual Product Total */}
                    <div className="flex items-center justify-between pt-2 border-t border-emerald-700 text-xs">
                      {/* Quantity Management (- / +) */}
                      <div className="flex items-center border border-emerald-700 rounded-lg bg-[#063b2a] overflow-hidden shadow-2xs">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          className="px-2.5 py-1 hover:bg-[#0b6846] text-green-100 font-bold transition-colors cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 py-1 font-black text-white min-w-[28px] text-center text-xs">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          className="px-2.5 py-1 hover:bg-[#0b6846] text-green-100 font-bold transition-colors cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Individual Product Total */}
                      <div className="text-right">
                        <span className="text-[10px] text-green-100/70 block font-medium">Item Total</span>
                        <span className="text-sm font-black text-[#E6007E] tabular-nums">
                          {formatPrice(itemTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 3. AUTOMATIC PRICE CALCULATION SUMMARY & CHECKOUT BUTTON */}
          {items.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-emerald-700 bg-[#063b2a] space-y-3.5 shadow-lg">
              {/* Detailed Breakdown */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-green-100">
                  <span>Total Product Price:</span>
                  <span className="font-bold text-white tabular-nums">{formatPrice(subtotal)}</span>
                </div>

                {totalDiscount > 0 && (
                  <div className="flex justify-between text-green-200">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-green-300" />
                      <span>Product Discounts:</span>
                    </span>
                    <span className="font-bold tabular-nums">-{formatPrice(totalDiscount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-green-100">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    <span>Estimated delivery charge:</span>
                  </span>
                  <span className={`font-bold tabular-nums ${shippingCharge === 0 ? 'text-green-300' : 'text-white'}`}>
                    {shippingCharge === 0 ? '₦0 estimated' : formatPrice(shippingCharge)}
                  </span>
                </div>

                <div className="pt-2 border-t border-emerald-700 flex justify-between items-baseline">
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    Final Order Total:
                  </span>
                  <span className="text-xl font-black text-[#E6007E] tabular-nums">
                    {formatPrice(finalOrderTotal)}
                  </span>
                </div>
              </div>

              {/* Proceed to Checkout Action */}
              <button
                type="button"
                disabled={items.some((item) => item.product.sellerId !== items[0]?.product.sellerId)}
                onClick={() => {
                  onClose();
                  onProceedCheckout();
                }}
                className="w-full py-3.5 bg-[#E6007E] hover:bg-[#D00071] disabled:opacity-50 disabled:cursor-not-allowed active:scale-98 text-white font-black text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{items.some((item) => item.product.sellerId !== items[0]?.product.sellerId) ? 'Choose seller above to checkout' : `Proceed to Checkout (${formatPrice(finalOrderTotal)})`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center text-[10px] text-green-100/70">
                Secure checkout. Final delivery availability and charges are confirmed at checkout.
              </div>
            </div>
          )}
        </div>
      </div>
      <ImagePreview src={previewImage?.src || ''} alt={previewImage?.alt || 'Product image'} isOpen={!!previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
};
