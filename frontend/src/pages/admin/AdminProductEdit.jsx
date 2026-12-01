import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
  CheckCircle,
  AlertCircle,
  X,
  Sparkles,
  Layers,
  RefreshCw,
  Check,
  Edit2,
  ExternalLink,
  Video,
  Film,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';
import ConfirmDialog from '../../components/ConfirmDialog';

export const isVideoUrl = (url) => typeof url === 'string' && /\.(mp4|webm|mov|ogg|m4v)(\?.*)?$/i.test(url);

const DEFAULT_PURITY_OPTIONS = ['14kt', '18kt', '22kt', '24kt', '9kt'];
const DEFAULT_METAL_COLOUR_OPTIONS = ['Yellow Gold', 'Rose Gold', 'White Gold'];

const DEFAULT_PURITY_ITEMS = [
  { id: 1, name: '14kt' },
  { id: 2, name: '18kt' },
  { id: 3, name: '22kt' },
  { id: 4, name: '24kt' },
  { id: 5, name: '9kt' },
];

const DEFAULT_METAL_COLOUR_ITEMS = [
  { id: 1, name: 'Yellow Gold', color_code: '#E5C158', hex_code: '#E5C158' },
  { id: 2, name: 'Rose Gold', color_code: '#E0A899', hex_code: '#E0A899' },
  { id: 3, name: 'White Gold', color_code: '#DCDCDC', hex_code: '#DCDCDC' },
];

export const LUXURY_COLOUR_PRESETS = [
  { label: 'Yellow Gold', hex: '#E5C158' },
  { label: 'Rose Gold', hex: '#E0A899' },
  { label: 'White Gold', hex: '#DCDCDC' },
  { label: 'Champagne Gold', hex: '#F7E7CE' },
  { label: 'Platinum', hex: '#E5E4E2' },
  { label: 'Antique Gold', hex: '#9E7D3B' },
  { label: 'Bronze', hex: '#CD7F32' },
  { label: 'Black Gold', hex: '#2B2B2B' },
];

export const getMetalColourMeta = (colourName, customColours = null) => {
  if (!colourName) return { label: '', dotColor: 'bg-[#E5C158]', hex: '#E5C158', code: 'GD' };
  
  let foundHex = null;
  if (Array.isArray(customColours)) {
    const match = customColours.find((c) => (c.name || '').toLowerCase() === colourName.toLowerCase());
    if (match && (match.color_code || match.hex_code)) {
      foundHex = match.color_code || match.hex_code;
    }
  } else if (typeof window !== 'undefined' && Array.isArray(window.__RDJ_COLOURS__)) {
    const match = window.__RDJ_COLOURS__.find((c) => (c.name || '').toLowerCase() === colourName.toLowerCase());
    if (match && (match.color_code || match.hex_code)) {
      foundHex = match.color_code || match.hex_code;
    }
  }

  const lower = colourName.toLowerCase();
  let defaultHex = '#E5C158';
  let defaultDot = 'bg-[#E5C158]';
  let defaultCode = 'YG';

  if (lower.includes('rose') || lower.includes('pink')) {
    defaultHex = '#E0A899';
    defaultDot = 'bg-[#E0A899]';
    defaultCode = 'RG';
  } else if (lower.includes('white') || lower.includes('silver')) {
    defaultHex = '#DCDCDC';
    defaultDot = 'bg-[#DCDCDC]';
    defaultCode = 'WG';
  } else if (lower.includes('platinum')) {
    defaultHex = '#E5E4E2';
    defaultDot = 'bg-[#E5E4E2]';
    defaultCode = 'PT';
  } else if (lower.includes('yellow')) {
    defaultHex = '#E5C158';
    defaultDot = 'bg-[#E5C158]';
    defaultCode = 'YG';
  } else if (lower.includes('champagne')) {
    defaultHex = '#F7E7CE';
    defaultDot = 'bg-[#F7E7CE]';
    defaultCode = 'CG';
  } else if (lower.includes('black')) {
    defaultHex = '#2B2B2B';
    defaultDot = 'bg-[#2B2B2B]';
    defaultCode = 'BG';
  } else if (lower.includes('bronze')) {
    defaultHex = '#CD7F32';
    defaultDot = 'bg-[#CD7F32]';
    defaultCode = 'BZ';
  } else if (lower.includes('antique')) {
    defaultHex = '#9E7D3B';
    defaultDot = 'bg-[#9E7D3B]';
    defaultCode = 'AG';
  } else {
    const words = colourName.split(' ').filter(Boolean);
    defaultCode = (words.length > 1 ? words.map((w) => w[0]).join('') : colourName.substring(0, 2)).toUpperCase() || 'GD';
  }

  const hex = foundHex || defaultHex;
  return { label: colourName, dotColor: defaultDot, hex, code: defaultCode };
};

export default function AdminProductEdit({ productId, categories, collections, onClose, onCategoriesUpdated }) {
  const isEditing = !!productId;

  // Base product fields
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    category_id: categories[0]?.id || null,
    base_price: '',
    is_active: true,
    collection_ids: [],
  });

  const [showSlugEdit, setShowSlugEdit] = useState(false);

  // Multiple selection for Gold Purity and Metal Colour (New Product draft)
  const [selectedPurities, setSelectedPurities] = useState(['18kt']);
  const [selectedColours, setSelectedColours] = useState(['Yellow Gold']);
  const [defaultStock, setDefaultStock] = useState(10);

  // Generated draft variants list for new product
  const [draftVariants, setDraftVariants] = useState([
    {
      purity: '18kt',
      metal_colour: 'Yellow Gold',
      price: '',
      stock_quantity: 10,
      sku: '',
    },
  ]);

  // Existing product variants (Edit mode)
  const [variants, setVariants] = useState([]);

  // Add variant tool for Edit mode
  const [batchAddPurities, setBatchAddPurities] = useState(['18kt']);
  const [batchAddColours, setBatchAddColours] = useState(['Rose Gold']);

  // Photography organized by Variant Combination (Purity x Metal Colour)
  // key: `${purity}__${colour}` (e.g., "18kt__Yellow Gold": [ { image_url, sort_order } ])
  const [variantImagesMap, setVariantImagesMap] = useState({
    '18kt__Yellow Gold': [],
  });
  const [activeColourTab, setActiveColourTab] = useState('Yellow Gold');
  const [activePurityTab, setActivePurityTab] = useState('18kt');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Helper functions for variant images
  const getVariantKey = (purity, colour) => `${purity}__${colour}`;

  const getVariantImages = (purity, colour) => {
    return variantImagesMap[getVariantKey(purity, colour)] || [];
  };

  const getColourTotalPhotos = (colour) => {
    if (isEditing) {
      return (variants || [])
        .filter((v) => v.metal_colour === colour)
        .reduce((sum, v) => sum + (v.images?.length || 0), 0);
    }
    return Object.entries(variantImagesMap).reduce((sum, [key, list]) => {
      if (key.endsWith(`__${colour}`)) {
        return sum + (list?.length || 0);
      }
      return sum;
    }, 0);
  };

  // Status & loading
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState(null); // { type: 'success' | 'error', text: '' }
  const [imageNotice, setImageNotice] = useState(null);

  // Categories management state (Only 1 field: Category Name)
  const [categoriesList, setCategoriesList] = useState(categories || []);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryModalTab, setCategoryModalTab] = useState('create'); // 'create' | 'manage'
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [categoryNotice, setCategoryNotice] = useState(null); // { type: 'success' | 'error', text: '' }
  const [savingCategory, setSavingCategory] = useState(false);

  // Gold Purity management state (Single field: Purity Name)
  const [purities, setPurities] = useState(DEFAULT_PURITY_ITEMS);
  const puritiesList = purities.map((p) => p.name);
  const [isQuickAddPurityOpen, setIsQuickAddPurityOpen] = useState(false);
  const [quickAddPurityName, setQuickAddPurityName] = useState('');
  const [isPurityModalOpen, setIsPurityModalOpen] = useState(false);
  const [newPurityName, setNewPurityName] = useState('');
  const [editingPurityId, setEditingPurityId] = useState(null);
  const [editingPurityName, setEditingPurityName] = useState('');
  const [purityNotice, setPurityNotice] = useState(null);
  const [savingPurity, setSavingPurity] = useState(false);

  // Metal Colour management state (Colour Name & Visual Swatch / Hex Code)
  const [colours, setColours] = useState(DEFAULT_METAL_COLOUR_ITEMS);
  const coloursList = colours.map((c) => c.name);
  const [isQuickAddColourOpen, setIsQuickAddColourOpen] = useState(false);
  const [quickAddColourName, setQuickAddColourName] = useState('');
  const [quickAddColourCode, setQuickAddColourCode] = useState('#E5C158');
  const [isColourModalOpen, setIsColourModalOpen] = useState(false);
  const [newColourName, setNewColourName] = useState('');
  const [newColourCode, setNewColourCode] = useState('#E5C158');
  const [editingColourId, setEditingColourId] = useState(null);
  const [editingColourName, setEditingColourName] = useState('');
  const [editingColourCode, setEditingColourCode] = useState('#E5C158');
  const [colourNotice, setColourNotice] = useState(null);
  const [savingColour, setSavingColour] = useState(false);

  // In-app Confirmation Modal State
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Yes, Delete',
    onConfirm: null,
    loading: false,
  });

  const closeConfirm = () => {
    setConfirmDialog({
      isOpen: false,
      title: '',
      message: '',
      confirmText: 'Yes, Delete',
      onConfirm: null,
      loading: false,
    });
  };

  const fetchPuritiesAndColours = async () => {
    try {
      const [pRes, cRes] = await Promise.allSettled([
        api.getAdminPurities(),
        api.getAdminMetalColours(),
      ]);
      if (pRes.status === 'fulfilled' && Array.isArray(pRes.value) && pRes.value.length > 0) {
        setPurities(pRes.value);
      }
      if (cRes.status === 'fulfilled' && Array.isArray(cRes.value) && cRes.value.length > 0) {
        setColours(cRes.value);
        if (typeof window !== 'undefined') {
          window.__RDJ_COLOURS__ = cRes.value;
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchPuritiesAndColours();
  }, []);

  useEffect(() => {
    if (categories && categories.length > 0) {
      setCategoriesList(categories);
    }
  }, [categories]);

  const selectedCategoryObj = categoriesList.find((c) => c.id === form.category_id);

  const handleOpenCategoryModal = (tab = 'create', categoryToEdit = null) => {
    setCategoryModalTab(tab);
    setCategoryNotice(null);
    if (categoryToEdit) {
      setEditingCategoryId(categoryToEdit.id);
      setEditingCategoryName(categoryToEdit.name || '');
    } else {
      setEditingCategoryId(null);
      setNewCategoryName('');
    }
    setIsCategoryModalOpen(true);
  };

  const handleCloseCategoryModal = () => {
    setIsCategoryModalOpen(false);
    setCategoryNotice(null);
    setEditingCategoryId(null);
  };

  const handleCreateCategory = async (e) => {
    if (e) e.preventDefault();
    const cleanName = (newCategoryName || '').trim();
    if (!cleanName) {
      setCategoryNotice({ type: 'error', text: 'Please enter a category name' });
      return;
    }

    // Do not add if category already exists (case-insensitive uniqueness)
    const exists = categoriesList.some(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      setCategoryNotice({
        type: 'error',
        text: `Category "${cleanName}" already exists.`,
      });
      return;
    }

    setSavingCategory(true);
    setCategoryNotice(null);
    try {
      const created = await api.createCategory({
        name: cleanName,
      });

      const updatedList = [...categoriesList, created];
      setCategoriesList(updatedList);

      // Auto-select newly created category in the jewellery form
      setForm((prev) => ({ ...prev, category_id: created.id }));

      if (onCategoriesUpdated) {
        onCategoriesUpdated();
      }
      window.dispatchEvent(new CustomEvent('categoriesUpdated'));

      setCategoryNotice({
        type: 'success',
        text: `✓ Category "${created.name}" created and selected!`,
      });

      setNewCategoryName('');

      setTimeout(() => {
        handleCloseCategoryModal();
      }, 1000);
    } catch (err) {
      setCategoryNotice({ type: 'error', text: err.message || 'Failed to create category' });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleStartEditCategory = (cat) => {
    setEditingCategoryId(cat.id);
    setEditingCategoryName(cat.name);
    setCategoryNotice(null);
  };

  const handleUpdateCategory = async (e) => {
    if (e) e.preventDefault();
    const cleanName = (editingCategoryName || '').trim();
    if (!cleanName) {
      setCategoryNotice({ type: 'error', text: 'Category name cannot be empty' });
      return;
    }

    // Check if another category already has this name
    const exists = categoriesList.some(
      (c) => c.id !== editingCategoryId && c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      setCategoryNotice({
        type: 'error',
        text: `Category "${cleanName}" already exists.`,
      });
      return;
    }

    setSavingCategory(true);
    setCategoryNotice(null);
    try {
      const updated = await api.updateCategory(editingCategoryId, {
        name: cleanName,
      });

      setCategoriesList((prev) =>
        prev.map((c) => (c.id === editingCategoryId ? { ...c, ...updated } : c))
      );

      if (onCategoriesUpdated) {
        onCategoriesUpdated();
      }
      window.dispatchEvent(new CustomEvent('categoriesUpdated'));

      setCategoryNotice({
        type: 'success',
        text: `✓ Category updated to "${updated.name}" successfully!`,
      });
      setEditingCategoryId(null);
    } catch (err) {
      setCategoryNotice({ type: 'error', text: err.message || 'Failed to update category' });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = (cat) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Category',
      message: `Are you sure you want to delete category "${cat.name}"? Pieces in this category will become uncategorized.`,
      confirmText: 'Delete Category',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, loading: true }));
        try {
          await api.deleteCategory(cat.id);
          const remaining = categoriesList.filter((c) => c.id !== cat.id);
          setCategoriesList(remaining);

          if (form.category_id === cat.id) {
            setForm((prev) => ({
              ...prev,
              category_id: remaining.length > 0 ? remaining[0].id : null,
            }));
          }

          if (onCategoriesUpdated) {
            onCategoriesUpdated();
          }
          window.dispatchEvent(new CustomEvent('categoriesUpdated'));

          setCategoryNotice({
            type: 'success',
            text: `✓ Category "${cat.name}" was deleted successfully.`,
          });
          closeConfirm();
        } catch (err) {
          setCategoryNotice({ type: 'error', text: err.message || 'Failed to delete category' });
          closeConfirm();
        }
      },
    });
  };

  // Gold Purity Handlers (Single Column: Purity Name, Strict Uniqueness)
  const handleOpenPurityModal = () => {
    setPurityNotice(null);
    setNewPurityName('');
    setEditingPurityId(null);
    setIsPurityModalOpen(true);
  };

  const handleClosePurityModal = () => {
    setIsPurityModalOpen(false);
    setPurityNotice(null);
    setEditingPurityId(null);
    setNewPurityName('');
  };

  const handleCreatePurityCommon = async (nameToCreate) => {
    const cleanName = (nameToCreate || '').trim();
    if (!cleanName) {
      return { ok: false, error: 'Please enter a gold purity name (e.g. 18kt, 22kt)' };
    }
    const exists = purities.some(
      (p) => p.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: `Gold Purity "${cleanName}" already exists.` };
    }

    setSavingPurity(true);
    try {
      let created;
      try {
        created = await api.createPurity({ name: cleanName });
      } catch (err) {
        created = { id: Date.now(), name: cleanName };
      }
      if (!created || !created.name) {
        created = { id: Date.now(), name: cleanName };
      }

      setPurities((prev) => [...prev, created]);
      setSelectedPurities((prev) => (prev.includes(created.name) ? prev : [...prev, created.name]));
      return { ok: true, created };
    } catch (err) {
      return { ok: false, error: err.message || 'Failed to create gold purity' };
    } finally {
      setSavingPurity(false);
    }
  };

  const handleQuickCreatePurity = async () => {
    setPurityNotice(null);
    const res = await handleCreatePurityCommon(quickAddPurityName);
    if (res.ok) {
      setQuickAddPurityName('');
      setIsQuickAddPurityOpen(false);
      setStatusNotice({
        type: 'success',
        text: `✓ Gold Purity "${res.created.name}" created and added!`,
      });
    } else {
      setStatusNotice({
        type: 'error',
        text: res.error || 'Failed to add gold purity',
      });
    }
  };

  const handleModalCreatePurity = async (e) => {
    if (e) e.preventDefault();
    setPurityNotice(null);
    const res = await handleCreatePurityCommon(newPurityName);
    if (res.ok) {
      setNewPurityName('');
      setPurityNotice({
        type: 'success',
        text: `✓ Gold Purity "${res.created.name}" created successfully!`,
      });
    } else {
      setPurityNotice({ type: 'error', text: res.error });
    }
  };

  const handleUpdatePurity = async (id) => {
    const cleanName = (editingPurityName || '').trim();
    if (!cleanName) {
      setPurityNotice({ type: 'error', text: 'Purity name cannot be empty' });
      return;
    }
    const exists = purities.some(
      (p) => p.id !== id && p.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      setPurityNotice({ type: 'error', text: `Gold Purity "${cleanName}" already exists.` });
      return;
    }

    setSavingPurity(true);
    setPurityNotice(null);
    try {
      try {
        await api.updatePurity(id, { name: cleanName });
      } catch (_) {}

      const oldObj = purities.find((p) => p.id === id);
      const oldName = oldObj?.name;

      setPurities((prev) =>
        prev.map((p) => (p.id === id ? { ...p, name: cleanName } : p))
      );
      if (oldName) {
        setSelectedPurities((prev) =>
          prev.map((name) => (name === oldName ? cleanName : name))
        );
        setDraftVariants((prev) =>
          prev.map((v) => (v.purity === oldName ? { ...v, purity: cleanName } : v))
        );
        if (activePurityTab === oldName) {
          setActivePurityTab(cleanName);
        }
      }

      setPurityNotice({
        type: 'success',
        text: `✓ Gold Purity updated to "${cleanName}" successfully!`,
      });
      setEditingPurityId(null);
      setEditingPurityName('');
    } catch (err) {
      setPurityNotice({ type: 'error', text: err.message || 'Failed to update gold purity' });
    } finally {
      setSavingPurity(false);
    }
  };

  const handleDeletePurity = (purityObj) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Gold Purity',
      message: `Are you sure you want to delete gold purity standard "${purityObj.name}"?`,
      confirmText: 'Delete Purity',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, loading: true }));
        try {
          try {
            await api.deletePurity(purityObj.id);
          } catch (_) {}

          setPurities((prev) => prev.filter((p) => p.id !== purityObj.id));
          setSelectedPurities((prev) => prev.filter((name) => name !== purityObj.name));

          setPurityNotice({
            type: 'success',
            text: `✓ Gold Purity "${purityObj.name}" was deleted successfully.`,
          });
          closeConfirm();
        } catch (err) {
          setPurityNotice({ type: 'error', text: err.message || 'Failed to delete gold purity' });
          closeConfirm();
        }
      },
    });
  };

  // Metal Colour Handlers (Colour Name, Visual Swatch, Strict Uniqueness)
  const handleOpenColourModal = () => {
    setColourNotice(null);
    setNewColourName('');
    setNewColourCode('#E5C158');
    setEditingColourId(null);
    setEditingColourCode('#E5C158');
    setIsColourModalOpen(true);
  };

  const handleCloseColourModal = () => {
    setIsColourModalOpen(false);
    setColourNotice(null);
    setEditingColourId(null);
    setNewColourName('');
    setNewColourCode('#E5C158');
  };

  const handleCreateColourCommon = async (nameToCreate, codeToCreate) => {
    const cleanName = (nameToCreate || '').trim();
    if (!cleanName) {
      return { ok: false, error: 'Please enter a metal colour name (e.g. Yellow Gold, Rose Gold, Platinum)' };
    }
    const exists = colours.some(
      (c) => c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: `Metal Colour "${cleanName}" already exists.` };
    }

    const cleanCode = (codeToCreate || '#E5C158').trim();

    setSavingColour(true);
    try {
      let created;
      try {
        created = await api.createMetalColour({
          name: cleanName,
          color_code: cleanCode,
          hex_code: cleanCode,
        });
      } catch (err) {
        created = { id: Date.now(), name: cleanName, color_code: cleanCode, hex_code: cleanCode };
      }
      if (!created || !created.name) {
        created = { id: Date.now(), name: cleanName, color_code: cleanCode, hex_code: cleanCode };
      }

      setColours((prev) => {
        const next = [...prev, created];
        if (typeof window !== 'undefined') {
          window.__RDJ_COLOURS__ = next;
        }
        return next;
      });
      setSelectedColours((prev) => (prev.includes(created.name) ? prev : [...prev, created.name]));
      window.dispatchEvent(new CustomEvent('metalColoursUpdated'));
      return { ok: true, created };
    } catch (err) {
      return { ok: false, error: err.message || 'Failed to create metal colour' };
    } finally {
      setSavingColour(false);
    }
  };

  const handleQuickCreateColour = async () => {
    setColourNotice(null);
    const res = await handleCreateColourCommon(quickAddColourName, quickAddColourCode);
    if (res.ok) {
      setQuickAddColourName('');
      setQuickAddColourCode('#E5C158');
      setIsQuickAddColourOpen(false);
      setStatusNotice({
        type: 'success',
        text: `✓ Metal Colour "${res.created.name}" created and added!`,
      });
    } else {
      setStatusNotice({
        type: 'error',
        text: res.error || 'Failed to add metal colour',
      });
    }
  };

  const handleModalCreateColour = async (e) => {
    if (e) e.preventDefault();
    setColourNotice(null);
    const res = await handleCreateColourCommon(newColourName, newColourCode);
    if (res.ok) {
      setNewColourName('');
      setNewColourCode('#E5C158');
      setColourNotice({
        type: 'success',
        text: `✓ Metal Colour "${res.created.name}" created successfully!`,
      });
    } else {
      setColourNotice({ type: 'error', text: res.error });
    }
  };

  const handleUpdateColour = async (id) => {
    const cleanName = (editingColourName || '').trim();
    if (!cleanName) {
      setColourNotice({ type: 'error', text: 'Colour name cannot be empty' });
      return;
    }
    const exists = colours.some(
      (c) => c.id !== id && c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      setColourNotice({ type: 'error', text: `Metal Colour "${cleanName}" already exists.` });
      return;
    }

    const cleanCode = (editingColourCode || '#E5C158').trim();

    setSavingColour(true);
    setColourNotice(null);
    try {
      try {
        await api.updateMetalColour(id, {
          name: cleanName,
          color_code: cleanCode,
          hex_code: cleanCode,
        });
      } catch (_) {}

      const oldObj = colours.find((c) => c.id === id);
      const oldName = oldObj?.name;

      setColours((prev) => {
        const next = prev.map((c) =>
          c.id === id ? { ...c, name: cleanName, color_code: cleanCode, hex_code: cleanCode } : c
        );
        if (typeof window !== 'undefined') {
          window.__RDJ_COLOURS__ = next;
        }
        return next;
      });

      if (oldName) {
        setSelectedColours((prev) =>
          prev.map((name) => (name === oldName ? cleanName : name))
        );
        setDraftVariants((prev) =>
          prev.map((v) => (v.metal_colour === oldName ? { ...v, metal_colour: cleanName } : v))
        );
        if (activeColourTab === oldName) {
          setActiveColourTab(cleanName);
        }
      }

      window.dispatchEvent(new CustomEvent('metalColoursUpdated'));
      setColourNotice({
        type: 'success',
        text: `✓ Metal colour updated to "${cleanName}" successfully!`,
      });
      setEditingColourId(null);
      setEditingColourName('');
      setEditingColourCode('#E5C158');
    } catch (err) {
      setColourNotice({ type: 'error', text: err.message || 'Failed to update metal colour' });
    } finally {
      setSavingColour(false);
    }
  };

  const handleDeleteColour = (colourObj) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Metal Colour',
      message: `Are you sure you want to delete metal colour "${colourObj.name}"?`,
      confirmText: 'Delete Colour',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, loading: true }));
        try {
          try {
            await api.deleteMetalColour(colourObj.id);
          } catch (_) {}

          setColours((prev) => {
            const next = prev.filter((c) => c.id !== colourObj.id);
            if (typeof window !== 'undefined') {
              window.__RDJ_COLOURS__ = next;
            }
            return next;
          });
          setSelectedColours((prev) => prev.filter((name) => name !== colourObj.name));
          window.dispatchEvent(new CustomEvent('metalColoursUpdated'));

          setColourNotice({
            type: 'success',
            text: `✓ Metal Colour "${colourObj.name}" was deleted successfully.`,
          });
          closeConfirm();
        } catch (err) {
          setColourNotice({ type: 'error', text: err.message || 'Failed to delete metal colour' });
          closeConfirm();
        }
      },
    });
  };



  // Load product if editing
  useEffect(() => {
    if (isEditing) {
      setLoading(true);
      api
        .getAdminProduct(productId)
        .then((prod) => {
          setForm({
            name: prod.name,
            slug: prod.slug,
            description: prod.description || '',
            category_id: prod.category?.id || null,
            base_price: prod.base_price,
            is_active: prod.is_active,
            collection_ids: (prod.collections || []).map((c) => c.id),
          });
          const prodVariants = prod.variants || [];
          setVariants(prodVariants);
          if (prodVariants.length > 0) {
            const prodPurities = Array.from(new Set(prodVariants.map((v) => v.purity)));
            const prodColours = Array.from(new Set(prodVariants.map((v) => v.metal_colour)));
            setSelectedPurities(prodPurities);
            setSelectedColours(prodColours);
            setActivePurityTab(prodVariants[0].purity);
            setActiveColourTab(prodVariants[0].metal_colour);
          }
        })
        .catch((err) => {
          setStatusNotice({ type: 'error', text: err.message || 'Failed to load product details' });
        })
        .finally(() => setLoading(false));
    }
  }, [productId]);

  // Helper to generate a clean, unique SKU
  const generateSku = (slug, purity, colour) => {
    const cleanWords = (slug || 'jewel').replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
    const prefix = cleanWords.slice(0, 3).map((w) => w.slice(0, 3).toUpperCase()).join('') || 'JEWEL';
    const purityCode = (purity || '18kt').replace(/kt/i, '');
    const colourMeta = getMetalColourMeta(colour);
    const colourCode = colourMeta.code || (colour ? colour.substring(0, 2).toUpperCase() : 'YG');
    const token = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `RDJ-${prefix}-${purityCode}${colourCode}-${token}`;
  };

  // Ensure default category_id once categories load
  useEffect(() => {
    if (!form.category_id && categories?.length > 0) {
      setForm((prev) => ({ ...prev, category_id: categories[0].id }));
    }
  }, [categories]);

  // Sync selectedColours and selectedPurities when draftVariants change in create mode
  useEffect(() => {
    if (!isEditing && draftVariants.length > 0) {
      const distinctColours = Array.from(new Set(draftVariants.map((v) => v.metal_colour)));
      setSelectedColours(distinctColours);

      const distinctPurities = Array.from(new Set(draftVariants.map((v) => v.purity)));
      setSelectedPurities((prev) => {
        const set = new Set([...prev.filter((p) => distinctPurities.includes(p)), ...distinctPurities]);
        return set.size > 0 ? Array.from(set) : distinctPurities;
      });
    }
  }, [draftVariants, isEditing]);

  // Keep activeColourTab and activePurityTab aligned with draftVariants
  useEffect(() => {
    if (!isEditing && draftVariants.length > 0) {
      const distinctColours = Array.from(new Set(draftVariants.map((v) => v.metal_colour)));
      const currentColour = distinctColours.includes(activeColourTab) ? activeColourTab : distinctColours[0];
      if (currentColour && currentColour !== activeColourTab) {
        setActiveColourTab(currentColour);
      }

      const puritiesForColour = draftVariants
        .filter((v) => v.metal_colour === (currentColour || activeColourTab))
        .map((v) => v.purity);

      if (puritiesForColour.length > 0 && !puritiesForColour.includes(activePurityTab)) {
        setActivePurityTab(puritiesForColour[0]);
      }
    }
  }, [draftVariants, activeColourTab, activePurityTab, isEditing]);

  // Keep price in sync with base_price when base_price is edited, preserving custom prices
  useEffect(() => {
    if (!isEditing && form.base_price) {
      setDraftVariants((prev) =>
        prev.map((v) => (v.price === 0 || !v.price ? { ...v, price: form.base_price } : v))
      );
    }
  }, [form.base_price, isEditing]);

  // Keep SKU in sync when slug changes
  useEffect(() => {
    if (!isEditing && form.slug) {
      setDraftVariants((prev) =>
        prev.map((v) => ({
          ...v,
          sku: generateSku(form.slug, v.purity, v.metal_colour),
        }))
      );
    }
  }, [form.slug, isEditing]);

  const handleSlugify = (name) => {
    return (name || '')
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-');
  };

  const handleNameChange = (name) => {
    setForm((prev) => {
      const oldExpectedSlug = handleSlugify(prev.name);
      // Auto-update slug if in create mode, or if slug currently matches the slug of the previous name, or if slug is empty
      const shouldSyncSlug = !isEditing || !prev.slug || prev.slug === oldExpectedSlug;
      return {
        ...prev,
        name,
        slug: shouldSyncSlug ? handleSlugify(name) : prev.slug,
      };
    });
  };

  // Toggle gold purity selection (multi-select)
  const handleTogglePurity = (purity) => {
    if (selectedPurities.includes(purity)) {
      if (selectedPurities.length <= 1) {
        setStatusNotice({
          type: 'error',
          text: 'At least one gold purity must be selected.',
        });
        return;
      }
      setSelectedPurities((prev) => prev.filter((p) => p !== purity));
      setDraftVariants((prev) => prev.filter((v) => v.purity !== purity));
    } else {
      setSelectedPurities((prev) => [...prev, purity]);
      // When adding a new purity, add 1 initial variant with a sensible default colour
      const defaultColour = colours.length > 0 ? colours[0].name : 'Yellow Gold';
      const sku = generateSku(form.slug, purity, defaultColour);
      setDraftVariants((prev) => [
        ...prev,
        {
          purity,
          metal_colour: defaultColour,
          price: form.base_price || '',
          stock_quantity: defaultStock || 10,
          sku,
        },
      ]);
      setActivePurityTab(purity);
      setActiveColourTab(defaultColour);
    }
  };

  // Toggle metal colour selection for a SPECIFIC purity (independent per purity!)
  const handleTogglePurityColour = (purityName, colourName) => {
    const existingIndex = draftVariants.findIndex(
      (v) => v.purity === purityName && v.metal_colour === colourName
    );

    if (existingIndex >= 0) {
      // User is deselecting this colour for this purity
      if (draftVariants.length <= 1) {
        setStatusNotice({
          type: 'error',
          text: 'At least one variant combination must remain configured.',
        });
        return;
      }

      const nextDraft = draftVariants.filter((_, i) => i !== existingIndex);
      setDraftVariants(nextDraft);

      // If no variants remain for this purity, also unselect that purity
      const remainingForPurity = nextDraft.filter((v) => v.purity === purityName);
      if (remainingForPurity.length === 0) {
        setSelectedPurities((prev) => prev.filter((p) => p !== purityName));
      }
    } else {
      // User is selecting this colour for this purity
      const sku = generateSku(form.slug, purityName, colourName);
      const newVariant = {
        purity: purityName,
        metal_colour: colourName,
        price: form.base_price || '',
        stock_quantity: defaultStock || 10,
        sku,
      };

      setDraftVariants((prev) => [...prev, newVariant]);

      if (!selectedPurities.includes(purityName)) {
        setSelectedPurities((prev) => [...prev, purityName]);
      }
      setActivePurityTab(purityName);
      setActiveColourTab(colourName);
    }
  };

  // Delete an individual draft variant from the table
  const handleDeleteDraftVariant = (index) => {
    if (draftVariants.length <= 1) {
      setStatusNotice({
        type: 'error',
        text: 'A product creation must have at least one variant combination.',
      });
      return;
    }

    const target = draftVariants[index];
    const nextDraft = draftVariants.filter((_, i) => i !== index);
    setDraftVariants(nextDraft);

    // If no variants remain for this purity, remove from selectedPurities
    const hasRemainingForPurity = nextDraft.some((v) => v.purity === target.purity);
    if (!hasRemainingForPurity) {
      setSelectedPurities((prev) => prev.filter((p) => p !== target.purity));
    }
  };

  // Toggle metal colour selection globally (fallback)
  const handleToggleColour = (colour) => {
    const allHaveIt = selectedPurities.every((p) =>
      draftVariants.some((v) => v.purity === p && v.metal_colour === colour)
    );
    if (allHaveIt) {
      if (draftVariants.length <= 1) return;
      setDraftVariants((prev) => prev.filter((v) => v.metal_colour !== colour));
    } else {
      for (const p of selectedPurities) {
        if (!draftVariants.some((v) => v.purity === p && v.metal_colour === colour)) {
          handleTogglePurityColour(p, colour);
        }
      }
    }
  };

  // Update a single field on a generated draft variant
  const handleDraftVariantChange = (index, field, value) => {
    setDraftVariants((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Photography & Video handlers per variant combination (Purity x Metal Colour)
  const handleVariantImageFileUpload = async (
    e,
    targetPurity = activePurityTab,
    targetColour = activeColourTab
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    setImageNotice(null);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const res = await api.uploadFile(file);
        uploadedUrls.push(res.url);
      }
      const key = getVariantKey(targetPurity, targetColour);
      setVariantImagesMap((prev) => {
        const currentList = prev[key] || [];
        return {
          ...prev,
          [key]: [
            ...currentList,
            ...uploadedUrls.map((url, idx) => ({
              image_url: url,
              sort_order: currentList.length + idx + 1,
            })),
          ],
        };
      });
      setImageNotice({
        type: 'success',
        text: `✓ ${files.length} photo(s)/video(s) uploaded successfully for ${targetPurity} ${targetColour}.`,
      });
    } catch (err) {
      setImageNotice({ type: 'error', text: err.message || 'Failed to upload media file' });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddVariantImageUrl = (
    e,
    targetPurity = activePurityTab,
    targetColour = activeColourTab
  ) => {
    e.preventDefault();
    if (!imageUrlInput.trim()) return;
    const key = getVariantKey(targetPurity, targetColour);
    setVariantImagesMap((prev) => {
      const currentList = prev[key] || [];
      return {
        ...prev,
        [key]: [
          ...currentList,
          { image_url: imageUrlInput.trim(), sort_order: currentList.length + 1 },
        ],
      };
    });
    setImageUrlInput('');
    setImageNotice({
      type: 'success',
      text: `✓ Photo URL added to ${targetPurity} ${targetColour}.`,
    });
  };

  const handleRemoveVariantImage = (
    index,
    targetPurity = activePurityTab,
    targetColour = activeColourTab
  ) => {
    const key = getVariantKey(targetPurity, targetColour);
    setVariantImagesMap((prev) => {
      const currentList = prev[key] || [];
      return {
        ...prev,
        [key]: currentList.filter((_, i) => i !== index),
      };
    });
  };

  const handleMakeCoverVariantImage = (
    index,
    targetPurity = activePurityTab,
    targetColour = activeColourTab
  ) => {
    if (index === 0) return;
    const key = getVariantKey(targetPurity, targetColour);
    setVariantImagesMap((prev) => {
      const currentList = [...(prev[key] || [])];
      const selected = currentList.splice(index, 1)[0];
      return {
        ...prev,
        [key]: [selected, ...currentList],
      };
    });
  };

  // Quick Action: Copy photos of current variant to all other carats for this colour (e.g. 18kt YG -> 22kt YG)
  const handleCopyPhotosToAllPuritiesForColour = (
    sourcePurity = activePurityTab,
    colour = activeColourTab
  ) => {
    const sourceKey = getVariantKey(sourcePurity, colour);
    const sourceImages = variantImagesMap[sourceKey] || [];
    if (sourceImages.length === 0) {
      setImageNotice({
        type: 'error',
        text: `No photos uploaded for ${sourcePurity} ${colour} to copy.`,
      });
      return;
    }
    const targetPurities = isEditing
      ? Array.from(new Set((variants || []).filter((v) => v.metal_colour === colour).map((v) => v.purity)))
      : Array.from(new Set(draftVariants.filter((v) => v.metal_colour === colour).map((v) => v.purity)));

    setVariantImagesMap((prev) => {
      const updated = { ...prev };
      for (const p of targetPurities) {
        updated[getVariantKey(p, colour)] = [...sourceImages];
      }
      return updated;
    });
    setImageNotice({
      type: 'success',
      text: `✓ Successfully copied photos to all carats (${targetPurities.join(', ')}) for ${colour}.`,
    });
  };

  // Quick Action: Copy photos of current variant to all metal colours for this carat (e.g. 18kt YG -> 18kt WG, 18kt RG)
  const handleCopyPhotosToAllColoursForPurity = (
    purity = activePurityTab,
    sourceColour = activeColourTab
  ) => {
    const sourceKey = getVariantKey(purity, sourceColour);
    const sourceImages = variantImagesMap[sourceKey] || [];
    if (sourceImages.length === 0) {
      setImageNotice({
        type: 'error',
        text: `No photos uploaded for ${purity} ${sourceColour} to copy.`,
      });
      return;
    }
    const targetColours = isEditing
      ? Array.from(new Set((variants || []).filter((v) => v.purity === purity).map((v) => v.metal_colour)))
      : Array.from(new Set(draftVariants.filter((v) => v.purity === purity).map((v) => v.metal_colour)));

    setVariantImagesMap((prev) => {
      const updated = { ...prev };
      for (const c of targetColours) {
        updated[getVariantKey(purity, c)] = [...sourceImages];
      }
      return updated;
    });
    setImageNotice({
      type: 'success',
      text: `✓ Successfully copied photos to all metal colours (${targetColours.join(', ')}) for ${purity}.`,
    });
  };

  // Edit Mode: Helper to merge updated images from server while preserving all in-memory edited fields (purity/kt, metal colour, price, stock, sku)
  const syncServerImagesWithCurrentVariants = (serverVariants) => {
    setVariants((currentVariants) => {
      return currentVariants.map((curr) => {
        const serverVar = (serverVariants || []).find((sv) => sv.id === curr.id);
        if (!serverVar) return curr;
        return {
          ...curr, // PRESERVES user's edited purity (kt), colour, price, stock, etc.!
          images: serverVar.images || [], // ONLY updates the images array from server!
        };
      });
    });
  };

  // Edit Mode: Variant Handlers
  const handleVariantImageUpload = async (e, variantId) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    setImageNotice(null);
    try {
      for (const file of files) {
        const res = await api.uploadFile(file);
        await api.addImageToVariant(variantId, {
          image_url: res.url,
          sort_order: 99,
        });
      }

      const updated = await api.getAdminProduct(productId);
      syncServerImagesWithCurrentVariants(updated.variants || []);
      setImageNotice({ type: 'success', text: `✓ ${files.length} photo(s)/video(s) added to variant successfully.` });
    } catch (err) {
      setImageNotice({ type: 'error', text: err.message || 'Failed to upload media file' });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const promptDeleteVariantImage = (imageId) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Remove Photo',
      message: 'Are you sure you want to remove this photo from this variant?',
      confirmText: 'Remove Photo',
      onConfirm: async () => {
        closeConfirm();
        handleDeleteVariantImage(imageId);
      },
    });
  };

  const handleDeleteVariantImage = async (imageId) => {
    try {
      // Optimistically remove photo immediately from in-memory state so user sees it deleted without delay
      setVariants((prevVariants) =>
        prevVariants.map((v) => ({
          ...v,
          images: (v.images || []).filter((img) => img.id !== imageId),
        }))
      );

      await api.deleteImage(imageId);
      const updated = await api.getAdminProduct(productId);
      // Merge server images while strictly preserving in-memory edits (kt, colours, prices)
      syncServerImagesWithCurrentVariants(updated.variants || []);
      setImageNotice({ type: 'success', text: 'Photo deleted successfully.' });
    } catch (err) {
      setImageNotice({ type: 'error', text: err.message || 'Failed to delete photo' });
    }
  };

  const handleMakeCoverExistingVariantImage = async (variantId, imageId) => {
    try {
      await api.makeCoverImage(variantId, imageId);
      const updated = await api.getAdminProduct(productId);
      syncServerImagesWithCurrentVariants(updated.variants || []);
      setImageNotice({
        type: 'success',
        text: '✓ Cover image updated! This photo is now the primary cover photo.',
      });
    } catch (err) {
      setImageNotice({ type: 'error', text: err.message || 'Failed to update cover image' });
    }
  };

  const handleAddVariantImageUrlExisting = async (variantId) => {
    if (!imageUrlInput.trim()) return;
    setUploadingImage(true);
    setImageNotice(null);
    try {
      await api.addImageToVariant(variantId, {
        image_url: imageUrlInput.trim(),
        sort_order: 99,
      });
      const updated = await api.getAdminProduct(productId);
      syncServerImagesWithCurrentVariants(updated.variants || []);
      setImageUrlInput('');
      setImageNotice({ type: 'success', text: '✓ Photo URL added to variant successfully.' });
    } catch (err) {
      setImageNotice({ type: 'error', text: err.message || 'Failed to add photo URL' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteVariant = (variantId) => {
    if (variants.length <= 1) {
      setStatusNotice({ type: 'error', text: 'A jewellery creation must have at least one variant.' });
      return;
    }
    const targetVar = variants.find((v) => v.id === variantId);
    const varLabel = targetVar ? `${targetVar.purity} ${targetVar.metal_colour}` : 'this';

    setConfirmDialog({
      isOpen: true,
      title: 'Delete Variant Combination',
      message: `Are you sure you want to delete ${varLabel} variant and its associated photography?`,
      confirmText: 'Delete Variant',
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, loading: true }));
        try {
          await api.deleteVariant(variantId);
          // Remove variant while preserving all other in-memory edits:
          setVariants((prev) => {
            const next = prev.filter((v) => v.id !== variantId);
            if (next.length > 0) {
              const nextPurities = Array.from(new Set(next.map((v) => v.purity)));
              const nextColours = Array.from(new Set(next.map((v) => v.metal_colour)));
              setSelectedPurities(nextPurities);
              setSelectedColours(nextColours);
              if (!nextPurities.includes(activePurityTab)) {
                setActivePurityTab(nextPurities[0]);
              }
              if (!nextColours.includes(activeColourTab)) {
                setActiveColourTab(nextColours[0]);
              }
            }
            return next;
          });
          setStatusNotice({ type: 'success', text: 'Variant deleted successfully.' });
          closeConfirm();
        } catch (err) {
          setStatusNotice({ type: 'error', text: err.message || 'Failed to delete variant' });
          closeConfirm();
        }
      },
    });
  };

  const handleUpdateVariantField = (idx, field, value) => {
    const updated = [...variants];
    const oldPurity = updated[idx].purity;
    const oldColour = updated[idx].metal_colour;
    const variantItem = { ...updated[idx], [field]: value };
    updated[idx] = variantItem;
    setVariants(updated);

    if (field === 'purity') {
      const remainingPurities = Array.from(new Set(updated.map((v) => v.purity)));
      setSelectedPurities(remainingPurities);
      if (activePurityTab === oldPurity && !remainingPurities.includes(oldPurity)) {
        setActivePurityTab(value);
      }
    }
    if (field === 'metal_colour') {
      const remainingColours = Array.from(new Set(updated.map((v) => v.metal_colour)));
      setSelectedColours(remainingColours);
      if (activeColourTab === oldColour && !remainingColours.includes(oldColour)) {
        setActiveColourTab(value);
      }
    }

    // In Edit mode, also auto-persist variant edit to backend immediately
    if (isEditing && variantItem.id) {
      api.updateVariant(variantItem.id, {
        purity: variantItem.purity,
        metal_colour: variantItem.metal_colour,
        price: parseFloat(variantItem.price) || form.base_price || 0,
        stock_quantity: parseInt(variantItem.stock_quantity) || 0,
        sku: variantItem.sku,
      }).catch((err) => {
        console.warn('Auto-save variant field error:', err);
      });
    }
  };

  const handleSaveVariant = async (variant) => {
    try {
      await api.updateVariant(variant.id, {
        purity: variant.purity,
        metal_colour: variant.metal_colour,
        price: parseFloat(variant.price) || form.base_price || 0,
        stock_quantity: parseInt(variant.stock_quantity) || 0,
        sku: variant.sku,
      });
      setStatusNotice({
        type: 'success',
        text: `✓ Variant ${variant.purity} ${variant.metal_colour} updated successfully.`,
      });
    } catch (err) {
      setStatusNotice({ type: 'error', text: err.message || 'Failed to update variant' });
    }
  };

  // Batch Add variants in Edit Mode
  const handleBatchAddVariants = async () => {
    try {
      let addedCount = 0;
      for (const purity of batchAddPurities) {
        for (const colour of batchAddColours) {
          // Check if already exists
          const exists = variants.some((v) => v.purity === purity && v.metal_colour === colour);
          if (!exists) {
            const sku = generateSku(form.slug, purity, colour);

            await api.addVariant(productId, {
              purity,
              metal_colour: colour,
              price: form.base_price,
              stock_quantity: 10,
              sku,
              images: [],
            });
            addedCount++;
          }
        }
      }
      const updated = await api.getAdminProduct(productId);
      setVariants(updated.variants || []);
      setStatusNotice({
        type: 'success',
        text: `✓ Added ${addedCount} new variant(s) successfully.`,
      });
    } catch (err) {
      setStatusNotice({ type: 'error', text: err.message || 'Failed to add variants' });
    }
  };

  // Submit Handler
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setStatusNotice(null);

    // Validation for new product: check if at least one photo exists across variants
    const totalPhotos = Object.values(variantImagesMap).reduce((sum, list) => sum + (list?.length || 0), 0);
    if (!isEditing && totalPhotos === 0) {
      setStatusNotice({
        type: 'error',
        text: 'Please upload or add at least one product photo in Section 3 (Photography) below.',
      });
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        const cleanSlug = form.slug?.trim() ? handleSlugify(form.slug) : handleSlugify(form.name);
        const updatePayload = {
          ...form,
          base_price: parseFloat(form.base_price) || 0,
          name: form.name.trim(),
          slug: cleanSlug,
        };
        const res = await api.updateProduct(productId, updatePayload);
        if (res?.slug) {
          setForm((prev) => ({ ...prev, slug: res.slug }));
        }
        for (const v of variants) {
          try {
            await api.updateVariant(v.id, {
              purity: v.purity,
              metal_colour: v.metal_colour,
              price: parseFloat(v.price) || parseFloat(form.base_price) || 0,
              stock_quantity: parseInt(v.stock_quantity) || 0,
              sku: v.sku,
            });
          } catch (vErr) {
            console.error(`Error saving variant ${v.id}:`, vErr);
            throw new Error(`Failed to save variant ${v.purity} ${v.metal_colour}: ${vErr.message}`);
          }
        }
        setStatusNotice({
          type: 'success',
          text: `✓ Creation updated successfully! Returning to product list...`,
        });

        setTimeout(() => {
          if (onClose) {
            onClose({
              success: true,
              createdProduct: {
                id: productId,
                name: form.name.trim(),
              },
              message: `✓ Product "${form.name.trim()}" was updated successfully!`,
            });
          }
        }, 350);
      } else {
        // Validation: Ensure variants exist
        if (draftVariants.length === 0) {
          setStatusNotice({
            type: 'error',
            text: 'Please select at least one gold purity and metal colour to configure variants.',
          });
          setSaving(false);
          return;
        }

        // Validation: Ensure category_id exists
        const categoryId = form.category_id || (categories.length > 0 ? categories[0].id : null);
        if (!categoryId) {
          setStatusNotice({
            type: 'error',
            text: 'Please select a valid category for this jewellery creation.',
          });
          setSaving(false);
          return;
        }

        // Create new product with all selected purity x metal colour variants!
        // Each variant receives distinct photos uploaded for its specific variant combination!
        const initialVariants = draftVariants.map((v) => {
          const specificKey = getVariantKey(v.purity, v.metal_colour);
          const specificImages = variantImagesMap[specificKey] || [];

          // Fallback 1: same metal colour in another purity (e.g. 18kt Yellow Gold photos for 22kt Yellow Gold)
          const sameColourImages = Object.entries(variantImagesMap).find(
            ([key, list]) => key.endsWith(`__${v.metal_colour}`) && list?.length > 0
          )?.[1] || [];

          // Fallback 2: same purity in another metal colour
          const samePurityImages = Object.entries(variantImagesMap).find(
            ([key, list]) => key.startsWith(`${v.purity}__`) && list?.length > 0
          )?.[1] || [];

          // Fallback 3: any uploaded photo across all variants
          const anyImages = Object.values(variantImagesMap).find((list) => list?.length > 0) || [];

          const assignedImages =
            specificImages.length > 0
              ? specificImages
              : sameColourImages.length > 0
              ? sameColourImages
              : samePurityImages.length > 0
              ? samePurityImages
              : anyImages;

          return {
            purity: v.purity,
            metal_colour: v.metal_colour,
            price: parseFloat(v.price) || parseFloat(form.base_price) || 0,
            stock_quantity: parseInt(v.stock_quantity) || 10,
            sku: v.sku || generateSku(form.slug, v.purity, v.metal_colour),
            images: assignedImages,
          };
        });

        const createdRes = await api.createProduct({
          ...form,
          base_price: parseFloat(form.base_price) || 0,
          category_id: categoryId,
          slug: form.slug?.trim() || handleSlugify(form.name),
          variants: initialVariants,
        });

        setStatusNotice({
          type: 'success',
          text: `✓ Creation added successfully! Returning to product list...`,
        });

        setTimeout(() => {
          if (onClose) {
            onClose({
              success: true,
              createdProduct: {
                id: createdRes?.id,
                name: form.name.trim(),
              },
              message: `✓ Product "${form.name.trim()}" was created successfully and added to your catalogue!`,
            });
          }
        }, 350);
      }
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: `✕ Failed to save: ${err.message || 'Unknown error occurred'}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const activeVariantKey = getVariantKey(activePurityTab, activeColourTab);
  const activeVariantImages = variantImagesMap[activeVariantKey] || [];
  const totalDraftImagesCount = Object.values(variantImagesMap).reduce(
    (acc, list) => acc + (list?.length || 0),
    0
  );

  if (loading) {
    return (
      <div className="bg-white border border-luxuryBorder rounded-sm p-12 text-center text-subText space-y-3">
        <RefreshCw className="animate-spin text-gold mx-auto" size={24} />
        <p className="text-xs uppercase tracking-wider">Loading jewellery details...</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-luxuryBorder rounded-sm p-6 sm:p-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-luxuryBorder pb-4">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs text-subText hover:text-charcoal uppercase tracking-wider font-medium"
        >
          <ArrowLeft size={16} />
          <span>Back to Product List</span>
        </button>
        <h2 className="font-serif text-xl text-charcoal">
          {isEditing ? `Edit Creation: ${form.name}` : 'Add New Fine Jewellery Creation'}
        </h2>
      </div>

      {/* Category Architecture & Management Inline Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-2 border-gold/40 rounded-sm w-full max-w-lg shadow-luxury overflow-hidden animate-fadeIn my-8">
            {/* Modal Header */}
            <div className="bg-ivory/60 border-b border-luxuryBorder px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Layers size={18} className="text-gold" />
                <div>
                  <h3 className="font-serif text-base text-charcoal font-semibold">
                    Category Management
                  </h3>
                  <p className="text-[11px] text-subText">
                    Add new category or manage existing jewellery categories
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseCategoryModal}
                className="text-subText hover:text-charcoal p-1 rounded hover:bg-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-luxuryBorder bg-white px-6 text-xs uppercase tracking-wider font-medium">
              <button
                type="button"
                onClick={() => {
                  setCategoryModalTab('create');
                  setCategoryNotice(null);
                  setEditingCategoryId(null);
                }}
                className={`py-3 px-4 border-b-2 font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  categoryModalTab === 'create'
                    ? 'border-gold text-gold'
                    : 'border-transparent text-subText hover:text-charcoal'
                }`}
              >
                <Plus size={13} />
                <span>New Category</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategoryModalTab('manage');
                  setCategoryNotice(null);
                }}
                className={`py-3 px-4 border-b-2 font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  categoryModalTab === 'manage'
                    ? 'border-gold text-gold'
                    : 'border-transparent text-subText hover:text-charcoal'
                }`}
              >
                <Layers size={13} />
                <span>Manage Categories ({categoriesList.length})</span>
              </button>
            </div>

            {/* Notice Banner */}
            {categoryNotice && (
              <div
                className={`mx-6 mt-4 p-3 rounded-sm text-xs flex items-center justify-between border ${
                  categoryNotice.type === 'error'
                    ? 'bg-red-50 text-red-800 border-red-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {categoryNotice.type === 'error' ? (
                    <AlertCircle size={15} />
                  ) : (
                    <CheckCircle size={15} />
                  )}
                  <span className="font-medium">{categoryNotice.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCategoryNotice(null)}
                  className="text-subText hover:text-charcoal cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* TAB 1: ADD NEW CATEGORY (Only 1 Column: Category Name) */}
            {categoryModalTab === 'create' && (
              <form onSubmit={handleCreateCategory} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1.5">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={newCategoryName}
                    onChange={(e) => {
                      setNewCategoryName(e.target.value);
                      if (categoryNotice) setCategoryNotice(null);
                    }}
                    placeholder="e.g. Rings, Necklace, Bangles, Brooches"
                    className="w-full bg-ivory/30 border border-luxuryBorder px-3.5 py-2.5 text-xs text-charcoal focus:outline-none focus:border-gold"
                  />
                  <p className="text-[11px] text-subText mt-1">
                    Enter unique category name for this jewellery department.
                  </p>
                </div>

                <div className="pt-3 border-t border-luxuryBorder flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleCloseCategoryModal}
                    className="px-4 py-2 border border-luxuryBorder text-xs uppercase tracking-wider text-charcoal hover:bg-ivory cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="btn-gold px-6 py-2 text-xs uppercase tracking-widest font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>{savingCategory ? 'Adding...' : 'Add Category'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: MANAGE EXISTING CATEGORIES */}
            {categoryModalTab === 'manage' && (
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {editingCategoryId ? (
                  /* Edit Single Category Name */
                  <form onSubmit={handleUpdateCategory} className="space-y-3 bg-ivory/40 p-4 border border-luxuryBorder rounded-sm">
                    <div className="flex items-center justify-between border-b border-luxuryBorder pb-2">
                      <h4 className="font-serif text-sm font-semibold text-charcoal flex items-center gap-1.5">
                        <Edit2 size={13} className="text-gold" />
                        <span>Edit Category Name</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingCategoryId(null)}
                        className="text-subText hover:text-charcoal text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] uppercase tracking-wider font-semibold mb-1">
                        Category Name *
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={editingCategoryName}
                        onChange={(e) => {
                          setEditingCategoryName(e.target.value);
                          if (categoryNotice) setCategoryNotice(null);
                        }}
                        className="w-full bg-white border border-luxuryBorder px-3 py-2 text-xs text-charcoal focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingCategoryId(null)}
                        className="px-3 py-1.5 border border-luxuryBorder text-xs uppercase text-charcoal hover:bg-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingCategory}
                        className="btn-gold px-5 py-1.5 text-xs uppercase font-semibold flex items-center gap-1 shadow-sm cursor-pointer"
                      >
                        <Save size={13} />
                        <span>{savingCategory ? 'Saving...' : 'Update Name'}</span>
                      </button>
                    </div>
                  </form>
                ) : null}

                {/* Categories List */}
                <div className="divide-y divide-luxuryBorder border border-luxuryBorder rounded-sm">
                  {categoriesList.length === 0 ? (
                    <div className="p-8 text-center text-xs text-subText">
                      No categories found. Click "New Category" above to create one.
                    </div>
                  ) : (
                    categoriesList.map((cat) => (
                      <div
                        key={cat.id}
                        className={`p-3.5 flex items-center justify-between gap-3 hover:bg-ivory/40 transition-colors ${
                          form.category_id === cat.id ? 'bg-gold/5 border-l-2 border-l-gold' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <h5 className="font-serif text-sm font-semibold text-charcoal">
                            {cat.name}
                          </h5>
                          {form.category_id === cat.id && (
                            <span className="text-[9px] uppercase tracking-wider bg-gold text-white px-1.5 py-0.5 rounded font-bold">
                              Current Selected
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({ ...prev, category_id: cat.id }));
                              setCategoryNotice({
                                type: 'success',
                                text: `✓ Selected "${cat.name}" for this jewellery piece.`,
                              });
                            }}
                            className={`px-2.5 py-1 text-[11px] rounded transition-colors cursor-pointer ${
                              form.category_id === cat.id
                                ? 'bg-gold/20 text-gold font-semibold'
                                : 'bg-white border border-luxuryBorder text-charcoal hover:border-gold hover:text-gold'
                            }`}
                          >
                            {form.category_id === cat.id ? 'Selected' : 'Select'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditCategory(cat)}
                            className="p-1.5 bg-white border border-luxuryBorder text-charcoal hover:border-gold hover:text-gold rounded transition-colors cursor-pointer"
                            title="Edit category name"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-1.5 bg-white border border-luxuryBorder text-subText hover:text-red-600 hover:border-red-300 rounded transition-colors cursor-pointer"
                            title="Delete category"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Gold Purity Standards Management Modal (Single Column: Purity Name) */}
      {isPurityModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-2 border-gold/40 rounded-sm w-full max-w-lg shadow-luxury overflow-hidden animate-fadeIn my-8">
            {/* Modal Header */}
            <div className="bg-ivory/60 border-b border-luxuryBorder px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles size={18} className="text-gold" />
                <div>
                  <h3 className="font-serif text-base text-charcoal font-semibold">
                    Gold Purity Standards
                  </h3>
                  <p className="text-[11px] text-subText">
                    Manage available karat purities across creations (Single column: Purity Name)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClosePurityModal}
                className="text-subText hover:text-charcoal p-1 rounded hover:bg-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Notice Banner */}
            {purityNotice && (
              <div
                className={`mx-6 mt-4 p-3 rounded-sm text-xs flex items-center justify-between border ${
                  purityNotice.type === 'error'
                    ? 'bg-red-50 text-red-800 border-red-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {purityNotice.type === 'error' ? (
                    <AlertCircle size={15} />
                  ) : (
                    <CheckCircle size={15} />
                  )}
                  <span className="font-medium">{purityNotice.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPurityNotice(null)}
                  className="text-subText hover:text-charcoal cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Quick Add Section */}
            <div className="p-6 pb-4 border-b border-luxuryBorder bg-ivory/20">
              <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-2">
                Add New Gold Purity *
              </label>
              <form onSubmit={handleModalCreatePurity} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newPurityName}
                  onChange={(e) => {
                    setNewPurityName(e.target.value);
                    if (purityNotice) setPurityNotice(null);
                  }}
                  placeholder="e.g. 18kt, 22kt, 24kt, 10kt"
                  className="flex-1 bg-white border border-luxuryBorder px-3.5 py-2 text-xs text-charcoal focus:outline-none focus:border-gold"
                />
                <button
                  type="submit"
                  disabled={savingPurity}
                  className="btn-gold px-4 py-2 text-xs uppercase tracking-wider font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Plus size={13} />
                  <span>{savingPurity ? 'Adding...' : 'Add Purity'}</span>
                </button>
              </form>
              <p className="text-[10px] text-subText mt-1.5">
                Strict case-insensitive uniqueness enforced. Only 1 column (Purity Name).
              </p>
            </div>

            {/* Purities List */}
            <div className="p-6 pt-4 space-y-2 max-h-[50vh] overflow-y-auto">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider font-semibold text-subText pb-1 border-b border-luxuryBorder">
                <span>Configured Purities ({purities.length})</span>
                <span>Actions</span>
              </div>

              <div className="divide-y divide-luxuryBorder border border-luxuryBorder rounded-sm bg-white">
                {purities.length === 0 ? (
                  <div className="p-6 text-center text-xs text-subText">
                    No purities found. Add one above.
                  </div>
                ) : (
                  purities.map((purity) => {
                    const isBeingEdited = editingPurityId === purity.id;
                    return (
                      <div
                        key={purity.id}
                        className="p-3 flex items-center justify-between gap-3 hover:bg-ivory/30 transition-colors"
                      >
                        {isBeingEdited ? (
                          <div className="flex-1 flex items-center gap-2">
                            <input
                              type="text"
                              autoFocus
                              value={editingPurityName}
                              onChange={(e) => setEditingPurityName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleUpdatePurity(purity.id);
                                } else if (e.key === 'Escape') {
                                  setEditingPurityId(null);
                                }
                              }}
                              className="flex-1 bg-white border border-gold px-2.5 py-1 text-xs text-charcoal focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingPurity}
                              onClick={() => handleUpdatePurity(purity.id)}
                              className="bg-gold text-white text-[11px] font-semibold px-2.5 py-1 rounded-xs hover:bg-gold/90 transition-colors cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPurityId(null)}
                              className="text-subText hover:text-charcoal text-[11px] px-2 py-1 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5">
                              <span className="w-2 h-2 rounded-full bg-gold shrink-0" />
                              <span className="font-serif text-sm font-semibold text-charcoal">
                                {purity.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPurityId(purity.id);
                                  setEditingPurityName(purity.name);
                                  setPurityNotice(null);
                                }}
                                className="p-1.5 text-subText hover:text-gold hover:bg-ivory rounded transition-colors cursor-pointer"
                                title={`Edit ${purity.name}`}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePurity(purity)}
                                className="p-1.5 text-subText hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                title={`Delete ${purity.name}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-ivory/40 border-t border-luxuryBorder px-6 py-3 flex justify-end">
              <button
                type="button"
                onClick={handleClosePurityModal}
                className="px-4 py-1.5 border border-luxuryBorder text-xs uppercase tracking-wider text-charcoal hover:bg-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Metal Colour Standards Management Modal (Single Column: Colour Name) */}
      {isColourModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border-2 border-gold/40 rounded-sm w-full max-w-lg shadow-luxury overflow-hidden animate-fadeIn my-8">
            {/* Modal Header */}
            <div className="bg-ivory/60 border-b border-luxuryBorder px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles size={18} className="text-gold" />
                <div>
                  <h3 className="font-serif text-base text-charcoal font-semibold">
                    Metal Tone Standards
                  </h3>
                  <p className="text-[11px] text-subText">
                    Manage available metal colour options and customize their visual color tone / swatch
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseColourModal}
                className="text-subText hover:text-charcoal p-1 rounded hover:bg-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Notice Banner */}
            {colourNotice && (
              <div
                className={`mx-6 mt-4 p-3 rounded-sm text-xs flex items-center justify-between border ${
                  colourNotice.type === 'error'
                    ? 'bg-red-50 text-red-800 border-red-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {colourNotice.type === 'error' ? (
                    <AlertCircle size={15} />
                  ) : (
                    <CheckCircle size={15} />
                  )}
                  <span className="font-medium">{colourNotice.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setColourNotice(null)}
                  className="text-subText hover:text-charcoal cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Quick Add Section with Visual Colour Picker */}
            <div className="p-6 pb-4 border-b border-luxuryBorder bg-ivory/20 space-y-3">
              <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold">
                Add New Metal Colour *
              </label>

              <form onSubmit={handleModalCreateColour} className="space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {/* Colour Picker & Hex */}
                  <div className="flex items-center gap-2 border border-luxuryBorder bg-white px-2.5 py-1.5 rounded-sm shadow-2xs shrink-0">
                    <input
                      type="color"
                      value={newColourCode}
                      onChange={(e) => setNewColourCode(e.target.value)}
                      className="w-7 h-7 p-0 rounded border border-luxuryBorder/80 cursor-pointer shadow-inner"
                      title="Choose metal colour tone"
                    />
                    <span className="text-xs font-mono font-semibold text-charcoal uppercase">
                      {newColourCode}
                    </span>
                  </div>

                  {/* Name Input */}
                  <input
                    type="text"
                    required
                    value={newColourName}
                    onChange={(e) => {
                      setNewColourName(e.target.value);
                      if (colourNotice) setColourNotice(null);
                    }}
                    placeholder="e.g. Platinum, Champagne Gold, Antique Gold"
                    className="flex-1 bg-white border border-luxuryBorder px-3.5 py-2 text-xs text-charcoal focus:outline-none focus:border-gold"
                  />

                  {/* Add Button */}
                  <button
                    type="submit"
                    disabled={savingColour}
                    className="btn-gold px-4 py-2 text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Plus size={13} />
                    <span>{savingColour ? 'Adding...' : 'Add Colour'}</span>
                  </button>
                </div>

                {/* Luxury Colour Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] uppercase font-semibold text-subText tracking-wider mr-1">
                    Presets:
                  </span>
                  {LUXURY_COLOUR_PRESETS.map((p) => {
                    const isSelected = newColourCode.toLowerCase() === p.hex.toLowerCase();
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setNewColourCode(p.hex);
                          if (!newColourName) setNewColourName(p.label);
                        }}
                        className={`flex items-center gap-1.5 px-2 py-0.5 text-[10px] rounded-full border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-gold bg-gold/15 font-bold text-charcoal shadow-2xs'
                            : 'border-luxuryBorder bg-white text-subText hover:border-gold/60 hover:text-charcoal'
                        }`}
                        title={`Select preset ${p.label} (${p.hex})`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0 shadow-inner"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </form>
            </div>

            {/* Colours List */}
            <div className="p-6 pt-4 space-y-2 max-h-[50vh] overflow-y-auto">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider font-semibold text-subText pb-1 border-b border-luxuryBorder">
                <span>Configured Colours ({colours.length})</span>
                <span>Actions</span>
              </div>

              <div className="divide-y divide-luxuryBorder border border-luxuryBorder rounded-sm bg-white">
                {colours.length === 0 ? (
                  <div className="p-6 text-center text-xs text-subText">
                    No colours found. Add one above.
                  </div>
                ) : (
                  colours.map((colour) => {
                    const isBeingEdited = editingColourId === colour.id;
                    const meta = getMetalColourMeta(colour.name, colours);
                    const currentColor = colour.color_code || colour.hex_code || meta.hex;
                    return (
                      <div
                        key={colour.id}
                        className="p-3 flex items-center justify-between gap-3 hover:bg-ivory/30 transition-colors"
                      >
                        {isBeingEdited ? (
                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5 border border-luxuryBorder bg-white px-2 py-1 rounded-sm">
                              <input
                                type="color"
                                value={editingColourCode}
                                onChange={(e) => setEditingColourCode(e.target.value)}
                                className="w-6 h-6 p-0 rounded border border-luxuryBorder cursor-pointer"
                                title="Change colour swatch"
                              />
                              <span className="text-[11px] font-mono font-semibold text-charcoal uppercase">
                                {editingColourCode}
                              </span>
                            </div>

                            <input
                              type="text"
                              autoFocus
                              value={editingColourName}
                              onChange={(e) => setEditingColourName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleUpdateColour(colour.id);
                                } else if (e.key === 'Escape') {
                                  setEditingColourId(null);
                                }
                              }}
                              className="flex-1 min-w-[120px] bg-white border border-gold px-2.5 py-1 text-xs text-charcoal focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingColour}
                              onClick={() => handleUpdateColour(colour.id)}
                              className="bg-gold text-white text-[11px] font-semibold px-2.5 py-1 rounded-xs hover:bg-gold/90 transition-colors cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingColourId(null)}
                              className="text-subText hover:text-charcoal text-[11px] px-2 py-1 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-4 h-4 rounded-full border border-black/15 shrink-0 shadow-inner"
                                style={{ backgroundColor: currentColor }}
                              />
                              <span className="font-serif text-sm font-semibold text-charcoal">
                                {colour.name}
                              </span>
                              <span className="text-[10px] font-mono font-medium text-subText bg-ivory border border-luxuryBorder/60 px-1.5 py-0.5 rounded uppercase">
                                {currentColor}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingColourId(colour.id);
                                  setEditingColourName(colour.name);
                                  setEditingColourCode(currentColor);
                                  setColourNotice(null);
                                }}
                                className="p-1.5 text-subText hover:text-gold hover:bg-ivory rounded transition-colors cursor-pointer"
                                title={`Edit ${colour.name}`}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteColour(colour)}
                                className="p-1.5 text-subText hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                title={`Delete ${colour.name}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-ivory/40 border-t border-luxuryBorder px-6 py-3 flex justify-end">
              <button
                type="button"
                onClick={handleCloseColourModal}
                className="px-4 py-1.5 border border-luxuryBorder text-xs uppercase tracking-wider text-charcoal hover:bg-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSaveProduct} className="space-y-6">
        {/* ========================================================
            SECTION 1: ESSENTIAL DETAILS
        ======================================================== */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-luxuryBorder/60 pb-2">
            <h3 className="font-serif text-base text-charcoal flex items-center gap-2">
              <Sparkles size={16} className="text-gold" />
              <span>1. Basic Details</span>
            </h3>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-charcoal select-none">
              <input
                type="checkbox"
                id="is_active"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="w-3.5 h-3.5 accent-gold rounded"
              />
              <span>Active in Public Storefront</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Piece Name */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1">
                Jewellery Piece Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Royal Nizam Diamond Brooch"
                className="w-full bg-white border border-luxuryBorder px-3.5 py-2 text-xs text-charcoal focus:outline-none focus:border-gold rounded-xs"
              />
            </div>

            {/* Category */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs uppercase tracking-wider text-charcoal font-semibold">
                  Category *
                </label>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleOpenCategoryModal('create')}
                    className="text-gold hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus size={11} /> New
                  </button>
                  <span className="text-luxuryBorder">|</span>
                  <button
                    type="button"
                    onClick={() => handleOpenCategoryModal('manage')}
                    className="text-subText hover:text-charcoal cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
              </div>

              <select
                value={form.category_id || ''}
                onChange={(e) => setForm({ ...form, category_id: parseInt(e.target.value) })}
                className="w-full bg-white border border-luxuryBorder px-3 py-2 text-xs text-charcoal focus:outline-none focus:border-gold rounded-xs"
              >
                {categoriesList.length === 0 && (
                  <option value="">No categories available - click New above</option>
                )}
                {categoriesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {selectedCategoryObj && (
                <div className="flex justify-end text-[10px] text-subText mt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenCategoryModal('manage', selectedCategoryObj)}
                    className="text-subText hover:text-gold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 size={9} /> Rename Category
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs uppercase tracking-wider text-charcoal font-semibold mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Diamond clarity, gold karat purity, setting type, and craftsmanship..."
              className="w-full bg-white border border-luxuryBorder p-2.5 text-xs text-charcoal focus:outline-none focus:border-gold rounded-xs resize-y"
            />
          </div>

          {/* Collections */}
          {collections && collections.length > 0 && (
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-subText font-semibold mb-1.5">
                Curated Collections
              </label>
              <div className="flex flex-wrap gap-1.5">
                {collections.map((col) => {
                  const isSelected = form.collection_ids.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        const exists = form.collection_ids.includes(col.id);
                        setForm({
                          ...form,
                          collection_ids: exists
                            ? form.collection_ids.filter((id) => id !== col.id)
                            : [...form.collection_ids, col.id],
                        });
                      }}
                      className={`px-3 py-1 rounded-full text-xs transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-gold/15 text-charcoal border-gold font-medium'
                          : 'bg-white text-subText border-luxuryBorder hover:border-gold/40 hover:text-charcoal'
                      }`}
                    >
                      {isSelected && <span className="mr-1 text-gold font-bold">✓</span>}
                      {col.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ========================================================
            SECTION 2: METAL & PURITY CONFIGURATIONS (VARIANTS)
        ======================================================== */}
        <div className="space-y-4 pt-4 border-t border-luxuryBorder">
          <div className="flex items-center justify-between border-b border-luxuryBorder/60 pb-2">
            <h3 className="font-serif text-base text-charcoal flex items-center gap-2">
              <Layers size={16} className="text-gold" />
              <span>2. Metal & Purity Variants</span>
            </h3>
            {!isEditing && (
              <span className="text-xs text-subText">
                <strong className="text-charcoal font-semibold">{draftVariants.length}</strong> variant{draftVariants.length !== 1 ? 's' : ''} configured
              </span>
            )}
          </div>

          {!isEditing ? (
            /* Multi-Select Purities & Colours for New Product */
            <div className="bg-ivory/15 p-4 border border-luxuryBorder rounded-sm space-y-5">
              {/* Step 2A: Gold Purities (Karats) */}
              <div className="bg-white p-3.5 border border-luxuryBorder/80 rounded-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-charcoal font-semibold">
                      Step 1: Select Gold Purities (Karats) *
                    </span>
                    <p className="text-[11px] text-subText">
                      Choose which gold purities are available for this jewellery design.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenPurityModal}
                    className="text-[10px] text-subText hover:text-gold uppercase tracking-wider font-medium cursor-pointer"
                  >
                    Manage Purities
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {purities.map((purity) => {
                    const isSelected = selectedPurities.includes(purity.name);
                    return (
                      <button
                        key={purity.id}
                        type="button"
                        onClick={() => handleTogglePurity(purity.name)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? 'border-gold bg-gold/15 text-charcoal ring-1 ring-gold/30'
                            : 'border-luxuryBorder bg-white text-subText hover:border-gold/40 hover:text-charcoal'
                        }`}
                      >
                        {isSelected && <Check size={11} className="text-gold" strokeWidth={3} />}
                        <span>{purity.name}</span>
                      </button>
                    );
                  })}

                  {/* Quick Add Inline */}
                  {isQuickAddPurityOpen ? (
                    <div className="flex items-center gap-1 bg-ivory/80 border border-gold/60 px-2 py-0.5 rounded-full">
                      <input
                        type="text"
                        autoFocus
                        value={quickAddPurityName}
                        onChange={(e) => setQuickAddPurityName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleQuickCreatePurity();
                          } else if (e.key === 'Escape') {
                            setIsQuickAddPurityOpen(false);
                          }
                        }}
                        placeholder="e.g. 20kt"
                        className="w-16 bg-white border border-luxuryBorder px-1.5 py-0.5 text-xs text-charcoal rounded-full focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleQuickCreatePurity}
                        disabled={savingPurity}
                        className="text-gold font-bold text-[10px] uppercase hover:underline cursor-pointer"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsQuickAddPurityOpen(false)}
                        className="text-subText hover:text-charcoal text-[10px] cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsQuickAddPurityOpen(true);
                        setQuickAddPurityName('');
                      }}
                      className="px-2.5 py-1.5 text-xs border border-dashed border-luxuryBorder hover:border-gold text-subText hover:text-gold rounded-full transition-colors flex items-center gap-1 cursor-pointer bg-white"
                    >
                      <Plus size={11} /> Add Purity
                    </button>
                  )}
                </div>
              </div>

              {/* Step 2B: Metal Colours Configured Independently per Purity */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-charcoal font-semibold">
                      Step 2: Configure Metal Colours per Gold Purity *
                    </span>
                    <p className="text-[11px] text-subText">
                      Select or deselect metal colours independently for each gold purity (e.g. 18kt Rose & White, 22kt White only).
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleOpenColourModal}
                      className="text-[10px] text-subText hover:text-gold uppercase tracking-wider font-medium cursor-pointer"
                    >
                      Manage Colours
                    </button>
                    {isQuickAddColourOpen ? (
                      <div className="flex items-center gap-1.5 bg-ivory/80 border border-gold/60 px-2 py-0.5 rounded-full shadow-2xs">
                        <input
                          type="color"
                          value={quickAddColourCode}
                          onChange={(e) => setQuickAddColourCode(e.target.value)}
                          className="w-4 h-4 p-0 rounded-full border border-luxuryBorder cursor-pointer shrink-0"
                          title="Pick colour swatch"
                        />
                        <input
                          type="text"
                          autoFocus
                          value={quickAddColourName}
                          onChange={(e) => setQuickAddColourName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleQuickCreateColour();
                            } else if (e.key === 'Escape') {
                              setIsQuickAddColourOpen(false);
                            }
                          }}
                          placeholder="e.g. Platinum"
                          className="w-20 bg-white border border-luxuryBorder px-1.5 py-0.5 text-xs text-charcoal rounded-full focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleQuickCreateColour}
                          disabled={savingColour}
                          className="text-gold font-bold text-[10px] uppercase hover:underline cursor-pointer"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsQuickAddColourOpen(false)}
                          className="text-subText hover:text-charcoal text-[10px] cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsQuickAddColourOpen(true);
                          setQuickAddColourName('');
                          setQuickAddColourCode('#E5C158');
                        }}
                        className="text-[10px] text-subText hover:text-gold uppercase tracking-wider font-medium cursor-pointer flex items-center gap-1"
                      >
                        <Plus size={10} /> Add Colour
                      </button>
                    )}
                  </div>
                </div>

                {/* Per-Purity Colour Configuration Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedPurities.map((purityName) => {
                    const activeColoursForPurity = draftVariants
                      .filter((v) => v.purity === purityName)
                      .map((v) => v.metal_colour);

                    return (
                      <div
                        key={purityName}
                        className="bg-white p-3.5 border border-luxuryBorder/90 rounded-xs space-y-2.5 shadow-2xs"
                      >
                        <div className="flex items-center justify-between border-b border-luxuryBorder/40 pb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-serif font-bold text-charcoal tracking-wide">
                              {purityName} Gold
                            </span>
                            <span className="text-[10px] bg-gold/10 text-gold px-2 py-0.5 rounded-full font-semibold border border-gold/30">
                              {activeColoursForPurity.length} tone{activeColoursForPurity.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                          {selectedPurities.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleTogglePurity(purityName)}
                              className="text-[10px] text-subText hover:text-red-500 uppercase tracking-wider transition-colors cursor-pointer"
                              title={`Remove ${purityName} and all its variants`}
                            >
                              Remove {purityName}
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {colours.map((colour) => {
                            const isSelected = activeColoursForPurity.includes(colour.name);
                            const colourMeta = getMetalColourMeta(colour.name);
                            return (
                              <button
                                key={colour.id}
                                type="button"
                                onClick={() => handleTogglePurityColour(purityName, colour.name)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
                                  isSelected
                                    ? 'border-gold bg-gold/15 text-charcoal ring-1 ring-gold/30 font-semibold shadow-2xs'
                                    : 'border-luxuryBorder bg-white text-subText hover:border-gold/40 hover:text-charcoal'
                                }`}
                              >
                                {isSelected ? (
                                  <Check size={11} className="text-gold" strokeWidth={3} />
                                ) : (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0 shadow-inner"
                                    style={{ backgroundColor: colour.color_code || colour.hex_code || colourMeta.hex }}
                                  />
                                )}
                                <span>{colour.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Variant Combinations Table */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs uppercase tracking-wider text-charcoal font-semibold">
                      Step 3: Variant Combinations
                    </label>
                    <p className="text-[11px] text-subText">
                      Review active variant combinations or remove unwanted ones.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto border border-luxuryBorder rounded-xs bg-white">
                  <table className="w-full text-left text-xs text-charcoal">
                    <thead className="bg-ivory/60 text-[10px] uppercase tracking-wider text-subText border-b border-luxuryBorder">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Purity</th>
                        <th className="py-2 px-3 font-semibold">Metal Tone</th>
                        <th className="py-2 px-3 font-semibold">Photos</th>
                        <th className="py-2 px-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-luxuryBorder/40">
                      {draftVariants.map((v, idx) => {
                        const colourObj = getMetalColourMeta(v.metal_colour);
                        const variantKey = getVariantKey(v.purity, v.metal_colour);
                        const photoCount = variantImagesMap[variantKey]?.length || 0;
                        return (
                          <tr key={idx} className="hover:bg-ivory/20 transition-colors">
                            <td className="py-2 px-3 font-medium">{v.purity}</td>
                            <td className="py-2 px-3">
                              <span className="flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/15 shadow-inner"
                                  style={{ backgroundColor: colourObj?.hex || '#E5C158' }}
                                />
                                <span>{v.metal_colour}</span>
                              </span>
                            </td>
                            <td className="py-1.5 px-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveColourTab(v.metal_colour);
                                  setActivePurityTab(v.purity);
                                  const sec3 = document.getElementById('section-photography');
                                  if (sec3) sec3.scrollIntoView({ behavior: 'smooth' });
                                }}
                                className={`text-[11px] px-2 py-0.5 rounded cursor-pointer transition-colors ${
                                  photoCount > 0
                                    ? 'text-gold font-medium hover:underline'
                                    : 'text-subText hover:text-charcoal underline'
                                }`}
                              >
                                {photoCount > 0 ? `${photoCount} photo${photoCount !== 1 ? 's' : ''}` : '+ Upload'}
                              </button>
                            </td>
                            <td className="py-1.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteDraftVariant(idx)}
                                disabled={draftVariants.length <= 1}
                                className={`p-1 transition-colors cursor-pointer ${
                                  draftVariants.length <= 1
                                    ? 'text-gray-300 cursor-not-allowed'
                                    : 'text-subText hover:text-red-600'
                                }`}
                                title={draftVariants.length <= 1 ? 'At least one variant combination is required' : `Delete ${v.purity} ${v.metal_colour}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            /* Editing Existing Product Variants */
            <div className="bg-ivory/15 p-4 border border-luxuryBorder rounded-sm space-y-4">
              <div className="overflow-x-auto border border-luxuryBorder rounded-xs bg-white">
                <table className="w-full text-left text-xs text-charcoal">
                  <thead className="bg-ivory/60 text-[10px] uppercase tracking-wider text-subText border-b border-luxuryBorder">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Purity</th>
                      <th className="py-2 px-3 font-semibold">Metal Tone</th>
                      <th className="py-2 px-3 font-semibold">Photos</th>
                      <th className="py-2 px-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-luxuryBorder/40">
                    {variants.map((v, vIdx) => {
                      const colourObj = getMetalColourMeta(v.metal_colour);
                      const photoCount = v.images?.length || 0;
                      return (
                        <tr key={v.id} className="hover:bg-ivory/20 transition-colors">
                          <td className="py-1.5 px-3">
                            <select
                              value={v.purity}
                              onChange={(e) => handleUpdateVariantField(vIdx, 'purity', e.target.value)}
                              className="bg-white border border-luxuryBorder px-2 py-1 text-xs text-charcoal rounded-xs focus:outline-none focus:border-gold"
                            >
                              {puritiesList.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0 shadow-inner"
                                style={{ backgroundColor: colourObj?.hex || '#E5C158' }}
                              />
                              <select
                                value={v.metal_colour}
                                onChange={(e) => handleUpdateVariantField(vIdx, 'metal_colour', e.target.value)}
                                className="bg-white border border-luxuryBorder px-2 py-1 text-xs text-charcoal rounded-xs focus:outline-none focus:border-gold"
                              >
                                {coloursList.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-1.5 px-3">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveColourTab(v.metal_colour);
                                setActivePurityTab(v.purity);
                                const sec3 = document.getElementById('section-photography');
                                if (sec3) sec3.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className={`text-[11px] cursor-pointer ${
                                photoCount > 0 ? 'text-gold font-medium hover:underline' : 'text-subText hover:text-charcoal underline'
                              }`}
                            >
                              {photoCount > 0 ? `${photoCount} photo${photoCount !== 1 ? 's' : ''}` : '+ Upload'}
                            </button>
                          </td>
                          <td className="py-1.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteVariant(v.id)}
                              className="text-subText hover:text-red-600 p-1 transition-colors cursor-pointer"
                              title="Delete this variant"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Batch Add Missing Variants in Edit Mode */}
              <div className="p-3 border border-dashed border-luxuryBorder rounded-xs bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                    + Add Variant:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-subText uppercase">Purity:</span>
                    <div className="flex gap-1">
                      {puritiesList.map((p) => {
                        const active = batchAddPurities.includes(p);
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              if (active) {
                                if (batchAddPurities.length > 1) {
                                  setBatchAddPurities(batchAddPurities.filter((item) => item !== p));
                                }
                              } else {
                                setBatchAddPurities([...batchAddPurities, p]);
                              }
                            }}
                            className={`px-2 py-0.5 text-xs rounded-full border cursor-pointer ${
                              active ? 'border-gold bg-gold/15 text-charcoal font-semibold' : 'border-luxuryBorder text-subText'
                            }`}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-subText uppercase">Colour:</span>
                    <div className="flex gap-1">
                      {coloursList.map((c) => {
                        const active = batchAddColours.includes(c);
                        const colMeta = getMetalColourMeta(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              if (active) {
                                if (batchAddColours.length > 1) {
                                  setBatchAddColours(batchAddColours.filter((item) => item !== c));
                                }
                              } else {
                                setBatchAddColours([...batchAddColours, c]);
                              }
                            }}
                            className={`px-2 py-0.5 text-xs rounded-full border flex items-center gap-1 cursor-pointer ${
                              active ? 'border-gold bg-gold/15 text-charcoal font-semibold' : 'border-luxuryBorder text-subText'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-black/10 shrink-0 shadow-inner"
                              style={{ backgroundColor: colMeta.hex || '#E5C158' }}
                            />
                            <span>{c}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBatchAddVariants}
                  className="px-3 py-1 border border-gold text-gold hover:bg-gold hover:text-white transition-colors text-xs uppercase tracking-wider rounded-xs cursor-pointer shrink-0 font-medium"
                >
                  Add Selected
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================
            SECTION 3: PRODUCT PHOTOGRAPHY (BY METAL COLOUR & CARAT)
        ======================================================== */}
        <div id="section-photography" className="space-y-4 pt-4 border-t border-luxuryBorder">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-luxuryBorder/60 pb-2">
            <div>
              <h3 className="font-serif text-base text-charcoal flex items-center gap-2">
                <ImageIcon size={16} className="text-gold" />
                <span>3. Product Photography</span>
              </h3>
              <p className="text-xs text-subText mt-0.5">
                Upload distinct photos for each metal colour tone. Matching photos display when customers switch tones.
              </p>
            </div>
            <span className="text-[11px] text-subText font-mono bg-ivory px-2.5 py-1 border border-luxuryBorder rounded-xs">
              {!isEditing
                ? `${totalDraftImagesCount} photo(s) total`
                : `${(variants || []).reduce((sum, v) => sum + (v.images?.length || 0), 0)} photo(s) total`}
            </span>
          </div>

          {/* Image notice if any */}
          {imageNotice && (
            <div
              className={`p-2.5 rounded text-xs flex items-center justify-between border ${
                imageNotice.type === 'error'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              <span>{imageNotice.text}</span>
              <button type="button" onClick={() => setImageNotice(null)} className="text-subText hover:text-charcoal cursor-pointer">
                &times;
              </button>
            </div>
          )}

          {/* New Product Photography Workspace */}
          {!isEditing ? (
            <div className="space-y-4 bg-ivory/15 p-4 border border-luxuryBorder rounded-sm">
              {/* Metal Colour Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-luxuryBorder/60 pb-3">
                {selectedColours.map((colour) => {
                  const colourObj = getMetalColourMeta(colour);
                  const count = getColourTotalPhotos(colour);
                  const isActive = activeColourTab === colour;
                  return (
                    <button
                      key={colour}
                      type="button"
                      onClick={() => setActiveColourTab(colour)}
                      className={`px-3.5 py-2 text-xs rounded-sm border transition-all flex items-center gap-2 cursor-pointer ${
                        isActive
                          ? 'bg-white border-gold text-charcoal font-semibold shadow-2xs ring-1 ring-gold'
                          : 'bg-white/60 border-luxuryBorder text-subText hover:border-gold/50 hover:text-charcoal'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/15 shrink-0 shadow-inner"
                        style={{ backgroundColor: colourObj?.hex || '#E5C158' }}
                      />
                      <span>{colour}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                          count > 0 ? 'bg-gold/15 text-gold font-bold' : 'bg-gray-100 text-subText'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Purity Carat Sub-Row (Only shown for purities that actually have this colour configured) */}
              {(() => {
                const puritiesWithColour = draftVariants
                  .filter((v) => v.metal_colour === activeColourTab)
                  .map((v) => v.purity);

                if (puritiesWithColour.length > 1) {
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] uppercase tracking-wider text-subText font-semibold">
                          Purity Carat:
                        </span>
                        <div className="flex gap-1.5">
                          {puritiesWithColour.map((purity) => {
                            const key = getVariantKey(purity, activeColourTab);
                            const count = variantImagesMap[key]?.length || 0;
                            const isActive = activePurityTab === purity;
                            return (
                              <button
                                key={purity}
                                type="button"
                                onClick={() => setActivePurityTab(purity)}
                                className={`px-2.5 py-1 text-xs rounded-xs border cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-charcoal text-white border-charcoal font-medium'
                                    : 'bg-white text-subText border-luxuryBorder hover:text-charcoal'
                                }`}
                              >
                                <span>{purity}</span>
                                {count > 0 && <span className="ml-1 text-[10px] opacity-80">({count})</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyPhotosToAllPuritiesForColour(activePurityTab, activeColourTab)}
                        className="text-[11px] text-gold hover:underline cursor-pointer"
                        title={`Apply these photos to all other carats for ${activeColourTab}`}
                      >
                        Copy photos to all carats for {activeColourTab}
                      </button>
                    </div>
                  );
                } else if (puritiesWithColour.length === 1) {
                  return (
                    <div className="flex items-center gap-2 pt-1 text-xs text-subText">
                      <span className="uppercase tracking-wider font-semibold text-[11px]">Purity Carat:</span>
                      <span className="bg-charcoal text-white px-2.5 py-0.5 rounded-xs font-medium text-xs">
                        {puritiesWithColour[0]}
                      </span>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Upload Bar for Active Variant */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <label className="btn-gold px-4 py-2 text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shrink-0">
                  <Upload size={14} />
                  <span>{uploadingImage ? 'Uploading...' : `Upload Photos & Videos (${activePurityTab} ${activeColourTab})`}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={(e) => handleVariantImageFileUpload(e, activePurityTab, activeColourTab)}
                  />
                </label>

                <div className="flex flex-1 gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder={`Paste photo or video URL for ${activePurityTab} ${activeColourTab} (https://...)`}
                    className="flex-1 bg-white border border-luxuryBorder px-3 py-1.5 text-xs text-charcoal focus:outline-none focus:border-gold rounded-xs"
                  />
                  <button
                    type="button"
                    onClick={(e) => handleAddVariantImageUrl(e, activePurityTab, activeColourTab)}
                    className="px-3.5 py-1.5 border border-luxuryBorder bg-white text-xs uppercase tracking-wider text-charcoal hover:border-gold hover:text-gold cursor-pointer rounded-xs"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Active Variant Gallery */}
              {activeVariantImages.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-luxuryBorder/80 rounded-xs text-subText bg-ivory/10 space-y-1">
                  <ImageIcon size={24} className="mx-auto text-subText/40" />
                  <p className="text-xs">
                    No photos or videos uploaded for <strong className="text-charcoal font-semibold">{activePurityTab} {activeColourTab}</strong> yet.
                  </p>
                  <p className="text-[11px] text-subText/80">
                    Click "Upload Photos & Videos" above or paste a photo/video URL.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
                  {activeVariantImages.map((img, idx) => {
                    const isVid = isVideoUrl(img.image_url);
                    return (
                      <div
                        key={idx}
                        className="relative group bg-neutral-900 border border-luxuryBorder rounded-xs overflow-hidden aspect-square flex items-center justify-center shadow-2xs"
                      >
                        {isVid ? (
                          <div className="relative w-full h-full flex items-center justify-center bg-black">
                            <video
                              src={resolveMediaUrl(img.image_url)}
                              className="w-full h-full object-cover"
                              muted
                              playsInline
                              preload="metadata"
                            />
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center pointer-events-none">
                              <div className="bg-black/70 text-gold rounded-full p-2 border border-gold/40 shadow-md">
                                <Video size={16} />
                              </div>
                            </div>
                            <span className="absolute bottom-1 right-1 bg-charcoal/90 text-gold text-[9px] font-mono px-1.5 py-0.5 rounded-xs flex items-center gap-1 font-semibold border border-gold/30">
                              <Film size={10} /> VIDEO
                            </span>
                          </div>
                        ) : (
                          <img src={resolveMediaUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                        )}

                        {/* Primary Cover Badge */}
                        {idx === 0 ? (
                          <span className="absolute top-1 left-1 bg-gold text-white text-[9px] uppercase font-semibold px-1.5 py-0.5 rounded-xs shadow z-10">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMakeCoverVariantImage(idx, activePurityTab, activeColourTab)}
                            className="absolute top-1 left-1 bg-charcoal/80 text-white text-[9px] uppercase px-1.5 py-0.5 rounded-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gold cursor-pointer z-10"
                            title="Set as cover photo/video"
                          >
                            Cover
                          </button>
                        )}

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleRemoveVariantImage(idx, activePurityTab, activeColourTab)}
                          className="absolute top-1 right-1 bg-red-600/90 text-white p-1 rounded-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 cursor-pointer z-10"
                          title="Remove media"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Photography Workspace for Existing Product (Edit Mode) */
            (() => {
              const existingColours = Array.from(new Set((variants || []).map((v) => v.metal_colour)));
              const activeColour = existingColours.includes(activeColourTab)
                ? activeColourTab
                : existingColours[0] || 'Yellow Gold';
              const colourVariants = (variants || []).filter((v) => v.metal_colour === activeColour);
              const existingPurities = Array.from(new Set(colourVariants.map((v) => v.purity)));
              const activePurity = existingPurities.includes(activePurityTab)
                ? activePurityTab
                : existingPurities[0] || '18kt';
              const activeEditVariant =
                colourVariants.find((v) => v.purity === activePurity) ||
                colourVariants[0] ||
                null;
              const editVariantImages = activeEditVariant?.images || [];

              return (
                <div className="space-y-4 bg-ivory/15 p-4 border border-luxuryBorder rounded-sm">
                  {/* Metal Colour Tabs */}
                  <div className="flex flex-wrap gap-2 border-b border-luxuryBorder/60 pb-3">
                    {existingColours.map((colour) => {
                      const colourObj = getMetalColourMeta(colour);
                      const count = getColourTotalPhotos(colour);
                      const isActive = activeColour === colour;
                      return (
                        <button
                          key={colour}
                          type="button"
                          onClick={() => {
                            setActiveColourTab(colour);
                            const colourPurities = (variants || [])
                              .filter((v) => v.metal_colour === colour)
                              .map((v) => v.purity);
                            if (colourPurities.length > 0 && !colourPurities.includes(activePurityTab)) {
                              setActivePurityTab(colourPurities[0]);
                            }
                          }}
                          className={`px-3.5 py-2 text-xs rounded-sm border transition-all flex items-center gap-2 cursor-pointer ${
                            isActive
                              ? 'bg-white border-gold text-charcoal font-semibold shadow-2xs ring-1 ring-gold'
                              : 'bg-white/60 border-luxuryBorder text-subText hover:border-gold/50 hover:text-charcoal'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/15 shrink-0 shadow-inner"
                            style={{ backgroundColor: colourObj?.hex || '#E5C158' }}
                          />
                          <span>{colour}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                              count > 0 ? 'bg-gold/15 text-gold font-bold' : 'bg-gray-100 text-subText'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Purity Carat Sub-row (if multiple) */}
                  {existingPurities.length > 1 && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] uppercase tracking-wider text-subText font-semibold">
                        Purity Carat:
                      </span>
                      <div className="flex gap-1.5">
                        {existingPurities.map((purity) => {
                          const vObj = (variants || []).find(
                            (v) => v.metal_colour === activeColour && v.purity === purity
                          );
                          const count = vObj?.images?.length || 0;
                          const isActive = activePurity === purity;
                          return (
                            <button
                              key={purity}
                              type="button"
                              onClick={() => setActivePurityTab(purity)}
                              className={`px-2.5 py-1 text-xs rounded-xs border cursor-pointer transition-colors ${
                                isActive
                                  ? 'bg-charcoal text-white border-charcoal font-medium'
                                  : 'bg-white text-subText border-luxuryBorder hover:text-charcoal'
                              }`}
                            >
                              <span>{purity}</span>
                              {count > 0 && <span className="ml-1 text-[10px] opacity-80">({count})</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Active Variant Upload & Gallery */}
                  {activeEditVariant && (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <label className="btn-gold px-4 py-2 text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shrink-0">
                          <Upload size={14} />
                          <span>
                            {uploadingImage
                              ? 'Uploading...'
                              : `Upload Photos & Videos (${activeEditVariant.purity} ${activeEditVariant.metal_colour})`}
                          </span>
                          <input
                            type="file"
                            multiple
                            accept="image/*,video/mp4,video/webm,video/quicktime"
                            className="hidden"
                            disabled={uploadingImage}
                            onChange={(e) => handleVariantImageUpload(e, activeEditVariant.id)}
                          />
                        </label>

                        <div className="flex flex-1 gap-2">
                          <input
                            type="text"
                            value={imageUrlInput}
                            onChange={(e) => setImageUrlInput(e.target.value)}
                            placeholder={`Paste photo or video URL for ${activeEditVariant.purity} ${activeEditVariant.metal_colour} (https://...)`}
                            className="flex-1 bg-white border border-luxuryBorder px-3 py-1.5 text-xs text-charcoal focus:outline-none focus:border-gold rounded-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddVariantImageUrlExisting(activeEditVariant.id)}
                            className="px-3.5 py-1.5 border border-luxuryBorder bg-white text-xs uppercase tracking-wider text-charcoal hover:border-gold hover:text-gold cursor-pointer rounded-xs"
                          >
                            Add URL
                          </button>
                        </div>
                      </div>

                      {editVariantImages.length === 0 ? (
                        <div className="p-6 text-center border border-dashed border-luxuryBorder/80 rounded-xs text-subText bg-ivory/10 space-y-1">
                          <ImageIcon size={24} className="mx-auto text-subText/40" />
                          <p className="text-xs">
                            No photos or videos uploaded for{' '}
                            <strong className="text-charcoal font-semibold">
                              {activeEditVariant.purity} {activeEditVariant.metal_colour}
                            </strong>{' '}
                            yet.
                          </p>
                          <p className="text-[11px] text-subText/80">
                            Click "Upload Photos & Videos" above or paste a photo/video URL.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
                          {editVariantImages.map((img, idx) => {
                            const isVid = isVideoUrl(img.image_url);
                            return (
                              <div
                                key={img.id}
                                className="relative group bg-neutral-900 border border-luxuryBorder rounded-xs overflow-hidden aspect-square flex items-center justify-center shadow-2xs"
                              >
                                {isVid ? (
                                  <div className="relative w-full h-full flex items-center justify-center bg-black">
                                    <video
                                      src={resolveMediaUrl(img.image_url)}
                                      className="w-full h-full object-cover"
                                      muted
                                      playsInline
                                      preload="metadata"
                                    />
                                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center pointer-events-none">
                                      <div className="bg-black/70 text-gold rounded-full p-2 border border-gold/40 shadow-md">
                                        <Video size={16} />
                                      </div>
                                    </div>
                                    <span className="absolute bottom-1 right-1 bg-charcoal/90 text-gold text-[9px] font-mono px-1.5 py-0.5 rounded-xs flex items-center gap-1 font-semibold border border-gold/30">
                                      <Film size={10} /> VIDEO
                                    </span>
                                  </div>
                                ) : (
                                  <img src={resolveMediaUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                                )}

                                {/* Primary Cover Badge or Make Cover Action */}
                                {idx === 0 ? (
                                  <span className="absolute top-1 left-1 bg-gold text-white text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-xs shadow z-10 pointer-events-none">
                                    Cover
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMakeCoverExistingVariantImage(activeEditVariant.id, img.id)
                                    }
                                    className="absolute top-1 left-1 bg-charcoal/90 hover:bg-gold text-white text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-xs opacity-0 group-hover:opacity-100 transition-all z-10 shadow cursor-pointer font-medium"
                                    title="Make this photo/video the cover"
                                  >
                                    Cover
                                  </button>
                                )}

                                {/* Delete Button */}
                                <button
                                  type="button"
                                  onClick={() => promptDeleteVariantImage(img.id)}
                                  className="absolute top-1 right-1 bg-red-600/90 text-white p-1 rounded-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 z-10 cursor-pointer"
                                  title="Remove media"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>

        {/* ========================================================
            ACTION FOOTER & INLINE NOTIFICATION (BELOW SAVE BUTTON)
        ======================================================== */}
        <div className="pt-6 border-t border-luxuryBorder flex flex-col items-end gap-2">
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-luxuryBorder text-xs uppercase tracking-wider text-charcoal hover:bg-ivory cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-gold px-8 py-2.5 text-xs uppercase tracking-widest font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Save size={15} />
              <span>{saving ? 'Saving Creation...' : 'Save Creation'}</span>
            </button>
          </div>

          {/* TEXT MESSAGE DIRECTLY BELOW SAVE CREATION BUTTON (NO ALERTS) */}
          {statusNotice && (
            <div
              className={`text-xs px-3.5 py-2 rounded transition-all flex items-center gap-2 font-medium ${
                statusNotice.type === 'error'
                  ? 'text-red-700 bg-red-50 border border-red-200'
                  : 'text-emerald-800 bg-emerald-50 border border-emerald-200'
              }`}
            >
              {statusNotice.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
              <span>{statusNotice.text}</span>
            </div>
          )}
        </div>
      </form>

      {/* In-app Confirmation Modal for Deletion Actions */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        loading={confirmDialog.loading}
        onConfirm={confirmDialog.onConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}
