import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogService } from '../services/catalogService';
import { Category, Service } from '../types';
import { formatCurrency } from '../utils/currency';
import { ArrowRight, CheckCircle2, Shield, Star, Zap, Search } from 'lucide-react';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredServices, setFeaturedServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catsRes, servsRes] = await Promise.all([
          catalogService.getCategories(true),
          catalogService.getServices({ size: 6, sortBy: 'createdAt', sortDir: 'desc' }),
        ]);

        if (catsRes.success) setCategories(catsRes.data);
        if (servsRes.success) setFeaturedServices(servsRes.data.content);
      } catch (err) {
        console.error('Failed to load homepage data', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white p-8 sm:p-14 shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5 text-blue-400" />
            Verified Freelance Marketplace
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Connecting Customers with <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">Skilled Service Experts</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            From graphic design and web development to document formatting and academic services. Submit requirements, track progress, review work, and pay securely.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02]"
            >
              <Search className="w-4 h-4" />
              Explore All Services
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-sm transition-all"
            >
              Become a Worker
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-40 -top-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* Trust Badges */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto px-4">
        <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Admin-Approved Workers</h3>
            <p className="text-sm text-gray-600 mt-1">Every worker profile is verified and approved before receiving order assignments.</p>
          </div>
        </div>

        <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Iterative Revisions</h3>
            <p className="text-sm text-gray-600 mt-1">Review submitted deliverables and request specific revisions until satisfied.</p>
          </div>
        </div>

        <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Protected Payments</h3>
            <p className="text-sm text-gray-600 mt-1">Test payments processed through secure sandbox gateway with instant refunds.</p>
          </div>
        </div>
      </section>

      {/* Dynamic Categories */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Browse by Category</h2>
            <p className="text-sm text-gray-600 mt-1">Find the exact service tailored to your requirements</p>
          </div>
          <Link to="/services" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/services?categoryId=${cat.id}`}
              className="p-5 rounded-2xl bg-white border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all group"
            >
              <h3 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{cat.name}</h3>
              <p className="text-xs text-gray-600 mt-2 line-clamp-2">{cat.description || 'Explore available services in this category.'}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Services */}
      <section className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Featured Services</h2>
            <p className="text-sm text-gray-600 mt-1">Popular and top-rated services ready for your order</p>
          </div>
          <Link to="/services" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Explore Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded-2xl"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredServices.map((serv) => (
              <div
                key={serv.id}
                className="flex flex-col justify-between p-6 rounded-2xl bg-white border border-gray-200 hover:shadow-lg transition-all"
              >
                <div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-600">
                    {serv.categoryName}
                  </span>
                  <h3 className="font-bold text-gray-900 text-lg mt-3">{serv.title}</h3>
                  <p className="text-sm text-gray-600 mt-2 line-clamp-3">{serv.description}</p>
                </div>

                <div className="pt-6 border-t border-gray-100 flex items-center justify-between mt-4">
                  <div>
                    <span className="text-xs text-gray-600 block">Starting at</span>
                    <span className="text-xl font-bold text-gray-900">{formatCurrency(serv.basePrice)}</span>
                  </div>
                  <Link
                    to={`/customer/orders/create?serviceId=${serv.id}`}
                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
                  >
                    Order Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
