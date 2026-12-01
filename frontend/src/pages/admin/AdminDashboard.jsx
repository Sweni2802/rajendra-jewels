import React, { useState, useEffect } from 'react';
import {
  Package,
  Layers,
  Sparkles,
  Gem,
  ArrowRight,
  PlusCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import AdminProducts from './AdminProducts';
import AdminEdits from './AdminEdits';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const statsData = await api.getAdminStats();
        setStats(statsData);
      } catch (err) {
        console.error('Failed to load admin stats', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-ivory pb-24 text-charcoal">
      {/* Luxury Navigation Tabs */}
      <nav className="bg-white/95 backdrop-blur-sm border-b border-luxuryBorder sticky top-20 z-30 shadow-xs">
        <div className="w-full px-6 sm:px-10 lg:px-16 2xl:px-24 flex space-x-2 sm:space-x-8 text-xs uppercase tracking-wider font-medium overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-4 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-gold text-gold font-bold bg-gold/5 px-2.5 -mx-2.5 rounded-t-sm'
                : 'border-transparent text-subText hover:text-charcoal hover:border-gold/30'
            }`}
          >
            <Gem size={14} className={activeTab === 'overview' ? 'text-gold' : 'text-subText'} />
            <span>Dashboard Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`py-4 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'products'
                ? 'border-gold text-gold font-bold bg-gold/5 px-2.5 -mx-2.5 rounded-t-sm'
                : 'border-transparent text-subText hover:text-charcoal hover:border-gold/30'
            }`}
          >
            <Package size={14} className={activeTab === 'products' ? 'text-gold' : 'text-subText'} />
            <span>Products</span>
          </button>

          <button
            onClick={() => setActiveTab('edits')}
            className={`py-4 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'edits'
                ? 'border-gold text-gold font-bold bg-gold/5 px-2.5 -mx-2.5 rounded-t-sm'
                : 'border-transparent text-subText hover:text-charcoal hover:border-gold/30'
            }`}
          >
            <Sparkles size={14} className={activeTab === 'edits' ? 'text-gold' : 'text-subText'} />
            <span>Collections ({stats?.total_collections || 6})</span>
          </button>
        </div>
      </nav>

      {/* Main Workspace Content */}
      <main className="w-full px-6 sm:px-10 lg:px-16 2xl:px-24 mt-8">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Top Action Buttons */}
            <div className="flex justify-end items-center gap-3">
              <button
                onClick={() => setActiveTab('products')}
                className="btn-gold px-6 py-2.5 text-xs uppercase tracking-widest font-semibold flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Package size={14} />
                <span>Manage Products</span>
              </button>
              <button
                onClick={() => setActiveTab('edits')}
                className="btn-outline-charcoal bg-white px-5 py-2.5 text-xs uppercase tracking-widest font-medium flex items-center gap-2 hover:border-gold hover:text-gold cursor-pointer shadow-xs"
              >
                <Sparkles size={14} className="text-gold" />
                <span>Collections</span>
              </button>
            </div>

            {/* Quick Metrics Cards (3 Clean Cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {/* Card 1: Total Products */}
              <div
                onClick={() => setActiveTab('products')}
                className="bg-white border border-luxuryBorder p-6 rounded-sm shadow-sm cursor-pointer hover:border-gold hover:shadow-luxury transition-all group"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-subText font-medium">Total Jewellery</p>
                    <h3 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1 group-hover:text-gold transition-colors">
                      {stats?.total_products || 0}
                    </h3>
                  </div>
                  <div className="p-2.5 rounded-full bg-ivory text-gold group-hover:bg-gold group-hover:text-white transition-colors">
                    <Package size={20} />
                  </div>
                </div>
                <p className="text-[11px] text-emerald-700 mt-3 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                  {stats?.active_products || 0} active products
                </p>
              </div>

              {/* Card 2: Categories (9 Categories) */}
              <div
                onClick={() => setActiveTab('products')}
                className="bg-white border border-luxuryBorder p-6 rounded-sm shadow-sm cursor-pointer hover:border-gold hover:shadow-luxury transition-all group"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-subText font-medium">Categories</p>
                    <h3 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1 group-hover:text-gold transition-colors">
                      {stats?.total_categories || 9}
                    </h3>
                  </div>
                  <div className="p-2.5 rounded-full bg-ivory text-gold group-hover:bg-gold group-hover:text-white transition-colors">
                    <Layers size={20} />
                  </div>
                </div>
                <p className="text-[11px] text-subText mt-3 font-light">
                  Rings, Bracelets, Necklace, Earrings, Bangles, etc.
                </p>
              </div>

              {/* Card 3: Collections */}
              <div
                onClick={() => setActiveTab('edits')}
                className="bg-white border border-luxuryBorder p-6 rounded-sm shadow-sm cursor-pointer hover:border-gold hover:shadow-luxury transition-all group"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-subText font-medium">Collections</p>
                    <h3 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1 group-hover:text-gold transition-colors">
                      {stats?.total_collections || 6}
                    </h3>
                  </div>
                  <div className="p-2.5 rounded-full bg-ivory text-gold group-hover:bg-gold group-hover:text-white transition-colors">
                    <Sparkles size={20} />
                  </div>
                </div>
                <p className="text-[11px] text-subText mt-3 font-light">
                  Bridal, Bestseller, Heritage, Gift, Festival, Solitaire
                </p>
              </div>
            </div>

            {/* Atelier Quick Actions */}
            <div className="bg-white border border-luxuryBorder rounded-sm p-6 sm:p-8 space-y-5 shadow-sm">
              <div className="flex items-center gap-2 border-b border-luxuryBorder pb-3">
                <Sparkles size={16} className="text-gold" />
                <h3 className="font-serif text-base text-charcoal font-medium">Atelier Quick Actions</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setActiveTab('products')}
                  className="w-full text-left p-4 rounded-sm border border-luxuryBorder bg-ivory/30 hover:border-gold hover:bg-ivory transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-semibold text-charcoal group-hover:text-gold transition-colors flex items-center gap-2">
                      <PlusCircle size={15} className="text-gold" />
                      <span>Add New Fine Jewellery Creation</span>
                    </p>
                    <p className="text-[11px] text-subText font-light mt-1">
                      Upload custom photography and set 18kt/14kt/9kt variants in Yellow, White, or Rose Gold
                    </p>
                  </div>
                  <ArrowRight size={14} className="text-subText group-hover:text-gold transition-transform group-hover:translate-x-1 shrink-0 ml-2" />
                </button>

                <button
                  onClick={() => setActiveTab('edits')}
                  className="w-full text-left p-4 rounded-sm border border-luxuryBorder bg-ivory/30 hover:border-gold hover:bg-ivory transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-semibold text-charcoal group-hover:text-gold transition-colors flex items-center gap-2">
                      <Sparkles size={15} className="text-gold" />
                      <span>Manage Collections</span>
                    </p>
                    <p className="text-[11px] text-subText font-light mt-1">
                      Configure signature collections, edits, and capsule showcases
                    </p>
                  </div>
                  <ArrowRight size={14} className="text-subText group-hover:text-gold transition-transform group-hover:translate-x-1 shrink-0 ml-2" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS */}
        {activeTab === 'products' && <AdminProducts />}

        {/* TAB 3: COLLECTIONS */}
        {activeTab === 'edits' && <AdminEdits />}
      </main>
    </div>
  );
}
