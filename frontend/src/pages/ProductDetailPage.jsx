import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  MessageCircle,
  ZoomIn,
  Play,
  Maximize2,
} from 'lucide-react';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';
import ImageZoomModal from '../components/ImageZoomModal';
import { getMetalColourMeta, isVideoUrl } from './admin/AdminProductEdit';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [company, setCompany] = useState(null);
  const [selectedPurity, setSelectedPurity] = useState('18kt');
  const [selectedColour, setSelectedColour] = useState('Yellow Gold');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [metalColoursMap, setMetalColoursMap] = useState({});

  useEffect(() => {
    api.getMetalColours()
      .then((items) => {
        if (Array.isArray(items)) {
          const map = {};
          items.forEach((c) => {
            if (c.name) {
              map[c.name.toLowerCase()] = c.color_code || c.hex_code;
            }
          });
          setMetalColoursMap(map);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const [prod, comp] = await Promise.all([
          api.getProductBySlug(slug),
          api.getCompanyInfo().catch(() => null),
        ]);
        setProduct(prod);
        setCompany(comp);

        if (prod.variants && prod.variants.length > 0) {
          const firstVariant = prod.variants[0];
          setSelectedPurity(firstVariant.purity);
          setSelectedColour(firstVariant.metal_colour);
        }

        if (prod.category?.slug) {
          const related = await api.getProducts({ category: prod.category.slug, limit: 4 });
          setRelatedProducts((related.items || []).filter((p) => p.id !== prod.id));
        }
      } catch (err) {
        console.error('Product detail error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <div className="w-12 h-12 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="font-serif text-lg text-charcoal">Loading Jewellery Creation...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="font-serif text-2xl text-charcoal">Design Not Found</h2>
        <p className="text-sm text-subText">The requested jewellery piece could not be located.</p>
        <Link to="/" className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest inline-block">
          Return Home
        </Link>
      </div>
    );
  }

  const formatPurity = (val) => {
    if (!val) return '';
    const str = String(val).trim().toUpperCase();
    return str.endsWith('KT') ? str : `${str}KT`;
  };

  const availablePurities = Array.from(
    new Set((product.variants || []).map((v) => v.purity))
  ).sort((a, b) => (parseInt(a) || 0) - (parseInt(b) || 0));

  const puritiesToDisplay = availablePurities.length > 0 ? availablePurities : ['18kt', '14kt', '9kt'];

  const coloursForCurrentPurity = Array.from(
    new Set(
      (product.variants || [])
        .filter((v) => v.purity.toLowerCase() === selectedPurity.toLowerCase())
        .map((v) => v.metal_colour)
    )
  );

  const rawColours = coloursForCurrentPurity.length > 0
    ? coloursForCurrentPurity
    : ['Yellow Gold', 'White Gold', 'Rose Gold'];

  const getSwatchForLabel = (label) => {
    if (!label) return '#E5C158';
    const key = label.toLowerCase();
    if (metalColoursMap[key]) return metalColoursMap[key];
    return getMetalColourMeta(label).hex || '#E5C158';
  };

  const availableColours = rawColours.map((label) => ({
    label,
    swatch: getSwatchForLabel(label),
  }));

  const handlePurityChange = (newPurity) => {
    setSelectedPurity(newPurity);
    setActiveImageIndex(0);
    const validColours = (product.variants || [])
      .filter((v) => v.purity.toLowerCase() === newPurity.toLowerCase())
      .map((v) => v.metal_colour);
    if (
      validColours.length > 0 &&
      !validColours.some((c) => c.toLowerCase() === selectedColour.toLowerCase())
    ) {
      setSelectedColour(validColours[0]);
    }
  };

  const handleColourChange = (newColour) => {
    setSelectedColour(newColour);
    setActiveImageIndex(0);
  };

  const matchedVariant =
    (product.variants || []).find(
      (v) =>
        v.purity.toLowerCase() === selectedPurity.toLowerCase() &&
        v.metal_colour.toLowerCase() === selectedColour.toLowerCase()
    ) ||
    (product.variants || []).find(
      (v) => v.purity.toLowerCase() === selectedPurity.toLowerCase()
    ) ||
    (product.variants || []).find(
      (v) => v.metal_colour.toLowerCase() === selectedColour.toLowerCase()
    ) ||
    (product.variants || [])[0];

  // Options wise picture listing
  const variantImages = (() => {
    if (matchedVariant?.images && matchedVariant.images.length > 0) {
      const sorted = [...matchedVariant.images].sort(
        (a, b) => (a.sort_order || 0) - (b.sort_order || 0)
      );
      const urls = sorted.map((img) => img.image_url).filter(Boolean);
      if (urls.length > 0) return urls;
    }
    const allImages = [];
    (product.variants || []).forEach((v) => {
      if (v.images && v.images.length > 0) {
        allImages.push(...v.images);
      }
    });
    allImages.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const fallbackUrls = allImages.map((img) => img.image_url).filter(Boolean);
    if (fallbackUrls.length > 0) return fallbackUrls;

    return ['https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80'];
  })();

  const phoneNum = company?.contact_phone || '+91 9825541274';
  const whatsappNum = (company?.contact_whatsapp || '919426632055').replace(/\D/g, '');
  const emailId = company?.contact_email || 'rajendra.jewels24@gmail.com';

  const whatsappMessage = encodeURIComponent(
    `Hello Rajendra Diamond Jewels, I am interested in:\n\n*${product.name}*\nSKU: ${matchedVariant?.sku || 'RDJ'}\nPurity: ${formatPurity(selectedPurity)}\nMetal Colour: ${selectedColour}\n\nPlease provide more details on availability and custom orders.`
  );

  return (
    <div className="pb-24">
      {/* Breadcrumb */}
      <div className="w-full px-4 sm:px-8 lg:px-12 py-4 border-b border-luxuryBorder/60 bg-ivory/50">
        <nav className="text-xs uppercase tracking-widest text-subText flex items-center space-x-2">
          <Link to="/" className="hover:text-gold">Home</Link>
          <span>/</span>
          {product.category && (
            <>
              <Link to={`/category/${product.category.slug}`} className="hover:text-gold">
                {product.category.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-charcoal font-medium truncate max-w-xs">{product.name}</span>
        </nav>
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-12 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-14 items-start">
          
          {/* Options Wise Picture Listing (Gallery) — Prominent Size & Clickable */}
          <div className="lg:col-span-7 xl:col-span-7 flex flex-col items-center space-y-4">
            {/* Main Stage Media (Photo Zoom or Video Player) */}
            {(() => {
              const currentMedia = variantImages[activeImageIndex] || variantImages[0];
              const isCurrentVideo = isVideoUrl(currentMedia);

              return (
                <div
                  className="relative aspect-square w-full max-w-[620px] sm:max-w-[660px] xl:max-w-[700px] bg-neutral-950 border border-luxuryBorder rounded-sm overflow-hidden shadow-luxury group/stage flex items-center justify-center"
                >
                  {isCurrentVideo ? (
                    <video
                      key={currentMedia}
                      src={currentMedia}
                      controls
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-contain p-2 sm:p-3"
                    />
                  ) : (
                    <img
                      src={currentMedia}
                      alt={`${product.name} in ${formatPurity(selectedPurity)} ${selectedColour}`}
                      className="w-full h-full object-contain p-2 sm:p-3 transition-transform duration-300 group-hover/stage:scale-105 cursor-zoom-in"
                      fetchPriority="high"
                      onClick={() => setIsLightboxOpen(true)}
                    />
                  )}

                  {/* Division Pill */}
                  {product.collections?.length > 0 && (
                    <div className="absolute top-3.5 left-3.5 bg-charcoal/90 text-white text-[10px] uppercase tracking-widest px-3 py-1 font-semibold z-10 shadow-sm pointer-events-none">
                      {product.collections[0].name}
                    </div>
                  )}

                  {/* Fullscreen / Zoom Pill */}
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    className="absolute bottom-3.5 right-3.5 bg-charcoal/85 hover:bg-gold text-white text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md backdrop-blur-xs transition-colors z-10 cursor-pointer"
                    title={isCurrentVideo ? "Open fullscreen video player" : "Zoom photo"}
                  >
                    {isCurrentVideo ? <Maximize2 size={13} /> : <ZoomIn size={13} />}
                    <span>{isCurrentVideo ? "Fullscreen" : "Zoom"}</span>
                  </button>

                  {/* Arrow navigation if multiple media items */}
                  {variantImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex((prev) => (prev - 1 + variantImages.length) % variantImages.length);
                        }}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-charcoal hover:text-gold shadow-md flex items-center justify-center transition-all border border-luxuryBorder cursor-pointer z-10"
                        aria-label="Previous media"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIndex((prev) => (prev + 1) % variantImages.length);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-charcoal hover:text-gold shadow-md flex items-center justify-center transition-all border border-luxuryBorder cursor-pointer z-10"
                        aria-label="Next media"
                      >
                        <ChevronRight size={18} />
                      </button>

                      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 bg-charcoal/80 text-white text-[10px] font-mono px-3 py-0.5 rounded-full z-10">
                        {activeImageIndex + 1} / {variantImages.length}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Thumbnail Strip */}
            {variantImages.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto max-w-[620px] sm:max-w-[660px] xl:max-w-[700px] w-full pb-1 justify-start sm:justify-center">
                {variantImages.map((mediaUrl, idx) => {
                  const isThumbVid = isVideoUrl(mediaUrl);
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 border-2 rounded-sm overflow-hidden transition-all cursor-pointer bg-neutral-950 ${
                        activeImageIndex === idx
                          ? 'border-gold shadow-sm scale-105'
                          : 'border-luxuryBorder opacity-70 hover:opacity-100 hover:border-gold/60'
                      }`}
                      title={isThumbVid ? "Show video" : "Show photo"}
                    >
                      {isThumbVid ? (
                        <div className="relative w-full h-full flex items-center justify-center bg-black">
                          <video src={mediaUrl} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Play size={14} className="text-white fill-white" />
                          </div>
                        </div>
                      ) : (
                        <img src={mediaUrl} alt="" className="w-full h-full object-contain p-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Options & Direct Inquiry */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-6">
            <div className="border-b border-luxuryBorder pb-5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.2em] text-gold font-semibold">
                  HAUTE JOAILLERIE
                </span>
                <span className="text-luxuryBorder">•</span>
                <span className="text-[10px] font-mono text-subText">SKU: {matchedVariant?.sku || 'RDJ'}</span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl text-charcoal font-normal">
                {product.name}
              </h1>
            </div>

            {/* Product Options: Purity (18kt, 14kt, 9kt) */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="uppercase font-semibold tracking-wider text-charcoal">
                  Purity Option: <span className="text-gold font-bold">{formatPurity(selectedPurity)}</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {puritiesToDisplay.map((p) => {
                  const active = selectedPurity.toLowerCase() === p.toLowerCase();
                  return (
                    <button
                      key={p}
                      onClick={() => handlePurityChange(p)}
                      className={`py-2.5 px-3 border text-xs tracking-wider uppercase rounded-sm transition-all text-center cursor-pointer ${
                        active
                          ? 'bg-charcoal text-white border-charcoal font-bold shadow-sm'
                          : 'bg-white border-luxuryBorder text-charcoal hover:border-gold'
                      }`}
                    >
                      {formatPurity(p)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Product Options: Metal Colour (Yellow Gold, White Gold, Rose Gold) */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="uppercase font-semibold tracking-wider text-charcoal">
                  Metal Colour Option: <span className="text-gold font-bold">{selectedColour}</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {availableColours.map((c) => {
                  const active = selectedColour.toLowerCase() === c.label.toLowerCase();
                  return (
                    <button
                      key={c.label}
                      onClick={() => handleColourChange(c.label)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-2 border rounded-sm transition-all text-xs cursor-pointer ${
                        active
                          ? 'border-gold bg-ivory/60 font-bold shadow-xs'
                          : 'border-luxuryBorder hover:border-gold/50 bg-white text-charcoal'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-gray-300 shadow-inner shrink-0"
                        style={{ backgroundColor: c.swatch }}
                      />
                      <span className="truncate">{c.label.replace(' Gold', '')}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Inquiry Options (WhatsApp, Phone, Email) */}
            <div className="space-y-3 pt-3 border-t border-luxuryBorder">
              <a
                href={`https://wa.me/${whatsappNum}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#25D366] hover:bg-[#20ba5a] text-white py-3.5 px-4 rounded-sm flex items-center justify-center gap-2.5 uppercase tracking-widest text-xs font-semibold shadow-md transition-all group"
              >
                <MessageCircle size={18} className="group-hover:scale-110 transition-transform" />
                <span>Inquire on WhatsApp</span>
              </a>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={`tel:${phoneNum.replace(/\s+/g, '')}`}
                  className="btn-outline-charcoal py-3 px-3 rounded-sm flex items-center justify-center gap-2 text-xs uppercase tracking-wider font-semibold"
                >
                  <Phone size={14} className="text-gold" />
                  <span>Call Us</span>
                </a>

                <a
                  href={`mailto:${emailId}?subject=Inquiry%20about%20${encodeURIComponent(product.name)}`}
                  className="btn-outline-charcoal py-3 px-3 rounded-sm flex items-center justify-center gap-2 text-xs uppercase tracking-wider font-semibold truncate"
                >
                  <Mail size={14} className="text-gold" />
                  <span>Email Us</span>
                </a>
              </div>
            </div>

            {/* Product Narrative & Specifications Accordions */}
            <div className="divide-y divide-luxuryBorder border-b border-luxuryBorder text-xs">
              <div className="py-3">
                <h4 className="font-semibold uppercase tracking-wider text-charcoal mb-2">
                  Description & Captions
                </h4>
                <p className="text-subText leading-relaxed">
                  {product.description || 'Artisanal jewellery handcrafted with precision cut diamonds and pure gold in Surat.'}
                </p>
              </div>

              <div className="py-3 space-y-1">
                <h4 className="font-semibold uppercase tracking-wider text-charcoal mb-2">
                  Specifications
                </h4>
                <div className="grid grid-cols-2 gap-2 text-subText">
                  <span>Selected Purity:</span>
                  <span className="text-charcoal font-medium">{formatPurity(selectedPurity)}</span>
                  <span>Metal Tone:</span>
                  <span className="text-charcoal font-medium">{selectedColour}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Pairings */}
        {relatedProducts.length > 0 && (
          <div className="mt-20 pt-10 border-t border-luxuryBorder">
            <div className="text-center space-y-2 mb-8">
              <p className="text-xs uppercase tracking-[0.25em] text-gold font-semibold">EXPLORE MORE</p>
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">Related Creations</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky WhatsApp Inquiry Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-luxuryBorder px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
        <div className="truncate">
          <p className="text-xs font-serif text-charcoal font-medium truncate max-w-[150px]">
            {product.name}
          </p>
          <p className="text-[11px] text-subText uppercase tracking-wider">{formatPurity(selectedPurity)} • {selectedColour}</p>
        </div>
        <a
          href={`https://wa.me/${whatsappNum}?text=${whatsappMessage}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#25D366] text-white px-5 py-2.5 text-xs uppercase tracking-widest font-semibold flex items-center gap-1.5 rounded-sm shadow-md"
        >
          <MessageCircle size={15} />
          <span>Inquire</span>
        </a>
      </div>

      {/* Lightbox / Zoom Modal (Only the image, with zoom in, zoom out, pan, and navigation) */}
      <ImageZoomModal
        isOpen={isLightboxOpen}
        images={variantImages}
        initialIndex={activeImageIndex}
        onClose={() => setIsLightboxOpen(false)}
        productTitle={product.name}
        productSubtitle={`${formatPurity(selectedPurity)} • ${selectedColour}`}
      />
    </div>
  );
}
