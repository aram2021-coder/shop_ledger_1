import React, { useEffect, useState } from 'react';
import { db } from '../services/mockDb';
import { Product, User, CartItem } from '../types';
import { ShoppingCart, Plus, Minus, Package, AlertTriangle } from 'lucide-react';

export default function CustomerHome({ user }: { user: User }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [pricesToday, setPricesToday] = useState(true);

  useEffect(() => {
    setProducts(db.getProducts());
    setPricesToday(db.getPriceStatus());
    
    return db.subscribe('products', () => {
        setProducts(db.getProducts());
        setPricesToday(db.getPriceStatus());
    });
  }, []);

  const addToCart = (product: Product) => {
    setCart(prev => {
        const existing = prev.find(item => item.productId === product.id);
        if (existing) {
            return prev.map(item => item.productId === product.id 
                ? { ...item, quantity: item.quantity + 1 }
                : item
            );
        }
        return [...prev, { productId: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
        if (item.productId === productId) {
            return { ...item, quantity: Math.max(0, item.quantity + delta) };
        }
        return item;
    }).filter(item => item.quantity > 0));
  };

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    
    db.placeOrder({
        customerId: user.uid,
        customerName: user.name,
        items: cart,
        totalPrice: totalPrice,
    });
    
    setCart([]);
    setShowCart(false);
    alert('داواکارییەکەت نێردرا! چاوەڕوانی پەسەندکردنی ئەدمین بکە.');
  };

  return (
    <div className="relative min-h-[calc(100vh-100px)] pb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">بەرهەمە بەردەستەکان</h2>
        {cart.length > 0 && (
            <button 
                onClick={() => setShowCart(true)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 hover:bg-indigo-700 transition"
            >
                <ShoppingCart size={20} />
                <span className="font-bold">{cart.reduce((s, i) => s + i.quantity, 0)}</span>
            </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {products.map(product => (
            <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                <div className="h-40 bg-gray-100 relative">
                    {product.imageUrl ? (
                        <img 
                            src={product.imageUrl} 
                            alt={product.name} 
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                             <Package size={48} />
                        </div>
                    )}
                    {!product.isAvailable && (
                        <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                                نەماوە
                            </span>
                        </div>
                    )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-bold text-gray-900 mb-1">{product.name}</h3>
                    <p className="text-indigo-600 font-bold text-lg mb-4">{product.price.toLocaleString()} د.ع</p>
                    <button 
                        onClick={() => addToCart(product)}
                        disabled={!product.isAvailable}
                        className="mt-auto w-full bg-indigo-50 text-indigo-700 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {product.isAvailable ? 'خستنە سەبەتە' : 'نەماوە'}
                    </button>
                </div>
            </div>
        ))}
      </div>

      {/* Yesterday Price Warning Banner */}
      {!pricesToday && (
        <div className="fixed bottom-4 left-4 right-4 bg-amber-100 border-l-4 border-amber-500 text-amber-700 p-4 rounded-lg shadow-lg flex items-center justify-center gap-3 z-40 animate-in slide-in-from-bottom-5">
            <AlertTriangle className="w-6 h-6" />
            <span className="font-bold">ئاگاداری: نرخەکان هی دوێنێن و ڕەنگە گۆڕانکارییان بەسەردا بێت.</span>
        </div>
      )}

      {/* Cart Modal/Overlay */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
            <div className="w-full max-w-md bg-white h-full shadow-2xl p-6 flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <ShoppingCart /> سەبەتەکەت
                    </h2>
                    <button onClick={() => setShowCart(false)} className="text-gray-500 hover:text-gray-800">داخستن</button>
                </div>
                
                <div className="flex-1 overflow-y-auto space-y-4">
                    {cart.map(item => (
                        <div key={item.productId} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                            <div>
                                <p className="font-medium">{item.name}</p>
                                <p className="text-sm text-gray-500">{item.price.toLocaleString()} د.ع</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button onClick={() => updateQuantity(item.productId, -1)} className="p-1 hover:bg-gray-200 rounded"><Minus size={16}/></button>
                                <span className="font-bold w-4 text-center">{item.quantity}</span>
                                <button onClick={() => updateQuantity(item.productId, 1)} className="p-1 hover:bg-gray-200 rounded"><Plus size={16}/></button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="border-t pt-4 mt-4">
                    <div className="flex justify-between text-xl font-bold mb-4">
                        <span>کۆی گشتی</span>
                        <span>{totalPrice.toLocaleString()} د.ع</span>
                    </div>
                    <button 
                        onClick={handlePlaceOrder}
                        className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 shadow-lg"
                    >
                        ناردنی داواکاری (زیادکردن بۆ قەرز)
                    </button>
                    <p className="text-center text-xs text-gray-400 mt-2">بە ناردنی ئەم داواکارییە، بڕەکە دەچێتە سەر قەرزی دوکانەکەت.</p>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}