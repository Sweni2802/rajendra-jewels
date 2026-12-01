import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [editsList, setEditsList] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const [filters, setFilters] = useState({
    purity: '',
    colour: '',
    sort: 'newest',
    collection: undefined,
  });

  // Fetch category info
  useEffect(() => {
    async function initCategory() {
      try {
        const [catData, collectionsData] = await Promise.all([
          api.getCategoryBySlug(slug).catch((err) => {
            console.warn('Category fetch fallback for slug:', slug, err);
            return {
              id: 0,
              name: slug ? slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ') : 'Fine Jewellery',
              slug: slug || '',
              description: 'Explore our exquisite handcrafted diamond and gold jewellery.',
            };
          }),
          api.getCollections().catch(() => []),
        ]);
        setCategory(catData);
        setEditsList(collectionsData || []);
      } catch (err) {
        console.error('Category error:', err);
      }
    }
    initCategory();
    // Reset filters on category switch
    setFilters({
      purity: '',
      colour: '',
      sort: 'newest',
      collection: undefined,
    });
    setPage(1);
  }, [slug]);

  // Fetch products whenever filters or category changes
  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const params = {
          category: slug,
          sort: filters.sort,
          page,
          limit: 24,
        };
        if (filters.purity) params.purity = filters.purity;
        if (filters.colour) params.colour = filters.colour;
        if (filters.collection) params.collection = filters.collection;

        const res = await api.getProducts(params);
        setProducts(res.items || []);
        setTotal(res.total || 0);
      } catch (err) {
        console.error('Failed to load products', err);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [slug, filters, page]);

  const handleResetFilters = () => {
    setFilters({
      purity: '',
      colour: '',
      sort: 'newest',
      collection: undefined,
    });
    setPage(1);
  };

  return (
    <div className="pb-24">
      {/* Category Header Banner */}
      <div className="bg-ivory border-b border-luxuryBorder py-2.5 sm:py-3 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-1 relative z-10">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold font-semibold">
            <Link to="/" className="hover:underline">HOME</Link> / <span className="text-charcoal">{category?.name || slug}</span>
          </div>
          <h1 className="font-serif text-xl sm:text-2xl text-charcoal font-normal tracking-wide">
            {category?.name || slug.toUpperCase()}
          </h1>
          <p className="text-xs text-subText font-light max-w-xl mx-auto leading-tight">
            {category?.description || 'Explore our exquisite handcrafted diamond and gold jewellery.'}
          </p>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 mt-3">
        {/* Controls Bar: Count, Sort, Mobile Filter Toggle */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-luxuryBorder">
          <div className="text-xs sm:text-sm uppercase tracking-wider text-subText font-medium">
            Showing <span className="text-charcoal font-semibold">{total}</span> designs
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            {/* Mobile Filter Toggle */}
            <button
              onClick={() => setShowMobileFilter(!showMobileFilter)}
              className="lg:hidden flex items-center gap-2 text-xs uppercase tracking-wider border border-luxuryBorder px-3 py-2 bg-white"
            >
              <SlidersHorizontal size={14} className="text-gold" />
              <span>Filters</span>
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs sm:text-sm uppercase tracking-wider">
              <span className="text-subText hidden sm:inline">Sort:</span>
              <select
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
                className="bg-white border border-luxuryBorder px-3.5 py-2 text-xs sm:text-sm text-charcoal focus:outline-none focus:border-gold font-medium"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Pills */}
        {(filters.purity || filters.colour || filters.collection) && (
          <div className="flex flex-wrap items-center gap-2 py-3 border-b border-luxuryBorder/60">
            <span className="text-xs text-subText uppercase font-semibold">Active:</span>
            {filters.purity &&
              filters.purity.split(',').map((p) => (
                <span key={p} className="bg-ivory border border-luxuryBorder px-3 py-1 text-xs text-charcoal rounded-sm flex items-center gap-1.5 font-medium">
                  {p}
                  <button
                    onClick={() => {
                      const updated = filters.purity.split(',').filter((x) => x !== p);
                      setFilters({ ...filters, purity: updated.join(',') });
                    }}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            {filters.colour &&
              filters.colour.split(',').map((c) => (
                <span key={c} className="bg-ivory border border-luxuryBorder px-3 py-1 text-xs text-charcoal rounded-sm flex items-center gap-1.5 capitalize font-medium">
                  {c} Gold
                  <button
                    onClick={() => {
                      const updated = filters.colour.split(',').filter((x) => x !== c);
                      setFilters({ ...filters, colour: updated.join(',') });
                    }}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            {filters.collection && (
              <span className="bg-gold/10 border border-gold/40 text-gold px-3 py-1 text-xs rounded-sm flex items-center gap-1.5 capitalize font-semibold">
                Edit: {filters.collection.replace('-', ' ')}
                <button onClick={() => setFilters({ ...filters, collection: undefined })}>
                  <X size={13} />
                </button>
              </span>
            )}
            <button
              onClick={handleResetFilters}
              className="text-xs text-gold underline ml-2 hover:text-gold-dark font-medium"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Layout Grid: Full Page Edge-to-Edge with Wide Sidebar & Large Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mt-6">
          {/* Desktop Filter Sidebar - Wider & Prominent */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-3 2xl:col-span-3">
            <div className="sticky top-28">
              <FilterSidebar
                filters={filters}
                setFilters={setFilters}
                onReset={handleResetFilters}
                editsList={editsList}
              />
            </div>
          </div>

          {/* Mobile Filter Modal / Drawer */}
          {showMobileFilter && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <div
                className="fixed inset-0 bg-charcoal/60 backdrop-blur-sm"
                onClick={() => setShowMobileFilter(false)}
              />
              <div className="relative ml-auto w-full max-w-sm bg-white h-full p-6 overflow-y-auto shadow-2xl flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <span className="font-serif text-xl text-charcoal">Filter Options</span>
                    <button onClick={() => setShowMobileFilter(false)}>
                      <X size={22} />
                    </button>
                  </div>
                  <FilterSidebar
                    filters={filters}
                    setFilters={setFilters}
                    onReset={handleResetFilters}
                    editsList={editsList}
                  />
                </div>
                <button
                  onClick={() => setShowMobileFilter(false)}
                  className="btn-gold py-3.5 w-full text-xs uppercase tracking-widest mt-6"
                >
                  Apply Filters ({total})
                </button>
              </div>
            </div>
          )}

          {/* Products Grid: Generous large card layout filling the rest of the page */}
          <div className="lg:col-span-8 xl:col-span-9 2xl:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-8">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-white border border-luxuryBorder h-96 rounded-sm" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20 bg-white border border-luxuryBorder rounded-sm space-y-4">
                <p className="font-serif text-xl text-charcoal">No jewellery designs match your selection</p>
                <p className="text-xs text-subText max-w-sm mx-auto">
                  Try adjusting the purity, metal colour, or collection filters.
                </p>
                <button onClick={handleResetFilters} className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-8">
                {products.map((prod, idx) => (
                  <ProductCard key={prod.id} product={prod} priority={idx < 2} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
