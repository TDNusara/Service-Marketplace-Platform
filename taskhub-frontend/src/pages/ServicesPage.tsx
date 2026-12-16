import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { catalogService } from '../services/catalogService';
import { Category, Service } from '../types';
import { formatCurrency } from '../utils/currency';
import { Search, Filter, Clock, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

export const ServicesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Filter states
  const keyword = searchParams.get('keyword') || '';
  const categoryId = searchParams.get('categoryId') ? Number(searchParams.get('categoryId')) : undefined;
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined;
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;
  const page = searchParams.get('page') ? Number(searchParams.get('page')) : 0;
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortDir = searchParams.get('sortDir') || 'desc';

  useEffect(() => {
    catalogService.getCategories(true).then((res) => {
      if (res.success) setCategories(res.data);
    });
  }, []);

  useEffect(() => {
    const fetchServices = async () => {
      setIsLoading(true);
      try {
        const res = await catalogService.getServices({
          keyword,
          categoryId,
          minPrice,
          maxPrice,
          page,
          size: 9,
          sortBy,
          sortDir,
          isActive: true,
        });

        if (res.success) {
          setServices(res.data.content);
          setTotalPages(res.data.totalPages);
          setTotalElements(res.data.totalElements);
        }
      } catch (err) {
        console.error('Failed to load services', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchServices();
  }, [keyword, categoryId, minPrice, maxPrice, page, sortBy, sortDir]);

  const updateParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(searchParams);
    if (value !== undefined && value !== '') {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set('page', '0'); // Reset to first page upon filter change
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Explore Services</h1>
          <p className="text-sm text-gray-600 mt-1">Showing {totalElements} available services</p>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search keywords..."
            defaultValue={keyword}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParam('keyword', e.currentTarget.value);
            }}
            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 p-4 bg-white rounded-2xl border border-gray-200">
        <Filter className="w-4 h-4 text-gray-500" />
        <span className="text-xs font-bold uppercase text-gray-500 mr-2">Filter:</span>

        {/* Category Filter */}
        <select
          value={categoryId || ''}
          onChange={(e) => updateParam('categoryId', e.target.value)}
          className="text-sm bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* Price Inputs */}
        <input
          type="number"
          placeholder="Min Rs"
          defaultValue={minPrice || ''}
          onBlur={(e) => updateParam('minPrice', e.target.value)}
          className="w-24 text-sm bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5"
        />
        <input
          type="number"
          placeholder="Max Rs"
          defaultValue={maxPrice || ''}
          onBlur={(e) => updateParam('maxPrice', e.target.value)}
          className="w-24 text-sm bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5"
        />

        {/* Sort selector */}
        <div className="ml-auto flex items-center gap-2">
          <ArrowUpDown className="w-4 h-4 text-gray-400" />
          <select
            value={`${sortBy}-${sortDir}`}
            onChange={(e) => {
              const [sb, sd] = e.target.value.split('-');
              const next = new URLSearchParams(searchParams);
              next.set('sortBy', sb);
              next.set('sortDir', sd);
              setSearchParams(next);
            }}
            className="text-sm bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none"
          >
            <option value="createdAt-desc">Newest First</option>
            <option value="basePrice-asc">Price: Low to High</option>
            <option value="basePrice-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Service Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-gray-200 rounded-2xl"></div>
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <p className="text-gray-500 text-lg">No services found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <div
              key={service.id}
              className="flex flex-col justify-between p-6 rounded-2xl bg-white border border-gray-200 hover:shadow-lg transition-all"
            >
              <div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-600">
                  {service.categoryName}
                </span>
                <h3 className="font-bold text-gray-900 text-lg mt-3">{service.title}</h3>
                <p className="text-sm text-gray-600 mt-2 line-clamp-3">{service.description}</p>
              </div>

              <div className="pt-6 border-t border-gray-100 flex items-center justify-between mt-4">
                <div>
                  <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{service.deliveryTimeDays} days delivery</span>
                  </div>
                  <span className="text-xl font-bold text-gray-900">{formatCurrency(service.basePrice)}</span>
                </div>
                <Link
                  to={`/customer/orders/create?serviceId=${service.id}`}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
                >
                  Order Service
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 pt-4">
          <button
            disabled={page === 0}
            onClick={() => updateParam('page', String(page - 1))}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-40 hover:bg-gray-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-gray-600 px-3">
            Page {page + 1} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages - 1}
            onClick={() => updateParam('page', String(page + 1))}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-40 hover:bg-gray-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
