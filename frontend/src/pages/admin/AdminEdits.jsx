import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Upload,
  ExternalLink,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Layers,
  ArrowLeft,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, resolveMediaUrl } from '../../services/api';
import ConfirmDialog from '../../components/ConfirmDialog';

const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=80';

export default function AdminEdits() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCollection, setEditingCollection] = useState(null); // null, 'new', or collection object
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: '' }
  const [tableNotice, setTableNotice] = useState(null);

  const fetchCollections = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminCollections();
      setCollections(data || []);
    } catch (err) {
      console.error('Failed to load collections', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollections();
  }, []);

  const handleEditClick = (col) => {
    setEditingCollection({
      id: col.id,
      name: col.name,
      slug: col.slug,
      description: col.description || '',
      banner_image: col.banner_image || '',
    });
    setFeedback(null);
  };

  const handleAddNew = () => {
    setEditingCollection({
      id: null,
      name: '',
      slug: '',
      description: '',
      banner_image: '',
    });
    setFeedback(null);
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFeedback(null);
    try {
      const res = await api.uploadFile(file);
      setEditingCollection((prev) => ({
        ...prev,
        banner_image: res.url,
      }));
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to upload banner image' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingCollection.name || !editingCollection.slug) {
      setFeedback({ type: 'error', text: 'Name and URL slug are required' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      if (editingCollection.id) {
        await api.updateCollection(editingCollection.id, {
          name: editingCollection.name,
          slug: editingCollection.slug,
          description: editingCollection.description,
          banner_image: editingCollection.banner_image,
        });
        setFeedback({ type: 'success', text: `Collection "${editingCollection.name}" updated successfully!` });
      } else {
        await api.createCollection({
          name: editingCollection.name,
          slug: editingCollection.slug,
          description: editingCollection.description,
          banner_image: editingCollection.banner_image,
        });
        setFeedback({ type: 'success', text: `New Collection "${editingCollection.name}" created successfully!` });
      }
      window.dispatchEvent(new Event('collectionsUpdated'));
      fetchCollections();
      setTimeout(() => {
        setEditingCollection(null);
        setFeedback(null);
      }, 1500);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save collection' });
    } finally {
      setSaving(false);
    }
  };

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    edit: null,
    loading: false,
  });

  const promptDelete = (col) => {
    setConfirmDialog({
      isOpen: true,
      edit: col,
      loading: false,
    });
  };

  const handleConfirmDelete = async () => {
    const col = confirmDialog.edit;
    if (!col) return;
    setConfirmDialog((prev) => ({ ...prev, loading: true }));
    try {
      await api.deleteCollection(col.id);
      window.dispatchEvent(new Event('collectionsUpdated'));
      setTableNotice({ type: 'success', text: `Collection "${col.name}" was deleted successfully.` });
      setTimeout(() => setTableNotice(null), 4000);
      setConfirmDialog({ isOpen: false, edit: null, loading: false });
      fetchCollections();
    } catch (err) {
      setTableNotice({ type: 'error', text: err.message || 'Failed to delete collection' });
      setConfirmDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Notice Banner */}
      {tableNotice && (
        <div
          className={`p-4 rounded-sm text-xs flex items-center justify-between border shadow-sm ${
            tableNotice.type === 'error'
              ? 'bg-red-50 text-red-800 border-red-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {tableNotice.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            <span className="font-medium">{tableNotice.text}</span>
          </div>
          <button onClick={() => setTableNotice(null)} className="text-subText hover:text-charcoal">
            <X size={15} />
          </button>
        </div>
      )}

      {editingCollection ? (
        /* Edit / Create Form View (Focused editor: other collections are hidden) */
        <div className="space-y-6 animate-fadeIn">
          {/* Top Back Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setEditingCollection(null);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-subText hover:text-gold transition-colors font-semibold cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Back to Collections</span>
            </button>
          </div>

          <div className="bg-white border-2 border-gold/40 rounded-sm p-6 sm:p-8 space-y-6 shadow-luxury">
            <div className="flex items-center justify-between border-b border-luxuryBorder pb-3">
              <div className="flex items-center gap-2.5">
                <Sparkles size={18} className="text-gold" />
                <h3 className="font-serif text-lg text-charcoal font-medium">
                  {editingCollection.id ? `Edit Collection: ${editingCollection.name}` : 'Create New Collection'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingCollection(null);
                  setFeedback(null);
                }}
                className="text-subText hover:text-charcoal p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1">
                    Collection Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCollection.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setEditingCollection({
                        ...editingCollection,
                        name,
                        slug: !editingCollection.id
                          ? name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
                          : editingCollection.slug,
                      });
                    }}
                    placeholder="e.g. Surat Solitaire Edit"
                    className="w-full bg-ivory/30 border border-luxuryBorder px-3.5 py-2 text-xs text-charcoal focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCollection.slug}
                    onChange={(e) => setEditingCollection({ ...editingCollection, slug: e.target.value })}
                    placeholder="e.g. surat-solitaire-edit"
                    className="w-full bg-ivory/30 border border-luxuryBorder px-3.5 py-2 text-xs font-mono text-charcoal focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1">
                  Collection Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={editingCollection.description}
                  onChange={(e) => setEditingCollection({ ...editingCollection, description: e.target.value })}
                  placeholder="Optional brief description for this collection..."
                  className="w-full bg-ivory/30 border border-luxuryBorder p-3 text-xs text-charcoal focus:outline-none focus:border-gold"
                />
              </div>

              {/* Campaign Banner Photography */}
              <div>
                <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1">
                  Campaign Banner Photography
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <input
                    type="text"
                    value={editingCollection.banner_image}
                    onChange={(e) => setEditingCollection({ ...editingCollection, banner_image: e.target.value })}
                    placeholder="https://... or upload photo from device"
                    className="flex-1 bg-ivory/30 border border-luxuryBorder px-3.5 py-2 text-xs text-charcoal focus:outline-none focus:border-gold w-full"
                  />

                  <label className="btn-gold px-4 py-2 text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload size={14} />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={handleBannerUpload}
                    />
                  </label>
                </div>

                {editingCollection.banner_image && (
                  <div className="mt-3 relative w-full h-36 bg-ivory rounded border border-luxuryBorder overflow-hidden shadow-inner">
                    <img
                      src={resolveMediaUrl(editingCollection.banner_image)}
                      alt="Banner Preview"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setEditingCollection({ ...editingCollection, banner_image: '' })}
                      className="absolute top-2 right-2 bg-charcoal/80 text-white p-1 rounded hover:bg-red-600 transition-colors"
                      title="Remove image"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
              </div>

              {/* Actions & Inline Text Feedback */}
              <div className="pt-3 border-t border-luxuryBorder flex flex-col items-end gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCollection(null);
                      setFeedback(null);
                    }}
                    className="px-5 py-2 border border-luxuryBorder text-xs uppercase tracking-wider text-charcoal hover:bg-ivory cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-gold px-7 py-2 text-xs uppercase tracking-widest font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Save size={14} />
                    <span>{saving ? 'Saving...' : 'Save Edit'}</span>
                  </button>
                </div>

                {/* Text message below save button (no alerts!) */}
                {feedback && (
                  <div
                    className={`text-xs px-3.5 py-1.5 rounded transition-all flex items-center gap-1.5 font-medium ${
                      feedback.type === 'error'
                        ? 'text-red-700 bg-red-50 border border-red-200'
                        : 'text-emerald-800 bg-emerald-50 border border-emerald-200'
                    }`}
                  >
                    {feedback.type === 'error' ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
                    <span>{feedback.text}</span>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Overview Mode (Header Banner + Collections Grid) */
        <>
          {/* Luxury Header Banner (Matching Storefront Aesthetic) */}
          <div className="bg-white border border-luxuryBorder p-6 sm:p-8 rounded-sm shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <p className="text-[11px] uppercase tracking-[0.25em] text-gold font-semibold">
                  COLLECTIONS & EDITORIAL SHOWCASES
                </p>
                <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                <span className="text-[11px] text-subText font-mono">{collections.length} Live Collections</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal font-normal">
                Signature Collections & Campaigns
              </h2>
              <p className="text-xs sm:text-sm text-subText font-light leading-relaxed">
                Curate and manage capsule collections displayed on the public storefront — including Bridal Edit, Solitaire Showcase, Festival, and Heritage collections.
              </p>
            </div>

            <button
              onClick={handleAddNew}
              className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest flex items-center gap-2 shrink-0 font-semibold shadow-sm cursor-pointer"
            >
              <Plus size={15} />
              <span>Add New Collection</span>
            </button>
          </div>

          {/* Luxury Collections Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {loading ? (
              <div className="col-span-full text-center py-16 text-subText text-xs uppercase tracking-wider">
                Loading collections...
              </div>
            ) : collections.length === 0 ? (
              <div className="col-span-full bg-white border border-luxuryBorder p-16 text-center text-subText text-xs">
                No collections created yet. Click "Add New Collection" to create one.
              </div>
            ) : (
              collections.map((col) => (
                <div
                  key={col.id}
                  className="bg-white border border-luxuryBorder rounded-sm overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-luxury hover:border-gold/60 transition-all duration-300 group"
                >
                  {/* Card Banner Image */}
                  <div className="relative h-48 bg-ivory overflow-hidden">
                    <img
                      src={col.banner_image || DEFAULT_FALLBACK_IMAGE}
                      alt={col.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
                      }}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-charcoal/60 via-transparent to-transparent pointer-events-none" />

                    {/* Designs Count Pill */}
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md text-charcoal border border-luxuryBorder text-[10px] uppercase font-semibold px-2.5 py-1 rounded shadow-sm font-mono">
                      {col.product_count || 0} DESIGNS
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-2.5 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-gold font-semibold block">
                          Collection
                        </span>
                        <h3 className="font-serif text-lg text-charcoal font-medium group-hover:text-gold transition-colors mt-0.5">
                          {col.name}
                        </h3>
                      </div>

                      <Link
                        to={`/collections/${col.slug}`}
                        target="_blank"
                        className="p-1.5 rounded text-subText hover:text-gold hover:bg-ivory transition-colors"
                        title="Open public collection page"
                      >
                        <ExternalLink size={15} />
                      </Link>
                    </div>

                    <p className="text-xs text-subText font-light line-clamp-2 leading-relaxed">
                      {col.description || 'A hand-selected curation of our most exceptional diamond masterpieces.'}
                    </p>
                  </div>

                  {/* Card Actions Footer */}
                  <div className="px-5 py-3.5 bg-ivory/40 border-t border-luxuryBorder flex items-center justify-between">
                    <Link
                      to={`/collections/${col.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-gold hover:underline font-semibold"
                    >
                      <span>View in Store</span>
                      <ExternalLink size={11} />
                    </Link>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditClick(col)}
                        className="px-3.5 py-1.5 bg-white border border-luxuryBorder text-charcoal hover:border-gold hover:text-gold text-xs flex items-center gap-1.5 rounded transition-all font-medium shadow-2xs cursor-pointer"
                      >
                        <Edit2 size={12} />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => promptDelete(col)}
                        className="p-1.5 bg-white border border-luxuryBorder text-subText hover:text-red-600 hover:border-red-300 rounded transition-colors cursor-pointer"
                        title="Delete collection"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* In-app Confirmation Modal for Deleting Collections */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title="Delete Collection"
        message={`Are you sure you want to delete the collection "${confirmDialog.edit?.name}"? Pieces assigned to this collection will remain in products.`}
        confirmText="Delete Collection"
        loading={confirmDialog.loading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDialog({ isOpen: false, edit: null, loading: false })}
      />
    </div>
  );
}
