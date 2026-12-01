import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, Shield, ExternalLink, LogOut, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { isVideoUrl } from '../pages/admin/AdminProductEdit';

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isShopDropdownOpen, setIsShopDropdownOpen] = useState(false);
  const [isEditsDropdownOpen, setIsEditsDropdownOpen] = useState(false);

  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef(null);

  // Dynamic cycling placeholder (inspired by ORRA reference)
  const searchPlaceholders = [
    'Search Necklaces',
    'Search Solitaire Rings',
    'Search Diamond Earrings',
    'Search Gold Bangles',
    'Search Bridal Collections',
    'Search Handcrafted Jewellery',
  ];
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % searchPlaceholders.length);
    }, 3200);
    return () => clearInterval(interval);
  }, []);

  const currentPlaceholder = searchPlaceholders[placeholderIndex];

  const { isAuthenticated, adminUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname;

  const [categories, setCategories] = useState([
    { name: 'Rings', slug: 'rings' },
    { name: 'Necklace', slug: 'necklace' },
    { name: 'Earrings', slug: 'earrings' },
    { name: 'Bracelets', slug: 'bracelets' },
  ]);

  const [moreCategories, setMoreCategories] = useState([
    { name: 'Bangles', slug: 'bangles' },
    { name: 'Nosepin', slug: 'nosepin' },
    { name: 'Chain', slug: 'chain' },
    { name: 'Mangalsutra', slug: 'mangalsutra' },
    { name: 'Brooches', slug: 'brooches' },
  ]);

  const [edits, setEdits] = useState([
    { name: 'Bridal Edit', slug: 'bridal-edit' },
    { name: 'Bestseller', slug: 'bestseller' },
    { name: 'Heritage', slug: 'heritage' },
    { name: 'Gift', slug: 'gift' },
    { name: 'Festival', slug: 'festival' },
    { name: 'Solitaire', slug: 'solitaire' },
  ]);

  useEffect(() => {
    const fetchCats = () => {
      api
        .getCategories()
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            const primarySlugs = ['rings', 'necklace', 'earrings', 'bracelets'];
            const direct = [];
            const more = [];
            data.forEach((c) => {
              if (c.slug === 'chain-mangalsutra') return;
              if (primarySlugs.includes((c.slug || '').toLowerCase()) && direct.length < 4) {
                direct.push(c);
              } else {
                more.push(c);
              }
            });
            if (direct.length > 0) setCategories(direct);
            if (more.length > 0) setMoreCategories(more);
          }
        })
        .catch(() => {});
    };

    const fetchEdits = () => {
      api
        .getCollections()
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            setEdits(data);
          }
        })
        .catch(() => {});
    };

    fetchCats();
    fetchEdits();

    window.addEventListener('categoriesUpdated', fetchCats);
    window.addEventListener('collectionsUpdated', fetchEdits);
    return () => {
      window.removeEventListener('categoriesUpdated', fetchCats);
      window.removeEventListener('collectionsUpdated', fetchEdits);
    };
  }, []);

  // Debounced Live Search Suggestions
  useEffect(() => {
    if (!searchTerm.trim() || searchTerm.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const timer = setTimeout(() => {
      api
        .getProducts({ search: searchTerm.trim(), limit: 5 })
        .then((res) => {
          setSearchResults(res.items || []);
        })
        .catch(() => {
          setSearchResults([]);
        })
        .finally(() => {
          setIsSearching(false);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const resolveSearchTarget = (raw) => {
    if (!raw) return '/';
    const q = raw.trim().toLowerCase().replace(/['"]/g, '');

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
      return `/category/${categoryAliases[q]}`;
    }

    const allCats = [...categories, ...moreCategories];
    for (const cat of allCats) {
      const slug = (cat.slug || '').toLowerCase();
      const name = (cat.name || '').toLowerCase();
      if (q === slug || q === name) return `/category/${slug}`;
      if (q + 's' === slug || q === slug + 's') return `/category/${slug}`;
      if (q + 's' === name || q === name + 's') return `/category/${slug}`;
      if (q === slug + 'es' || q + 'es' === slug) return `/category/${slug}`;
    }

    for (const edit of edits) {
      const slug = (edit.slug || '').toLowerCase();
      const name = (edit.name || '').toLowerCase();
      if (q === slug || q === name) return `/collections/${slug}`;
      if (q.replace(/\s+/g, '-') === slug) return `/collections/${slug}`;
    }

    return `/search?q=${encodeURIComponent(raw.trim())}`;
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) return;
    setIsSearchOpen(false);
    const target = resolveSearchTarget(searchTerm);
    navigate(target);
  };

  const matchedCategory = (() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || q.length < 2) return null;
    const target = resolveSearchTarget(q);
    if (target.startsWith('/category/')) {
      const slug = target.replace('/category/', '');
      const allCats = [...categories, ...moreCategories];
      const found = allCats.find((c) => c.slug === slug);
      return {
        slug,
        name: found ? found.name : slug.charAt(0).toUpperCase() + slug.slice(1),
        url: target,
      };
    }
    return null;
  })();

  // Active route helpers
  const isHomeActive = pathname === '/';
  const isCollectionsActive = pathname.startsWith('/collections');
  const isCollectionItemActive = (slug) => pathname === `/collections/${slug}` || pathname.startsWith(`/collections/${slug}/`);
  const isCategoryActive = (slug) => {
    if (slug === 'chain') {
      return pathname === '/category/chain' || pathname === '/chain' || pathname === '/chains' || pathname.startsWith('/category/chain/');
    }
    if (slug === 'mangalsutra') {
      return (
        pathname === '/category/mangalsutra' ||
        pathname === '/mangalsutra' ||
        pathname === '/mangalsutras' ||
        pathname.startsWith('/category/mangalsutra/')
      );
    }
    return pathname === `/category/${slug}` || pathname === `/${slug}` || pathname.startsWith(`/category/${slug}/`);
  };
  const isMoreActive = moreCategories.some((cat) => isCategoryActive(cat.slug));
  const isAdminActive = pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-luxuryBorder transition-all duration-300">
      {/* 1. Top Bar: Logo, Wide Centered Search Bar, Right Actions (Just like ORRA reference) */}
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="relative flex items-center justify-between min-h-[64px] sm:min-h-[74px] lg:min-h-[82px] py-2 sm:py-2.5 gap-3 sm:gap-6">
          {/* Mobile menu button */}
          <div className="flex items-center lg:hidden z-10 shrink-0">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 sm:p-2 text-charcoal hover:text-gold transition-colors focus:outline-none cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Brand Logo (Wider landscape ratio, sleek vertical height) */}
          <div className="flex-shrink-0 flex items-center z-10">
            <Link to="/" className="flex items-center gap-3 group py-0.5">
              <img
                src="/logo.png"
                alt="Rajendra Diamond Jewels"
                className="h-12 sm:h-14 lg:h-16 xl:h-[70px] w-auto max-w-[220px] sm:max-w-[270px] xl:max-w-[330px] object-contain transition-transform duration-300 group-hover:scale-105"
              />
            </Link>
          </div>

          {/* Desktop Search Bar (Centered, matching ORRA reference image) */}
          <div ref={searchContainerRef} className="hidden sm:flex flex-1 max-w-xl xl:max-w-2xl mx-2 lg:mx-8 relative z-20">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <div className="relative flex items-center bg-[#FDFCFB] hover:bg-white border border-[#D5CEBF] focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/20 rounded-md transition-all duration-200 shadow-2xs">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder={currentPlaceholder}
                  className="w-full bg-transparent pl-4 pr-12 py-2.5 sm:py-3 text-sm text-charcoal placeholder:text-[#8E877D] focus:outline-none font-sans"
                />

                {/* Clear 'X' button if text present */}
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setSearchResults([]);
                    }}
                    className="absolute right-10 text-subText hover:text-charcoal p-1 cursor-pointer"
                    title="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}

                {/* Search Magnifying Glass Icon on the Right */}
                <button
                  type="submit"
                  className="absolute right-2.5 sm:right-3 p-1.5 text-[#7A7265] hover:text-gold transition-colors cursor-pointer"
                  title="Search"
                  aria-label="Search"
                >
                  <Search size={20} />
                </button>
              </div>

              {/* Instant Search Results Dropdown */}
              {isSearchOpen && searchTerm.trim().length >= 2 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-luxuryBorder shadow-luxury rounded-sm overflow-hidden z-50 animate-fadeIn">
                  {/* Category Match Recommendation if searching category like rings, bracelets */}
                  {matchedCategory && (
                    <Link
                      to={matchedCategory.url}
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchTerm('');
                      }}
                      className="flex items-center justify-between p-3 bg-gold/10 hover:bg-gold/20 text-charcoal border-b border-luxuryBorder transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-gold text-white shrink-0">
                          Category
                        </span>
                        <span className="font-serif text-xs sm:text-sm font-medium group-hover:text-gold transition-colors">
                          Browse all {matchedCategory.name}
                        </span>
                      </div>
                      <span className="text-xs text-gold font-semibold group-hover:translate-x-0.5 transition-transform shrink-0">
                        Explore Category →
                      </span>
                    </Link>
                  )}

                  <div className="p-2 border-b border-luxuryBorder/60 bg-ivory/50 flex items-center justify-between text-[11px] text-subText uppercase tracking-wider font-semibold">
                    <span>Suggested Creations</span>
                    {isSearching && <span className="animate-pulse text-gold">Searching...</span>}
                  </div>

                  {searchResults.length > 0 ? (
                    <div className="max-h-80 overflow-y-auto divide-y divide-luxuryBorder/40">
                      {searchResults.map((item) => (
                        <Link
                          key={item.id}
                          to={`/product/${item.slug}`}
                          onClick={() => {
                            setIsSearchOpen(false);
                            setSearchTerm('');
                          }}
                          className="flex items-center gap-3 p-2.5 hover:bg-ivory/60 transition-colors group"
                        >
                          {isVideoUrl(item.primary_image) ? (
                            <div className="w-11 h-11 bg-black rounded border border-luxuryBorder overflow-hidden shrink-0 flex items-center justify-center">
                              <video
                                src={item.primary_image}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <img
                              src={item.primary_image || '/logo.png'}
                              alt={item.name}
                              className="w-11 h-11 object-cover bg-ivory rounded border border-luxuryBorder shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0 text-left">
                            <p className="font-serif text-xs sm:text-sm text-charcoal group-hover:text-gold transition-colors truncate">
                              {item.name}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-subText">
                              <span>{item.category_name || 'Fine Jewellery'}</span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : !isSearching && !matchedCategory ? (
                    <div className="p-4 text-center text-xs text-subText">
                      No jewellery found for "{searchTerm}". Press Enter to view all results.
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full py-2.5 px-3 bg-ivory hover:bg-gold/10 text-gold text-xs font-semibold text-center border-t border-luxuryBorder transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {matchedCategory
                        ? `Go to ${matchedCategory.name} Category`
                        : `View all results for "${searchTerm}"`}
                    </span>
                    <span>→</span>
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Right Action: Admin Portal Only */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 z-10">
            {!isAdminActive && (
              <Link
                to={isAuthenticated ? "/admin/dashboard" : "/admin/login"}
                className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold uppercase tracking-wider transition-all duration-200 border border-luxuryBorder hover:border-gold/50 bg-white hover:text-gold px-3 sm:px-4 py-1.5 sm:py-2 rounded whitespace-nowrap shadow-2xs"
                title={isAuthenticated ? `Staff: ${adminUser?.email || 'Admin'}` : "Staff & Admin Portal"}
              >
                <Shield size={14} className="text-gold" />
                <span>Admin</span>
              </Link>
            )}

            {/* Admin Management Suite (Shown when ON admin pages) */}
            {isAdminActive && (
              <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded bg-gold text-white shadow-2xs whitespace-nowrap tracking-wider uppercase">
                  <Shield size={13} />
                  <span>Admin Panel</span>
                </span>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/admin/login');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded border border-luxuryBorder bg-white text-subText hover:text-red-700 hover:border-red-300 transition-colors whitespace-nowrap tracking-wider uppercase shadow-2xs cursor-pointer"
                  title="Log out from staff session"
                >
                  <LogOut size={12} />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Search Input (Visible on small screens < sm) */}
        <div className="sm:hidden pb-3 pt-1">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <div className="relative flex items-center bg-[#FDFCFB] border border-[#D5CEBF] focus-within:border-gold rounded-md shadow-2xs">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={currentPlaceholder}
                className="w-full bg-transparent pl-3 pr-10 py-1.5 text-xs text-charcoal placeholder:text-[#8E877D] focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-2 p-1 text-[#7A7265] hover:text-gold transition-colors"
                title="Search"
              >
                <Search size={16} />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 2. Sub-Navigation Bar (Categories Row, matching the beige bar in the ORRA reference) */}
      <nav className="hidden lg:flex items-center justify-center bg-[#FAF7F2] border-t border-luxuryBorder/70 px-4 sm:px-6 lg:px-8 xl:px-10 h-[52px] xl:h-[56px] text-xs xl:text-[13px] tracking-[0.14em] uppercase font-medium whitespace-nowrap">
        <div className="flex items-center space-x-5 xl:space-x-8">
          <Link
            to="/"
            className={`py-1 border-b-2 transition-all duration-200 whitespace-nowrap ${
              isHomeActive
                ? 'text-gold border-gold font-bold'
                : 'text-charcoal border-transparent hover:text-gold hover:border-gold/40'
            }`}
          >
            Home
          </Link>

          {/* Collections Dropdown */}
          <div
            className="relative py-2 group"
            onMouseEnter={() => setIsEditsDropdownOpen(true)}
            onMouseLeave={() => setIsEditsDropdownOpen(false)}
          >
            <button
              className={`flex items-center gap-1 uppercase py-1 border-b-2 transition-all duration-200 whitespace-nowrap cursor-pointer ${
                isCollectionsActive
                  ? 'text-gold border-gold font-bold'
                  : 'text-charcoal border-transparent hover:text-gold hover:border-gold/40'
              }`}
            >
              <span>Collections</span>
              <ChevronDown size={13} className="transition-transform group-hover:rotate-180" />
            </button>
            {isEditsDropdownOpen && (
              <div className="absolute top-full left-0 min-w-[15rem] max-h-96 overflow-y-auto bg-white shadow-luxury rounded-sm border border-luxuryBorder py-2 animate-fadeIn z-50">
                {edits.map((item) => {
                  const active = isCollectionItemActive(item.slug);
                  return (
                    <Link
                      key={item.id || item.slug}
                      to={`/collections/${item.slug}`}
                      className={`flex items-center justify-between px-4 py-2 text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-gold/10 text-gold font-bold border-l-2 border-gold pl-3.5'
                          : 'text-charcoal hover:bg-ivory hover:text-gold border-l-2 border-transparent'
                      }`}
                      onClick={() => setIsEditsDropdownOpen(false)}
                    >
                      <span className="truncate pr-2">{item.name}</span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-gold shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Direct Categories: Rings, Necklace, Earrings, Bracelets */}
          {categories.map((cat) => {
            const active = isCategoryActive(cat.slug);
            return (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className={`py-1 border-b-2 transition-all duration-200 whitespace-nowrap ${
                  active
                    ? 'text-gold border-gold font-bold'
                    : 'text-charcoal border-transparent hover:text-gold hover:border-gold/40'
                }`}
              >
                {cat.name}
              </Link>
            );
          })}

          {/* More Shop Dropdown: Bangles, Nosepin, Chain, Mangalsutra, Brooches */}
          <div
            className="relative py-2 group"
            onMouseEnter={() => setIsShopDropdownOpen(true)}
            onMouseLeave={() => setIsShopDropdownOpen(false)}
          >
            <button
              className={`flex items-center gap-1 uppercase py-1 border-b-2 transition-all duration-200 whitespace-nowrap cursor-pointer ${
                isMoreActive
                  ? 'text-gold border-gold font-bold'
                  : 'text-charcoal border-transparent hover:text-gold hover:border-gold/40'
              }`}
            >
              <span>More</span>
              <ChevronDown size={13} className="transition-transform group-hover:rotate-180" />
            </button>
            {isShopDropdownOpen && (
              <div className="absolute top-full left-0 w-56 bg-white shadow-luxury rounded-sm border border-luxuryBorder py-2 animate-fadeIn z-50">
                {moreCategories.map((item) => {
                  const active = isCategoryActive(item.slug);
                  return (
                    <Link
                      key={item.slug}
                      to={`/category/${item.slug}`}
                      className={`flex items-center justify-between px-4 py-2 text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-gold/10 text-gold font-bold border-l-2 border-gold pl-3.5'
                          : 'text-charcoal hover:bg-ivory hover:text-gold border-l-2 border-transparent'
                      }`}
                      onClick={() => setIsShopDropdownOpen(false)}
                    >
                      <span>{item.name}</span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-gold" />}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-luxuryBorder shadow-lg px-4 sm:px-6 py-5 max-h-[calc(100vh-4rem)] sm:max-h-[calc(100vh-5rem)] overflow-y-auto animate-fadeIn">
          <div className="flex flex-col space-y-4 text-sm font-medium tracking-wider uppercase text-charcoal">
            <Link
              to="/"
              className={`py-2 px-3 rounded transition-colors flex items-center justify-between ${
                isHomeActive
                  ? 'bg-gold/10 text-gold font-bold border-l-2 border-gold pl-2.5'
                  : 'hover:text-gold text-charcoal'
              }`}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span>Home</span>
              {isHomeActive && <span className="w-1.5 h-1.5 rounded-full bg-gold" />}
            </Link>

            <div className="py-1">
              <span className="text-xs text-gold font-bold tracking-widest block mb-2">COLLECTIONS</span>
              <div className="grid grid-cols-2 gap-2 pl-2">
                {edits.map((item) => {
                  const active = isCollectionItemActive(item.slug);
                  return (
                    <Link
                      key={item.id || item.slug}
                      to={`/collections/${item.slug}`}
                      className={`text-xs py-1.5 px-2.5 rounded transition-colors flex items-center justify-between ${
                        active
                          ? 'bg-gold/10 text-gold font-bold border-l-2 border-gold'
                          : 'text-subText hover:text-gold'
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span className="truncate">{item.name}</span>
                      {active && <span className="w-1 h-1 rounded-full bg-gold flex-shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="py-1">
              <span className="text-xs text-gold font-bold tracking-widest block mb-2">CATEGORIES</span>
              <div className="grid grid-cols-2 gap-2 pl-2">
                {[...categories, ...moreCategories].map((cat) => {
                  const active = isCategoryActive(cat.slug);
                  return (
                    <Link
                      key={cat.slug}
                      to={`/category/${cat.slug}`}
                      className={`text-xs py-1.5 px-2.5 rounded transition-colors flex items-center justify-between ${
                        active
                          ? 'bg-gold/10 text-gold font-bold border-l-2 border-gold'
                          : 'text-subText hover:text-gold'
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span className="truncate">{cat.name}</span>
                      {active && <span className="w-1 h-1 rounded-full bg-gold flex-shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-luxuryBorder pt-3 flex flex-col space-y-2">
              <Link
                to={isAuthenticated ? "/admin/dashboard" : "/admin/login"}
                className={`py-2 px-3 rounded transition-colors flex items-center justify-between ${
                  isAdminActive
                    ? 'bg-gold text-white font-bold'
                    : 'hover:text-gold text-gold bg-gold/5'
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <div className="flex items-center gap-1.5">
                  <Shield size={14} />
                  <span>{isAuthenticated ? 'Staff Administration Panel' : 'Staff / Admin Login'}</span>
                </div>
                {isAdminActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </Link>
              {isAuthenticated && (
                <div className="flex items-center gap-2 pt-1">
                  <Link
                    to="/"
                    target="_blank"
                    className="flex-1 py-1.5 px-2.5 text-xs uppercase tracking-wider text-charcoal hover:text-gold border border-luxuryBorder rounded flex items-center justify-center gap-1 font-medium"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <span>View Storefront</span>
                    <ExternalLink size={12} className="text-gold" />
                  </Link>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      logout();
                      navigate('/admin/login');
                    }}
                    className="py-1.5 px-2.5 text-xs uppercase tracking-wider text-subText hover:text-red-700 border border-luxuryBorder rounded flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <LogOut size={12} />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
