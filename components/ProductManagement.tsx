import React, { useEffect, useState } from 'react';
import { db } from '../services/mockDb';
import { Product } from '../types';
import { Plus, Trash2, Edit2, Save, X, Image as ImageIcon, ToggleLeft, ToggleRight, Search, Package } from 'lucide-react';

export const ProductManagement = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newProduct, setNewUser] = useState({ name: '', price: '', isAvailable: true, imageUrl: '' });
  const [pricesToday, setPricesToday] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // State for inline editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', price: '', imageUrl: '' });

  useEffect(() => {
    setProducts(db.getProducts());
    setPricesToday(db.getPriceStatus());
    
    return db.subscribe('products', () => {
        setProducts(db.getProducts());
        setPricesToday(db.getPriceStatus());
    });
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) return;
    
    db.addProduct({
        name: newProduct.name,
        price: parseFloat(newProduct.price),
        isAvailable: newProduct.isAvailable,
        imageUrl: newProduct.imageUrl
    });
    setNewUser({ name: '', price: '', isAvailable: true, imageUrl: '' });
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    // Adding a small timeout to allow UI ripple/feedback if any, but mostly standard confirm
    if (window.confirm('دڵنیایت لە سڕینەوەی ئەم بەرهەمە؟')) {
        db.deleteProduct(id);
    }
  };

  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setEditForm({
      name: product.name,
      price: product.price.toString(),
      imageUrl: product.imageUrl || ''
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({ name: '', price: '', imageUrl: '' });
  };

  const handleSaveEdit = (id: string) => {
    if (!editForm.name || !editForm.price) return;

    db.updateProduct(id, {
      name: editForm.name,
      price: parseFloat(editForm.price),
      imageUrl: editForm.imageUrl
    });
    setEditingId(null);
  };

  const togglePriceMode = () => {
      const newState = !pricesToday;
      const count = db.setPriceStatus(newState);
      setPricesToday(newState);
      
      if (newState && count > 0) {
          alert(`نرخەکان نوێکرانەوە: بڕی پارەی ${count} داواکاری خرایە سەر قەرزی کڕیارەکان.`);
      }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-2xl font-bold text-gray-800">کۆگای بەرهەمەکان</h2>
            
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                {/* Price Mode Toggle */}
                <button 
                    onClick={togglePriceMode}
                    className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 rounded-lg border transition-all text-sm whitespace-nowrap ${
                        pricesToday 
                        ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100' 
                        : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                    }`}
                >
                    {pricesToday ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                    <span className="font-bold">
                        {pricesToday ? 'نرخی ئەمڕۆ' : 'نرخی دوێنی'}
                    </span>
                </button>

                {/* Add Product Button */}
                <button 
                    onClick={() => setIsAdding(!isAdding)}
                    className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 shadow-sm whitespace-nowrap text-sm font-medium"
                >
                    {isAdding ? <X size={18} /> : <Plus size={18} />}
                    <span>{isAdding ? 'پاشگەزبوونەوە' : 'زیادکردنی بەرهەم'}</span>
                </button>
            </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
            <input 
                type="text" 
                placeholder="گەڕان بەدوای بەرهەم..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-lg py-2 pr-4 pl-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
            <div className="absolute left-3 top-2.5 text-gray-400">
               <Search size={16} />
            </div>
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 animate-in fade-in slide-in-from-top-4">
            <h3 className="font-bold mb-4 flex items-center gap-2"><Package size={20} /> بەرهەمی نوێ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <input 
                    placeholder="ناوی بەرهەم"
                    value={newProduct.name}
                    onChange={e => setNewUser({...newProduct, name: e.target.value})}
                    className="border rounded-lg p-2 text-sm"
                    required
                />
                <input 
                    type="number"
                    step="250"
                    placeholder="نرخ"
                    value={newProduct.price}
                    onChange={e => setNewUser({...newProduct, price: e.target.value})}
                    className="border rounded-lg p-2 text-sm"
                    required
                />
                <input 
                    placeholder="بەستەری وێنە URL (ئارەزوومەندانە)"
                    value={newProduct.imageUrl}
                    onChange={e => setNewUser({...newProduct, imageUrl: e.target.value})}
                    className="border rounded-lg p-2 text-sm text-left sm:col-span-2"
                    dir="ltr"
                />
                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                    <button type="submit" className="w-full sm:w-auto bg-green-600 text-white rounded-lg py-2 px-8 flex items-center justify-center gap-2 hover:bg-green-700 font-bold transition-colors">
                        <Save size={18} /> هەڵگرتن
                    </button>
                </div>
            </div>
        </form>
      )}

      {/* Grid View */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-20 sm:pb-0">
        {filteredProducts.map(product => (
            <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden group flex flex-col hover:shadow-md transition-shadow h-full">
                {editingId === product.id ? (
                    <div className="p-3 flex flex-col h-full animate-in fade-in">
                        <div className="text-center font-bold text-indigo-900 border-b pb-2 mb-2 text-sm">دەستکاری</div>
                        
                        <div className="space-y-3 flex-1">
                             <div>
                                <label className="text-xs font-semibold text-gray-500 mb-1 block">وێنە URL</label>
                                <input 
                                    className="w-full border border-gray-300 rounded p-1.5 text-xs text-left" 
                                    placeholder="https://..."
                                    value={editForm.imageUrl}
                                    onChange={e => setEditForm({...editForm, imageUrl: e.target.value})}
                                    dir="ltr"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 mb-1 block">ناو</label>
                                <input 
                                    className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                                    value={editForm.name}
                                    onChange={e => setEditForm({...editForm, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 mb-1 block">نرخ</label>
                                <input 
                                    type="number" step="250"
                                    className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                                    value={editForm.price}
                                    onChange={e => setEditForm({...editForm, price: e.target.value})}
                                />
                            </div>
                        </div>

                        <div className="flex gap-2 mt-4 pt-2 border-t">
                            <button onClick={() => handleSaveEdit(product.id)} className="flex-1 bg-green-600 text-white py-1.5 rounded-lg text-sm hover:bg-green-700 flex items-center justify-center transition-colors">
                                <Save size={16} />
                            </button>
                            <button onClick={cancelEditing} className="flex-1 bg-gray-100 text-gray-700 py-1.5 rounded-lg text-sm hover:bg-gray-200 flex items-center justify-center transition-colors">
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                         <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden group-hover:opacity-95 transition-opacity">
                            {product.imageUrl ? (
                                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                    <ImageIcon size={32} />
                                </div>
                            )}
                            
                            {/* Quick Status Toggle */}
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    db.updateProduct(product.id, { isAvailable: !product.isAvailable });
                                }}
                                className={`absolute top-2 right-2 px-2 py-1 rounded-md text-[10px] font-bold shadow-sm backdrop-blur-md transition-colors border ${
                                    product.isAvailable 
                                    ? 'bg-white/90 text-green-700 border-green-100 hover:bg-white' 
                                    : 'bg-red-500/90 text-white border-red-500 hover:bg-red-600'
                                }`}
                            >
                                {product.isAvailable ? 'بەردەستە' : 'نەماوە'}
                            </button>
                        </div>

                        <div className="p-3 flex-1 flex flex-col">
                            <h3 className="font-bold text-gray-900 text-sm line-clamp-2 mb-1 h-10">{product.name}</h3>
                            <div className="mt-auto pt-2 border-t border-gray-50 flex justify-between items-center">
                                <p className="text-indigo-600 font-bold">{product.price.toLocaleString()} <span className="text-[10px] text-gray-500">د.ع</span></p>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="grid grid-cols-2 divide-x divide-x-reverse divide-gray-100 border-t border-gray-100 bg-gray-50">
                             <button 
                                onClick={() => startEditing(product)} 
                                className="py-2.5 flex items-center justify-center text-indigo-600 hover:bg-indigo-50 hover:text-indigo-800 transition-colors"
                                title="دەستکاری"
                            >
                                <Edit2 size={16} />
                            </button>
                            <button 
                                onClick={() => handleDelete(product.id)} 
                                className="py-2.5 flex items-center justify-center text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                                title="سڕینەوە"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </>
                )}
            </div>
        ))}

        {/* Empty State */}
        {filteredProducts.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                <Package size={48} className="mb-3 opacity-20" />
                <p>هیچ بەرهەمێک نەدۆزرایەوە.</p>
            </div>
        )}
      </div>
    </div>
  );
};