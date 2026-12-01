import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';

export default function CollectionPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState(null);
  const [categoriesList, setCategoriesList] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  const [filters, setFilters] = useState({
    purity: '',
    colour: '',
    sort: 'newest',
    category: undefined,
  });

  useEffect(() => {
    async function initCollection() {
      try {
        const [colData, cats] = await Promise.all([
          api.getCollectionBySlug(slug),
          api.getCategories(),
        ]);
        setCollection(colData);
        setCategoriesList(cats);
      } catch (err) {
        console.error('Collection error:', err);
      }
    }
    initCollection();
    setFilters({
      purity: '',
      colour: '',
      sort: 'newest',
      category: undefined,
    });
    setPage(1);
  }, [slug]);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      try {
        const params = {
          collection: slug,
          sort: filters.sort,
          page,
          limit: 24,
        };
        if (filters.purity) params.purity = filters.purity;
        if (filters.colour) params.colour = filters.colour;
        if (filters.category) params.category = filters.category;

        const res = await api.getProducts(params);
        setProducts(res.items || []);
        setTotal(res.total || 0);
      } catch (err) {
        console.error('Failed to load edit products', err);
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
      category: undefined,
    });
    setPage(1);
  };

  return (
    <div className="pb-24">
      {/* Header Banner */}
      <div className="bg-ivory border-b border-luxuryBorder py-3 sm:py-3.5 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-1 relative z-10">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold font-semibold">
            <Link to="/" className="hover:underline">HOME</Link> / <span className="text-charcoal">COLLECTIONS</span>
          </div>
          <h1 className="font-serif text-xl sm:text-2xl text-charcoal font-normal tracking-wide">
            {collection?.name || slug.replace(/-/g, ' ').toUpperCase()}
          </h1>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 mt-3">
        {/* Controls Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-luxuryBorder">
          <div className="text-xs sm:text-sm uppercase tracking-wider text-subText font-medium">
            Curated <span className="text-charcoal font-semibold">{total}</span> designs
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <button
              onClick={() => setShowMobileFilter(!showMobileFilter)}
              className="lg:hidden flex items-center gap-2 text-xs uppercase tracking-wider border border-luxuryBorder px-3 py-2 bg-white"
            >
              <SlidersHorizontal size={14} className="text-gold" />
              <span>Filters</span>
            </button>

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

        {/* Layout Grid - Full Page Edge-to-Edge */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mt-6">
          <div className="hidden lg:block lg:col-span-4 xl:col-span-3 2xl:col-span-3">
            <div className="sticky top-28">
              <FilterSidebar
                filters={filters}
                setFilters={setFilters}
                onReset={handleResetFilters}
              />
            </div>
          </div>

          {/* Mobile Filter */}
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

          <div className="lg:col-span-8 xl:col-span-9 2xl:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-8">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-white border border-luxuryBorder h-96 rounded-sm" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20 bg-white border border-luxuryBorder rounded-sm space-y-4">
                <p className="font-serif text-xl text-charcoal">No designs found</p>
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
