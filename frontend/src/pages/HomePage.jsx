import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ChevronRight, Phone, Mail, MessageCircle } from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';

const DEFAULT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80';

const checkShouldPlayIntro = () => {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  try {
    const navEntries = performance.getEntriesByType && performance.getEntriesByType('navigation');
    const isReload = navEntries && navEntries[0] && navEntries[0].type === 'reload';
    if (isReload) {
      sessionStorage.removeItem('rdj_hero_intro_seen');
      return true;
    }
  } catch (e) {}

  try {
    if (sessionStorage.getItem('rdj_hero_intro_seen') === 'true') {
      return false;
    }
  } catch (e) {}

  return true;
};

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  // Hero Intro Animation
  const heroRef = useRef(null);
  const logoWrapperRef = useRef(null);
  const [shouldPlayIntro] = useState(checkShouldPlayIntro);
  const [animStep, setAnimStep] = useState(() => (shouldPlayIntro ? 'init' : 'idle'));
  const [offsets, setOffsets] = useState({ dx: 0, dy: 0, scale: 1.35 });

  useLayoutEffect(() => {
    if (!shouldPlayIntro) return;

    const measure = () => {
      if (!heroRef.current || !logoWrapperRef.current) return;
      const heroRect = heroRef.current.getBoundingClientRect();
      const logoRect = logoWrapperRef.current.getBoundingClientRect();
      const isDesktop = window.innerWidth >= 1024;
      const scale = isDesktop ? 1.35 : 1.15;
      const heroCenterX = heroRect.left + heroRect.width / 2;
      const heroCenterY = heroRect.top + heroRect.height / 2;
      const logoCenterX = logoRect.left + logoRect.width / 2;
      const logoCenterY = logoRect.top + logoRect.height / 2;
      setOffsets({
        dx: Math.round(heroCenterX - logoCenterX),
        dy: Math.round(heroCenterY - logoCenterY) - 12,
        scale,
      });
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [shouldPlayIntro]);

  useEffect(() => {
    if (!shouldPlayIntro) return;

    const timers = [];

    // Step 1: Logo Reveal (fade in gently over 0.7s)
    timers.push(setTimeout(() => {
      setAnimStep('reveal');
    }, 40));

    // Step 2: Hold
    timers.push(setTimeout(() => {
      setAnimStep('hold');
    }, 750));

    // Step 3: After 2 seconds, logo smoothly slides down to the right side
    timers.push(setTimeout(() => {
      setAnimStep('shift');
    }, 2000));

    // Step 4: Text appears softly as logo settles
    // 4a. Label fades in
    timers.push(setTimeout(() => {
      setAnimStep('text-label');
    }, 2750));

    // 4b. Heading fades in with gentle upward slide over 1.4s
    timers.push(setTimeout(() => {
      setAnimStep('text-heading');
    }, 3050));

    // 4c. Paragraph fades in (about 0.4s after heading)
    timers.push(setTimeout(() => {
      setAnimStep('text-paragraph');
    }, 3450));

    // 4d. Buttons fade in (about 0.4s after paragraph)
    timers.push(setTimeout(() => {
      setAnimStep('text-buttons');
    }, 3850));

    // Complete sequence
    timers.push(setTimeout(() => {
      setAnimStep('idle');
      try {
        sessionStorage.setItem('rdj_hero_intro_seen', 'true');
      } catch (e) {}
    }, 5000));

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [shouldPlayIntro]);

  const isIntroActive = shouldPlayIntro && animStep !== 'idle';

  const logoAnimatedStyle = (() => {
    if (!isIntroActive) return {};
    if (animStep === 'init') {
      return {
        transform: `translate3d(${offsets.dx}px, ${offsets.dy}px, 0) scale(${offsets.scale * 0.9})`,
        opacity: 0,
        pointerEvents: 'none',
        willChange: 'transform, opacity',
      };
    }
    if (animStep === 'reveal') {
      return {
        transform: `translate3d(${offsets.dx}px, ${offsets.dy}px, 0) scale(${offsets.scale})`,
        opacity: 1,
        transition: 'opacity 0.8s cubic-bezier(0.25, 1, 0.5, 1), transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)',
        pointerEvents: 'none',
        willChange: 'transform, opacity',
      };
    }
    if (animStep === 'hold') {
      return {
        transform: `translate3d(${offsets.dx}px, ${offsets.dy}px, 0) scale(${offsets.scale})`,
        opacity: 1,
        pointerEvents: 'none',
        willChange: 'transform',
      };
    }
    // 'shift' and all subsequent steps: glide to (0,0) and scale 1 over 1.2s
    return {
      transform: 'translate3d(0, 0, 0) scale(1)',
      opacity: 1,
      transition: 'transform 1.2s cubic-bezier(0.65, 0, 0.35, 1)',
      pointerEvents: 'none',
      willChange: 'transform',
    };
  })();

  const isLabelVisible = !isIntroActive || ['text-label', 'text-heading', 'text-paragraph', 'text-buttons'].includes(animStep);
  const isHeadingVisible = !isIntroActive || ['text-heading', 'text-paragraph', 'text-buttons'].includes(animStep);
  const isParagraphVisible = !isIntroActive || ['text-paragraph', 'text-buttons'].includes(animStep);
  const isButtonsVisible = !isIntroActive || ['text-buttons'].includes(animStep);

  const labelStyle = !isIntroActive ? {} : {
    opacity: isLabelVisible ? 1 : 0,
    transition: isLabelVisible ? 'opacity 0.8s ease-out' : 'none',
  };

  const headingStyle = !isIntroActive ? {} : {
    opacity: isHeadingVisible ? 1 : 0,
    transform: isHeadingVisible ? 'translateY(0)' : 'translateY(20px)',
    transition: isHeadingVisible
      ? 'opacity 1.5s cubic-bezier(0.16, 1, 0.3, 1), transform 1.5s cubic-bezier(0.16, 1, 0.3, 1)'
      : 'none',
    willChange: 'transform, opacity',
  };

  const paragraphStyle = !isIntroActive ? {} : {
    opacity: isParagraphVisible ? 1 : 0,
    transform: isParagraphVisible ? 'translateY(0)' : 'translateY(16px)',
    transition: isParagraphVisible
      ? 'opacity 1.0s cubic-bezier(0.16, 1, 0.3, 1), transform 1.0s cubic-bezier(0.16, 1, 0.3, 1)'
      : 'none',
    willChange: 'transform, opacity',
  };

  const buttonsStyle = !isIntroActive ? {} : {
    opacity: isButtonsVisible ? 1 : 0,
    transform: isButtonsVisible ? 'translateY(0)' : 'translateY(16px)',
    transition: isButtonsVisible
      ? 'opacity 1.0s cubic-bezier(0.16, 1, 0.3, 1), transform 1.0s cubic-bezier(0.16, 1, 0.3, 1)'
      : 'none',
    willChange: 'transform, opacity',
  };

  // The 9 requested categories in priority display order
  const requestedCategoriesOrder = [
    'rings',
    'bracelets',
    'necklace',
    'earrings',
    'bangles',
    'nosepin',
    'chain',
    'mangalsutra',
    'brooches',
  ];

  // The 6 requested divisions
  const requestedDivisions = [
    { name: 'Bridal Edit', slug: 'bridal-edit', desc: 'Regal bridal suites crafted for life’s grandest vows.' },
    { name: 'Bestseller', slug: 'bestseller', desc: 'Our most sought-after signature diamond and gold creations.' },
    { name: 'Heritage', slug: 'heritage', desc: 'Timeless Indian royalty meets modern Surat craftsmanship.' },
    { name: 'Gift', slug: 'gift', desc: 'Precious tokens of appreciation and eternal love.' },
    { name: 'Festival', slug: 'festival', desc: 'Auspicious diamond and gold creations for celebrations.' },
    { name: 'Solitaire', slug: 'solitaire', desc: 'Independently certified solitaires of supreme brilliance.' },
  ];

  useEffect(() => {
    async function loadData() {
      try {
        const [cats, cols, best, comp] = await Promise.all([
          api.getCategories().catch(() => []),
          api.getCollections().catch(() => []),
          api.getProducts({ collection: 'bestseller', limit: 8 }).catch(() => ({ items: [] })),
          api.getCompanyInfo().catch(() => null),
        ]);

        if (Array.isArray(cats) && cats.length > 0) {
          const sortedCats = [...cats]
            .filter((c) => c.slug !== 'chain-mangalsutra')
            .sort((a, b) => {
              const idxA = requestedCategoriesOrder.indexOf((a.slug || '').toLowerCase());
              const idxB = requestedCategoriesOrder.indexOf((b.slug || '').toLowerCase());
              return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
            });
          setCategories(sortedCats);
        }

        setCollections(cols.length > 0 ? cols : requestedDivisions);
        setBestsellers(best.items || []);
        setCompany(comp);
      } catch (err) {
        console.error('Failed to load homepage data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
    window.addEventListener('collectionsUpdated', loadData);
    return () => {
      window.removeEventListener('collectionsUpdated', loadData);
    };
  }, []);

  const phoneNum = company?.contact_phone || '+91 9825541274';
  const whatsappNum = (company?.contact_whatsapp || '919426632055').replace(/\D/g, '');
  const emailId = company?.contact_email || 'rajendra.jewels24@gmail.com';

  return (
    <div className="w-full space-y-12 sm:space-y-16 md:space-y-20 lg:space-y-24 pb-16 sm:pb-20">
      
      {/* 1. Hero Section: Split Layout */}
      <section ref={heroRef} className="relative overflow-hidden bg-ivory border-b border-luxuryBorder">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-16 2xl:px-24 py-8 sm:py-14 md:py-18 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-14 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6 text-center lg:text-left">
              <div
                style={labelStyle}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-gold"
              >
                <Sparkles size={14} />
                <span>SURAT ATELIER — FINE JEWELLERY</span>
              </div>

              <h1
                style={headingStyle}
                className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-[40px] xl:text-[50px] 2xl:text-[58px] text-charcoal leading-[1.14] font-normal tracking-tight"
              >
                {(() => {
                  const text = company?.tagline || 'Jewellery That Turns Moments into Memories';
                  if (text === 'Jewellery That Turns Moments into Memories') {
                    return (
                      <>
                        <span className="block lg:whitespace-nowrap">Jewellery That Turns</span>
                        <span className="block lg:whitespace-nowrap">Moments into Memories</span>
                      </>
                    );
                  }
                  const words = text.split(' ');
                  if (words.length >= 4) {
                    const mid = Math.ceil(words.length / 2);
                    return (
                      <>
                        <span className="block lg:whitespace-nowrap">{words.slice(0, mid).join(' ')}</span>
                        <span className="block lg:whitespace-nowrap">{words.slice(mid).join(' ')}</span>
                      </>
                    );
                  }
                  return <span className="block">{text}</span>;
                })()}
              </h1>

              <p
                style={paragraphStyle}
                className="text-sm sm:text-base md:text-lg text-subText max-w-2xl mx-auto lg:mx-0 font-light leading-relaxed"
              >
                Handcrafted diamond and pure gold masterworks from the heart of India's diamond capital. Available in 18kt, 14kt, and 9kt gold in Yellow, White, and Rose hues.
              </p>

              <div
                style={buttonsStyle}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-1 sm:pt-2"
              >
                <Link
                  to="/category/rings"
                  className="w-full sm:w-auto btn-gold px-6 sm:px-8 py-3 sm:py-3.5 text-center text-xs tracking-widest uppercase shadow-luxury hover:shadow-luxury-hover"
                >
                  EXPLORE CATEGORIES
                </Link>
                <a
                  href="#collections"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full sm:w-auto btn-outline-charcoal px-6 sm:px-8 py-3 sm:py-3.5 text-center text-xs tracking-widest uppercase cursor-pointer"
                >
                  VIEW COLLECTIONS
                </a>
              </div>
            </div>

            {/* Right Editorial Hero Image / Brand Logo */}
            <div className="lg:col-span-6 relative flex items-center justify-center">
              <div
                ref={logoWrapperRef}
                className="relative mx-auto w-full aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/3] flex items-center justify-center p-2 sm:p-4"
              >
                <div
                  style={logoAnimatedStyle}
                  className="w-full h-full flex items-center justify-center z-20"
                >
                  <img
                    src="/logo.png"
                    alt="Rajendra Diamond Jewels"
                    className="w-full h-full object-contain filter drop-shadow-sm transition-transform duration-500 hover:scale-105"
                    fetchPriority="high"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Wise Products Grid (All 9 categories) */}
      <section className="w-full px-4 sm:px-6 md:px-10 lg:px-16 2xl:px-24">
        <div className="text-center space-y-2 mb-8 sm:mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-gold font-semibold">SHOP BY CATEGORY</p>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl text-charcoal font-normal">
            Category Wise Products
          </h2>
          <div className="w-16 h-0.5 bg-gold mx-auto" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 2xl:grid-cols-5 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className="group relative aspect-[3/4] bg-beige-light rounded-sm overflow-hidden border border-luxuryBorder/50 shadow-sm hover:shadow-luxury hover:border-gold transition-all duration-300"
            >
              <img
                src={cat.banner_image || DEFAULT_FALLBACK_IMAGE}
                alt={cat.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
                }}
                className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/30 to-transparent transition-opacity group-hover:from-charcoal/95" />
              <div className="absolute bottom-3.5 left-2 right-2 text-center z-10">
                <h3
                  style={{ color: '#FFFFFF' }}
                  className="font-serif text-base sm:text-lg font-medium !text-white group-hover:!text-gold transition-colors truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                >
                  {cat.name}
                </h3>
                <span
                  style={{ color: '#E8D7B8' }}
                  className="text-[11px] sm:text-xs !text-ivory uppercase tracking-wider block mt-0.5 group-hover:!text-gold transition-colors drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                >
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Divide Jewellery Picture By Division (Curated Collections) */}
      <section id="collections" className="bg-beige/40 py-12 sm:py-16 border-y border-luxuryBorder">
        <div className="w-full px-4 sm:px-6 md:px-10 lg:px-16 2xl:px-24">
          <div className="text-center space-y-2 mb-8 sm:mb-10">
            <p className="text-xs uppercase tracking-[0.25em] text-gold font-semibold">COLLECTIONS</p>
            <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">Divide Jewellery By Division</h2>
            <p className="text-xs sm:text-sm text-subText max-w-lg mx-auto">
              Explore our signature capsule edits and thematic jewellery showcases.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-5 sm:gap-6">
            {collections.map((col) => (
              <Link
                key={col.id || col.slug}
                to={`/collections/${col.slug}`}
                className="bg-white border border-luxuryBorder rounded-sm overflow-hidden hover:border-gold hover:shadow-luxury transition-all duration-300 group flex flex-col justify-between"
              >
                {/* Collection Cover Image */}
                <div className="relative aspect-[4/3] bg-ivory overflow-hidden">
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
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/40 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity pointer-events-none" />
                </div>

                {/* Collection Details */}
                <div className="p-4 sm:p-5 text-center flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h3 className="font-serif text-base sm:text-lg text-charcoal group-hover:text-gold font-medium transition-colors">
                      {col.name}
                    </h3>
                    {col.description && (
                      <p className="text-xs text-subText line-clamp-2 leading-relaxed font-light mt-1.5">
                        {col.description}
                      </p>
                    )}
                  </div>
                  <span className="text-xs uppercase tracking-widest text-gold font-semibold pt-2 block group-hover:translate-x-0.5 transition-transform">
                    View Collection →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Curated Bestseller Spotlight */}
      {bestsellers.length > 0 && (
        <section className="w-full px-4 sm:px-6 md:px-10 lg:px-16 2xl:px-24">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 sm:pb-6 border-b border-luxuryBorder mb-6 sm:mb-8 gap-3 sm:gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-gold font-semibold">MOST COVETED</p>
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">Bestseller Division</h2>
            </div>
            <Link
              to="/collections/bestseller"
              className="text-xs uppercase tracking-widest font-semibold text-charcoal hover:text-gold flex items-center gap-1.5 transition-colors"
            >
              <span>View All Bestsellers</span>
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-7">
            {bestsellers.slice(0, 4).map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Direct Contact Channels Strip */}
      <section className="w-full px-4 sm:px-6 md:px-10 lg:px-16 2xl:px-24">
        <div className="bg-ivory border border-luxuryBorder rounded-sm p-6 sm:p-8 md:p-10 text-center space-y-4 sm:space-y-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">ASSISTANCE & DIRECT INQUIRIES</p>
            <h3 className="font-serif text-xl sm:text-2xl md:text-3xl text-charcoal">Get In Touch With Our Ateliers</h3>
            <p className="text-xs text-subText max-w-md mx-auto">
              Contact our diamond masters directly via phone, email, or WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto pt-2">
            <a
              href={`tel:${phoneNum.replace(/\s+/g, '')}`}
              className="bg-white border border-luxuryBorder p-3.5 sm:p-4 rounded-sm flex items-center justify-center gap-3 text-charcoal hover:border-gold hover:text-gold transition-colors"
            >
              <Phone size={18} className="text-gold shrink-0" />
              <div className="text-left text-xs min-w-0">
                <span className="block text-[10px] text-subText uppercase font-semibold">Contact No</span>
                <span className="font-mono font-medium truncate block">{phoneNum}</span>
              </div>
            </a>

            <a
              href={`mailto:${emailId}`}
              className="bg-white border border-luxuryBorder p-3.5 sm:p-4 rounded-sm flex items-center justify-center gap-3 text-charcoal hover:border-gold hover:text-gold transition-colors overflow-hidden"
            >
              <Mail size={18} className="text-gold shrink-0" />
              <div className="text-left text-xs min-w-0 flex-1 truncate">
                <span className="block text-[10px] text-subText uppercase font-semibold">E-mail ID</span>
                <span className="font-medium truncate block">{emailId}</span>
              </div>
            </a>

            <a
              href={`https://wa.me/${whatsappNum}?text=Hello%20Rajendra%20Diamond%20Jewels,%20I%20would%20like%20to%20inquire%20about%20your%20jewellery.`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#25D366] text-white p-3.5 sm:p-4 rounded-sm flex items-center justify-center gap-3 hover:bg-[#20ba5a] transition-colors shadow-sm"
            >
              <MessageCircle size={18} className="shrink-0" />
              <div className="text-left text-xs min-w-0">
                <span className="block text-[10px] uppercase font-semibold text-white/90">WhatsApp No</span>
                <span className="font-mono font-medium truncate block">+{whatsappNum}</span>
              </div>
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
