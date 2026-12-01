import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MessageCircle, MapPin } from 'lucide-react';
import { api } from '../services/api';

const DEFAULT_CATEGORIES = [
  { name: 'Rings', slug: 'rings' },
  { name: 'Bracelets', slug: 'bracelets' },
  { name: 'Necklace', slug: 'necklace' },
  { name: 'Earrings', slug: 'earrings' },
  { name: 'Bangles', slug: 'bangles' },
  { name: 'Nosepin', slug: 'nosepin' },
  { name: 'Chain', slug: 'chain' },
  { name: 'Mangalsutra', slug: 'mangalsutra' },
  { name: 'Brooches', slug: 'brooches' },
];

const DEFAULT_DIVISIONS = [
  { name: 'Bridal Edit', slug: 'bridal-edit' },
  { name: 'Bestseller', slug: 'bestseller' },
  { name: 'Heritage', slug: 'heritage' },
  { name: 'Gift', slug: 'gift' },
  { name: 'Festival', slug: 'festival' },
  { name: 'Solitaire', slug: 'solitaire' },
];

const InstagramIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

const FacebookIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
  </svg>
);

export default function Footer() {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [divisions, setDivisions] = useState(DEFAULT_DIVISIONS);
  const [company, setCompany] = useState({
    brand_name: 'Rajendra Diamond Jewels',
    about_text:
      'Born in Surat, the world’s diamond hub, Rajendra Diamond Jewels represents a legacy of unyielding perfection and artisanal mastery. Every diamond is handpicked for exceptional brilliance, and every setting is handcrafted in 100% pure gold to turn precious moments into eternal heirlooms.',
    contact_phone: '+91 9825541274',
    contact_whatsapp: '+91 9426632055',
    contact_email: 'rajendra.jewels24@gmail.com',
    address: '1st floor opp Devkrupa Building, mahidharpura 395003, Surat',
    social_links: {
      instagram: 'https://www.instagram.com/rajendra_jewels?knvt=MTU5MzE1NGVqbnYzdw==',
      facebook: 'https://www.facebook.com/share/1FkoRuRPej/',
    },
  });

  const loadCategories = () => {
    api.getCategories().then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        const filtered = data.filter((c) => c.slug !== 'chain-mangalsutra');
        if (filtered.length > 0) {
          setCategories(filtered);
        }
      }
    }).catch(() => {});
  };

  const loadDivisions = () => {
    api.getCollections().then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        setDivisions(data);
      }
    }).catch(() => {});
  };

  useEffect(() => {
    api.getCompanyInfo().then((info) => {
      if (info) {
        setCompany((prev) => ({
          ...prev,
          ...info,
          social_links: info.social_links || prev.social_links,
        }));
      }
    }).catch(() => {});

    loadCategories();
    loadDivisions();

    const handleCategoriesUpdated = () => {
      loadCategories();
    };

    const handleCollectionsUpdated = () => {
      loadDivisions();
    };

    window.addEventListener('categoriesUpdated', handleCategoriesUpdated);
    window.addEventListener('collectionsUpdated', handleCollectionsUpdated);
    return () => {
      window.removeEventListener('categoriesUpdated', handleCategoriesUpdated);
      window.removeEventListener('collectionsUpdated', handleCollectionsUpdated);
    };
  }, []);

  const phoneClean = company.contact_phone?.replace(/\s+/g, '') || '+919825541274';
  const whatsappClean = company.contact_whatsapp?.replace(/\D/g, '') || '919426632055';

  return (
    <footer className="bg-charcoal text-ivory border-t border-charcoal-light pt-12 sm:pt-14 pb-8 sm:pb-10">
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-16 2xl:px-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 pb-12 border-b border-charcoal-light/70">
          
          {/* Col 1: Brand & Bio (4 cols) */}
          <div className="lg:col-span-4 xl:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-block p-2 bg-white/95 rounded-sm shadow-sm hover:opacity-95 transition-opacity"
              title="Rajendra Diamond Jewels"
            >
              <img
                src="/logo.png"
                alt="Rajendra Diamond Jewels"
                className="h-12 w-auto object-contain"
                loading="lazy"
              />
            </Link>

            <p className="text-xs text-ivory/70 leading-relaxed font-light max-w-sm">
              {company.about_text}
            </p>

            {/* Social Channels */}
            {(company.social_links?.instagram || company.social_links?.facebook) && (
              <div className="flex items-center space-x-3 pt-1">
                {company.social_links?.instagram && (
                  <a
                    href={company.social_links.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-ivory/80 hover:text-gold hover:border-gold hover:bg-gold/10 transition-colors"
                    aria-label="Instagram"
                  >
                    <InstagramIcon size={15} />
                  </a>
                )}
                {company.social_links?.facebook && (
                  <a
                    href={company.social_links.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-ivory/80 hover:text-gold hover:border-gold hover:bg-gold/10 transition-colors"
                    aria-label="Facebook"
                  >
                    <FacebookIcon size={15} />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Col 2: Categories (Single Column, 2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-gold font-semibold">CATEGORIES</h4>
            <ul className="space-y-2 text-xs text-ivory/70 font-light">
              {categories.map((cat) => (
                <li key={cat.id || cat.slug}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="hover:text-gold transition-colors inline-block py-0.5"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Divisions (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-gold font-semibold">DIVISIONS</h4>
            <ul className="space-y-2 text-xs text-ivory/70 font-light">
              {divisions.map((div) => (
                <li key={div.id || div.slug}>
                  <Link
                    to={`/collections/${div.slug}`}
                    className="hover:text-gold transition-colors inline-block py-0.5"
                  >
                    {div.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Contact Us (4 cols) */}
          <div className="lg:col-span-4 xl:col-span-4 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-gold font-semibold">CONTACT US</h4>
            <div className="space-y-3.5 text-xs text-ivory/70 font-light">
              <div>
                <span className="block text-[10px] text-ivory/50 uppercase tracking-wider font-medium mb-0.5">
                  Contact No:
                </span>
                <a
                  href={`tel:${phoneClean}`}
                  className="flex items-center gap-2 text-ivory/90 hover:text-gold transition-colors font-mono"
                >
                  <Phone size={13} className="text-gold shrink-0" />
                  <span>{company.contact_phone}</span>
                </a>
              </div>

              <div>
                <span className="block text-[10px] text-ivory/50 uppercase tracking-wider font-medium mb-0.5">
                  WhatsApp No:
                </span>
                <a
                  href={`https://wa.me/${whatsappClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-ivory/90 hover:text-gold transition-colors font-mono"
                >
                  <MessageCircle size={13} className="text-[#25D366] shrink-0" />
                  <span>+{whatsappClean}</span>
                </a>
              </div>

              <div>
                <span className="block text-[10px] text-ivory/50 uppercase tracking-wider font-medium mb-0.5">
                  E-mail ID:
                </span>
                <a
                  href={`mailto:${company.contact_email}`}
                  className="flex items-center gap-2 text-ivory/90 hover:text-gold transition-colors break-all"
                >
                  <Mail size={13} className="text-gold shrink-0" />
                  <span>{company.contact_email}</span>
                </a>
              </div>

              <div>
                <span className="block text-[10px] text-ivory/50 uppercase tracking-wider font-medium mb-0.5">
                  Showroom:
                </span>
                <div className="flex items-start gap-2 text-[11px] text-ivory/70 leading-relaxed">
                  <MapPin size={13} className="text-gold shrink-0 mt-0.5" />
                  <span>{company.address}</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Centered copyright */}
        <div className="pt-8 text-center text-xs text-ivory/50 font-light">
          <p>© 2026 Rajendra Diamond Jewels. All rights reserved. Surat, Gujarat, India.</p>
        </div>
      </div>
    </footer>
  );
}
