import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import { SmartImage, Skeleton } from './ui';
import { formatVND } from '../lib/format';

export default function HotelCard({ hotel, index = 0, query = '' }) {
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="anim-rise group relative flex flex-col bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-card hover:shadow-lift hover:-translate-y-1 transition-[transform,box-shadow] duration-300"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <SmartImage
          src={hotel.thumbnail_url}
          alt={`Ảnh khách sạn ${hotel.name}`}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" aria-hidden="true" />

        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-xs font-semibold text-ink">
          <MapPin className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
          {hotel.city}
        </span>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <h3 className="font-display text-xl font-bold text-ink leading-snug group-hover:text-brand transition-colors">
          <Link
            to={`/hotels/${hotel.id}${query}`}
            className="after:absolute after:inset-0 after:content-[''] focus:outline-none focus-visible:underline"
          >
            {hotel.name}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm text-slate-500 line-clamp-1">{hotel.address}</p>
        {hotel.description && <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">{hotel.description}</p>}

        <div className="mt-auto pt-4 flex items-end justify-between border-t border-slate-100 mt-4">
          <div>
            <span className="block text-xs text-slate-500">Giá mỗi đêm từ</span>
            <span className="text-xl font-bold text-brand tabular-nums">{formatVND(hotel.min_price)}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-gold-700 group-hover:gap-2 transition-all duration-200">
            Xem phòng <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}

export function HotelCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-card">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="p-5 space-y-3">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <div className="pt-4 flex justify-between">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
    </div>
  );
}
