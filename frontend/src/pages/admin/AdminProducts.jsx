import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Search, Check, X, Image as ImageIcon, ArrowUpDown, Film, ExternalLink, Eye } from 'lucide-react';
import { api } from '../../services/api';
import AdminProductEdit, { isVideoUrl } from './AdminProductEdit';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'asc' | 'desc' | 'oldest'
  const [loading, setLoading] = useState(true);
  const [newlyAddedId, setNewlyAddedId] = useState(null);

  // Editing state
  const [editingProductId, setEditingProductId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const fetchProducts = async (overrideSort, overrideSearch, overrideCategory) => {
    setLoading(true);
    const currentSort = overrideSort !== undefined ? overrideSort : sortOrder;
    const currentSearch = overrideSearch !== undefined ? overrideSearch : search;
    const currentCategory = overrideCategory !== undefined ? overrideCategory : selectedCategory;

    try {
      const res = await api.getAdminProducts({
        search: currentSearch || undefined,
        category_id: currentCategory || undefined,
        sort: currentSort,
      });
      let items = res.items || [];
      if (currentSort === 'asc') {
        items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      } else if (currentSort === 'desc') {
        items.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      } else if (currentSort === 'oldest') {
        items.sort((a, b) => a.id - b.id);
      } else if (currentSort === 'newest') {
        items.sort((a, b) => b.id - a.id);
      }
      setProducts(items);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to load admin products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([api.getCategories(), api.getCollections()])
      .then(([cats, cols]) => {
        setCategories(cats);
        setCollections(cols);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [search, selectedCategory, sortOrder]);

  const [notice, setNotice] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    productId: null,
    productName: '',
    loading: false,
  });

  const handleDelete = (id, name) => {
    setConfirmDialog({
      isOpen: true,
      productId: id,
      productName: name,
      loading: false,
    });
  };

  const handleConfirmDelete = async () => {
    const { productId: id, productName: name } = confirmDialog;
    if (!id) return;
    setConfirmDialog((prev) => ({ ...prev, loading: true }));
    try {
      await api.deleteProduct(id);
      setNotice({ type: 'success', text: `Product "${name}" was deleted successfully.` });
      setTimeout(() => setNotice(null), 4000);
      setConfirmDialog({ isOpen: false, productId: null, productName: '', loading: false });
      fetchProducts();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Failed to delete product' });
      setConfirmDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleToggleActive = async (product) => {
    try {
      await api.updateProduct(product.id, { is_active: !product.is_active });
      setNotice({ type: 'success', text: `Product "${product.name}" status changed to ${!product.is_active ? 'Active' : 'Inactive'}.` });
      setTimeout(() => setNotice(null), 3000);
      fetchProducts();
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Failed to update status' });
    }
  };

  if (editingProductId || isCreating) {
    return (
      <AdminProductEdit
        productId={editingProductId}
        categories={categories}
        collections={collections}
        onCategoriesUpdated={() => {
          Promise.all([api.getCategories(), api.getCollections()])
            .then(([cats, cols]) => {
              setCategories(cats);
              setCollections(cols);
            })
            .catch(console.error);
        }}
        onClose={(result) => {
          setEditingProductId(null);
          setIsCreating(false);
          if (result?.success) {
            setSearch('');
            setSelectedCategory('');
            setSortOrder('newest');
            if (result.message) {
              setNotice({ type: 'success', text: result.message });
              setTimeout(() => setNotice(null), 6000);
            }
            if (result.createdProduct?.id) {
              setNewlyAddedId(result.createdProduct.id);
              setTimeout(() => setNewlyAddedId(null), 8000);
            }
            fetchProducts('newest', '', '');
          } else {
            fetchProducts();
          }
          Promise.all([api.getCategories(), api.getCollections()])
            .then(([cats, cols]) => {
              setCategories(cats);
              setCollections(cols);
            })
            .catch(console.error);
        }}
      />
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Action Notice */}
      {notice && (
        <div
          className={`p-3.5 rounded text-xs flex items-center justify-between border ${
            notice.type === 'error'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          <span className="font-medium">{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-subText hover:text-charcoal ml-2">
            &times;
          </button>
        </div>
      )}

      {/* Controls Bar */}
      <div className="bg-white border border-luxuryBorder p-4 rounded-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search box */}
          <div className="relative flex-1 sm:w-64">
            <Search size={15} className="absolute left-3 top-2.5 text-subText" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-ivory/30 border border-luxuryBorder pl-9 pr-3 py-1.5 text-xs text-charcoal focus:outline-none focus:border-gold"
            />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-ivory/30 border border-luxuryBorder px-3 py-1.5 text-xs text-charcoal focus:outline-none focus:border-gold cursor-pointer"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Sort Filter (Ascending & Descending) */}
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="bg-ivory/30 border border-luxuryBorder px-3 py-1.5 text-xs text-charcoal focus:outline-none focus:border-gold cursor-pointer font-medium"
            title="Sort products"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="asc">Sort: Ascending (A–Z)</option>
            <option value="desc">Sort: Descending (Z–A)</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>

        <button
          onClick={() => setIsCreating(true)}
          className="btn-gold px-5 py-2 text-xs uppercase tracking-widest flex items-center gap-1.5 shrink-0"
        >
          <Plus size={15} />
          <span>Add New Jewellery</span>
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-luxuryBorder rounded-sm shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-charcoal">
            <thead className="bg-ivory/80 text-[11px] uppercase tracking-wider text-subText border-b border-luxuryBorder">
              <tr>
                <th
                  onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                  className="p-3 cursor-pointer hover:text-gold transition-colors select-none group"
                  title="Click to toggle Ascending / Descending"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Product</span>
                    <ArrowUpDown
                      size={12}
                      className={sortOrder === 'asc' || sortOrder === 'desc' ? 'text-gold' : 'text-subText/40 group-hover:text-gold'}
                    />
                  </div>
                </th>
                <th className="p-3">Category</th>
                <th className="p-3">Variants</th>
                <th className="p-3">Collections</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-luxuryBorder/50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-subText">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-subText">
                    No products found. Click "Add New Jewellery" to create one.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const isJustAdded = p.id === newlyAddedId;
                  return (
                    <tr
                      key={p.id}
                      className={`transition-all duration-500 ${
                        isJustAdded
                          ? 'bg-emerald-50/70 border-l-4 border-l-emerald-600'
                          : 'hover:bg-ivory/20'
                      }`}
                    >
                      <td className="p-3 flex items-center gap-3">
                        <Link
                          to={`/product/${p.slug}`}
                          className="shrink-0 group/thumb block relative"
                          title={`View ${p.name} on website`}
                        >
                          {isVideoUrl(p.primary_image) ? (
                            <div className="relative w-12 h-12 bg-neutral-900 rounded border border-luxuryBorder group-hover/thumb:border-gold overflow-hidden shrink-0 flex items-center justify-center transition-colors shadow-2xs">
                              <video
                                src={p.primary_image}
                                muted
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/30 group-hover/thumb:bg-black/10 flex items-center justify-center pointer-events-none transition-colors">
                                <span className="bg-charcoal/90 text-gold text-[8px] font-mono font-bold px-1 py-0.5 rounded-xs border border-gold/40 flex items-center gap-0.5 shadow-sm">
                                  <Film size={8} /> VIDEO
                                </span>
                              </div>
                            </div>
                          ) : (
                            <img
                              src={p.primary_image || '/logo.png'}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/logo.png';
                              }}
                              className="w-12 h-12 object-cover bg-ivory rounded border border-luxuryBorder group-hover/thumb:border-gold shrink-0 transition-colors shadow-2xs"
                            />
                          )}
                        </Link>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Link
                              to={`/product/${p.slug}`}
                              className="font-serif font-medium text-charcoal text-sm hover:text-gold transition-colors inline-flex items-center gap-1.5 group/link"
                              title={`View ${p.name} on website`}
                            >
                              <span>{p.name}</span>
                              <ExternalLink size={12} className="opacity-0 group-hover/link:opacity-100 text-gold transition-opacity shrink-0" />
                            </Link>
                            {isJustAdded && (
                              <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-xs uppercase tracking-wide">
                                Just Added
                              </span>
                            )}
                          </div>
                          <Link
                            to={`/product/${p.slug}`}
                            className="text-[10px] text-subText font-mono hover:text-gold transition-colors block truncate max-w-[220px]"
                            title={`/product/${p.slug}`}
                          >
                            /{p.slug}
                          </Link>
                        </div>
                      </td>

                    <td className="p-3 font-medium text-subText">
                      {p.category_name || 'Unassigned'}
                    </td>

                    <td className="p-3">
                      <span className="bg-ivory border border-luxuryBorder px-2 py-0.5 rounded text-[11px] font-mono">
                        {p.variants_count} variants
                      </span>
                    </td>

                    <td className="p-3">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {p.collections?.map((c) => (
                          <span key={c} className="bg-gold/10 text-gold text-[10px] px-1.5 py-0.5 rounded">
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleToggleActive(p)}
                        className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded font-medium ${
                          p.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    <td className="p-3 text-right space-x-1.5">
                      <Link
                        to={`/product/${p.slug}`}
                        className="p-1.5 text-subText hover:text-gold transition-colors inline-block"
                        title="View Product Page"
                      >
                        <Eye size={16} />
                      </Link>
                      <button
                        onClick={() => setEditingProductId(p.id)}
                        className="p-1.5 text-subText hover:text-gold transition-colors inline-block cursor-pointer"
                        title="Edit product, variants & images"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id, p.name)}
                        className="p-1.5 text-subText hover:text-red-600 transition-colors inline-block cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
      </div>

      {/* In-app Confirmation Modal for Deleting Products */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Delete Fine Jewellery Creation"
        message={`Are you sure you want to delete "${confirmDialog.productName}"? This will permanently remove this creation along with all its gold purities, metal tone variants, and photography.`}
        confirmText="Delete Creation"
        loading={confirmDialog.loading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDialog({ isOpen: false, productId: null, productName: '', loading: false })}
      />
    </div>
  );
}
