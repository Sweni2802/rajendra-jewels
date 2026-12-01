import React, { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { api } from '../services/api';

export default function WhatsAppButton() {
  const [whatsappNum, setWhatsappNum] = useState('919426632055');

  useEffect(() => {
    api.getCompanyInfo().then((info) => {
      if (info.contact_whatsapp) {
        setWhatsappNum(info.contact_whatsapp.replace(/\D/g, ''));
      }
    }).catch(() => {});
  }, []);

  const message = encodeURIComponent("Hello Rajendra Diamond Jewels, I would like to inquire about your fine jewellery collection.");

  return (
    <aside aria-label="Quick WhatsApp support contact" className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center group">
      <div className="hidden sm:block mr-3 bg-white px-3.5 py-1.5 rounded-full shadow-luxury border border-luxuryBorder text-xs text-charcoal font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        Chat with Diamond Concierge
      </div>
      <a
        href={`https://wa.me/${whatsappNum}?text=${message}`}
        target="_blank"
        rel="noopener noreferrer"
        className="w-12 h-12 sm:w-14 sm:h-14 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-full flex items-center justify-center shadow-xl transition-transform duration-300 group-hover:scale-110 focus:outline-none"
        aria-label="Direct WhatsApp Concierge"
      >
        <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7" />
      </a>
    </aside>
  );
}
