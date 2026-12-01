import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { SlidersHorizontal, X, Search, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';

  // Direct category matching & redirection (e.g. rings -> /category/rings, bracelets -> /category/bracelets)
  useEffect(() => {
    if (!query) return;
    const q = query.trim().toLowerCase().replace(/['"]/g, '');
    const categoryAliases = {
      ring: 'rings',
      rings: 'rings',
      necklace: 'necklace',
      necklaces: 'necklace',
      pendant: 'necklace',
      pendants: 'necklace',
      earring: 'earrings',
      earrings: 'earrings',
      stud: 'earrings',
      studs: 'earrings',
      jhumka: 'earrings',
      jhumkas: 'earrings',
      bracelet: 'bracelets',
      bracelets: 'bracelets',
      kada: 'bracelets',
      kadas: 'bracelets',
      bangle: 'bangles',
      bangles: 'bangles',
      nosepin: 'nosepin',
      nosepins: 'nosepin',
      'nose pin': 'nosepin',
      'nose pins': 'nosepin',
      chain: 'chain',
      chains: 'chain',
      mangalsutra: 'mangalsutra',
      mangalsutras: 'mangalsutra',
      brooch: 'brooches',
      brooches: 'brooches',
    };
    if (categoryAliases[q]) {
      navigate(`/category/${categoryAliases[q]}`, { replace: true });
    }
  }, [query, navigate]);

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [editsList, setEditsList] = useState([]);

  const [filters, setFilters] = useState({
    purity: '',
    colour: '',
    sort: 'newest',
    collection: undefined,
    category: undefined,
  });

  // Fetch collections
  useEffect(() => {
    async function loadMeta() {
      try {
        const collectionsData = await api.getCollections().catch(() => []);
        setEditsList(collectionsData || []);
      } catch (err) {
        console.error('Search metadata error:', err);
      }
    }
    loadMeta();
  }, [query]);

  // Fetch search products
  useEffect(() => {
    async function fetchResults() {
      setLoading(true);
      try {
        const params = {
          search: query,
          sort: filters.sort,
          page,
          limit: 24,
        };
        if (filters.purity) params.purity = filters.purity;
        if (filters.colour) params.colour = filters.colour;
        if (filters.collection) params.collection = filters.collection;
        if (filters.category) params.category = filters.category;

        const res = await api.getProducts(params);
        setProducts(res.items || []);
        setTotal(res.total || 0);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, [query, filters, page]);

  const handleResetFilters = () => {
    setFilters({
      purity: '',
      colour: '',
      sort: 'newest',
      collection: undefined,
      category: undefined,
    });
    setPage(1);
  };

  return (
    <div className="pb-24">
      {/* Header Banner */}
      <div className="bg-ivory border-b border-luxuryBorder py-4 sm:py-6 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-1.5 relative z-10">
          <div className="text-[10px] uppercase tracking-[0.2em] text-gold font-semibold">
            <Link to="/" className="hover:underline">HOME</Link> / <span className="text-charcoal">SEARCH RESULTS</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-charcoal font-normal tracking-wide">
            {query ? `Search Results for "${query}"` : 'All Fine Jewellery'}
          </h1>
          <p className="text-xs text-subText font-light">
            {loading ? 'Searching our exquisite inventory...' : `Found ${total} luxury ${total === 1 ? 'creation' : 'creations'} matching your search`}
          </p>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 mt-4">
        {/* Controls Bar */}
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
                Collection: {filters.collection.replace('-', ' ')}
                <button onClick={() => setFilters({ ...filters, collection: undefined })}>
                  <X size={13} />
                </button>
              </span>
            )}
            <button
              onClick={handleResetFilters}
              className="text-xs text-gold underline ml-2 hover:text-gold-dark font-medium cursor-pointer"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mt-6">
          {/* Desktop Filter Sidebar */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-3 2xl:col-span-3">
            <div className="sticky top-32">
              <FilterSidebar
                filters={filters}
                setFilters={setFilters}
                onReset={handleResetFilters}
                editsList={editsList}
              />
            </div>
          </div>

          {/* Mobile Filter Modal */}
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
                  className="btn-gold w-full py-3 text-xs uppercase tracking-widest mt-6 font-semibold"
                >
                  View {total} Results
                </button>
              </div>
            </div>
          )}

          {/* Products Content Area */}
          <div className="lg:col-span-8 xl:col-span-9 2xl:col-span-9">
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-white border border-luxuryBorder p-4 space-y-3">
                    <div className="aspect-square bg-ivory/80 rounded" />
                    <div className="h-4 bg-ivory/80 rounded w-3/4" />
                    <div className="h-3 bg-ivory/80 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 bg-white border border-luxuryBorder p-8 rounded-sm space-y-4">
                <div className="w-16 h-16 rounded-full bg-ivory text-gold flex items-center justify-center mx-auto">
                  <Search size={28} />
                </div>
                <div className="space-y-2">
                  <h3 className="font-serif text-xl text-charcoal">No Matching Pieces Found</h3>
                  <p className="text-xs text-subText max-w-md mx-auto">
                    We could not find any jewellery matching "{query}". Try checking your spelling or explore our popular categories below.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  {['Rings', 'Necklaces', 'Earrings', 'Bracelets', 'Solitaire', 'Bridal Edit'].map((item) => (
                    <Link
                      key={item}
                      to={`/search?q=${encodeURIComponent(item)}`}
                      className="px-3.5 py-1.5 bg-ivory border border-luxuryBorder text-xs text-charcoal hover:border-gold hover:text-gold transition-colors rounded-sm"
                    >
                      {item}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
