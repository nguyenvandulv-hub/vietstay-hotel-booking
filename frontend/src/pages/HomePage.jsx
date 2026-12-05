import React, { useRef, useState } from 'react';
import {
  Search,
  MapPin,
  CalendarDays,
  SlidersHorizontal,
  Zap,
  QrCode,
  ShieldCheck,
  Star,
  X,
  BedDouble,
  ArrowUpDown,
  SearchX,
} from 'lucide-react';
import { Button, Pagination, EmptyState, SelectField, TextField, SmartImage, useDebounce, cx } from '../components/ui';
import HotelCard, { HotelCardSkeleton } from '../components/HotelCard';
import { useApiList } from '../hooks';
import { toISODate, addDays, formatVND } from '../lib/format';

const CITIES = [
  { name: 'Hồ Chí Minh', tag: 'Sôi động', img: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800&q=75' },
  { name: 'Hà Nội', tag: 'Cổ kính', img: 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?w=800&q=75' },
  { name: 'Đà Nẵng', tag: 'Biển xanh', img: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=75' },
  { name: 'Đà Lạt', tag: 'Mộng mơ', img: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&q=75' },
  { name: 'Nha Trang', tag: 'Nghỉ dưỡng', img: 'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800&q=75' },
  { name: 'Phú Quốc', tag: 'Đảo ngọc', img: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800&q=75' },
];

const SORTS = [
  { v: 'created_at-desc', l: 'Mới nhất' },
  { v: 'min_price-asc', l: 'Giá thấp → cao' },
  { v: 'min_price-desc', l: 'Giá cao → thấp' },
  { v: 'name-asc', l: 'Tên A → Z' },
];

const FEATURES = [
  { icon: Zap, title: 'Đặt phòng 30 giây', desc: 'Chỉ cần họ tên và số điện thoại, không bắt buộc tạo tài khoản.' },
  { icon: QrCode, title: 'Thanh toán VietQR', desc: 'Quét mã bằng app ngân hàng, đơn được xác nhận ngay lập tức.' },
  { icon: ShieldCheck, title: 'Thông tin minh bạch', desc: 'Giá, loại giường, hướng phòng và tiện nghi hiển thị rõ ràng.' },
];

export default function HomePage() {
  const today = toISODate(new Date());
  const [dates, setDates] = useState({ checkIn: today, checkOut: toISODate(addDays(new Date(), 1)) });
  const [heroCity, setHeroCity] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    city: '',
    minPrice: '',
    maxPrice: '',
    roomType: '',
    sort: 'created_at-desc',
    page: 1,
  });
  const [showFilters, setShowFilters] = useState(false);
  const resultsRef = useRef(null);

  const search = useDebounce(filters.search);
  const roomType = useDebounce(filters.roomType);
  const minPrice = useDebounce(filters.minPrice);
  const maxPrice = useDebounce(filters.maxPrice);
  const [sortBy, order] = filters.sort.split('-');

  const { data: hotels, pagination, loading, error } = useApiList('/hotels', {
    page: filters.page,
    limit: 9,
    search,
    city: filters.city,
    roomType,
    minPrice,
    maxPrice,
    sortBy,
    order,
  });

  const update = (k, v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));
  const scrollToResults = () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const submitHero = (e) => {
    e.preventDefault();
    update('city', heroCity);
    scrollToResults();
  };

  const pickCity = (name) => {
    setHeroCity(name);
    update('city', name);
    scrollToResults();
  };

  const setCheckIn = (v) => {
    setDates((d) => ({
      checkIn: v,
      checkOut: d.checkOut <= v ? toISODate(addDays(new Date(v), 1)) : d.checkOut,
    }));
  };

  const chips = [
    filters.city && { k: 'city', label: filters.city },
    filters.search && { k: 'search', label: `"${filters.search}"` },
    filters.roomType && { k: 'roomType', label: `Phòng: ${filters.roomType}` },
    filters.minPrice && { k: 'minPrice', label: `Từ ${formatVND(filters.minPrice)}` },
    filters.maxPrice && { k: 'maxPrice', label: `Đến ${formatVND(filters.maxPrice)}` },
  ].filter(Boolean);

  const clearAll = () => {
    setHeroCity('');
    setFilters((f) => ({ ...f, search: '', city: '', minPrice: '', maxPrice: '', roomType: '', page: 1 }));
  };

  const query = `?checkIn=${dates.checkIn}&checkOut=${dates.checkOut}`;

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="relative isolate overflow-hidden">
        <SmartImage
          src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1920&q=80"
          alt=""
          loading="eager"
          fetchpriority="high"
          className="absolute inset-0 -z-10 w-full h-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-900/90 via-brand-900/70 to-brand-800/50" aria-hidden="true" />

        <div className="max-w-7xl mx-auto px-4 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <div className="max-w-2xl anim-rise">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 ring-1 ring-white/25 backdrop-blur text-gold-100 text-xs font-semibold uppercase tracking-wider">
              <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Khách sạn & resort chọn lọc
            </span>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1]">
              Kỳ nghỉ trọn vẹn
              <br className="hidden sm:block" /> bắt đầu từ <em className="text-gold-200 not-italic sm:italic">đây</em>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
              Tìm và đặt phòng trong vài giây. Thanh toán VietQR tức thì, nhận xác nhận ngay trên màn hình.
            </p>
          </div>

          <form
            onSubmit={submitHero}
            className="mt-10 anim-rise [animation-delay:120ms] bg-white rounded-2xl shadow-lift ring-1 ring-white/40 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] gap-4 items-end"
          >
            <SelectField label="Điểm đến" icon={MapPin} value={heroCity} onChange={(e) => setHeroCity(e.target.value)}>
              <option value="">Tất cả thành phố</option>
              {CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </SelectField>
            <TextField label="Nhận phòng" type="date" icon={CalendarDays} min={today} value={dates.checkIn} onChange={(e) => setCheckIn(e.target.value)} />
            <TextField
              label="Trả phòng"
              type="date"
              icon={CalendarDays}
              min={toISODate(addDays(new Date(dates.checkIn), 1))}
              value={dates.checkOut}
              onChange={(e) => setDates((d) => ({ ...d, checkOut: e.target.value }))}
            />
            <Button type="submit" variant="accent" className="px-8 sm:col-span-2 lg:col-span-1">
              <Search className="w-[18px] h-[18px]" aria-hidden="true" /> Tìm phòng
            </Button>
          </form>

          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm font-medium text-slate-200">
            {FEATURES.map((f) => (
              <li key={f.title} className="inline-flex items-center gap-2">
                <f.icon className="w-4 h-4 text-gold-200" aria-hidden="true" /> {f.title}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Destinations ---------- */}
      <section className="max-w-7xl mx-auto px-4 pt-16" aria-labelledby="dest-title">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">Điểm đến</p>
            <h2 id="dest-title" className="mt-1 font-display text-3xl font-bold text-ink">
              Khám phá Việt Nam
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {CITIES.map((c, i) => (
            <button
              key={c.name}
              type="button"
              onClick={() => pickCity(c.name)}
              style={{ animationDelay: `${i * 60}ms` }}
              aria-pressed={filters.city === c.name}
              className={cx(
                'anim-rise group relative aspect-[3/4] rounded-2xl overflow-hidden text-left cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200',
                filters.city === c.name && 'ring-4 ring-gold-500'
              )}
            >
              <SmartImage src={c.img} alt={c.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" aria-hidden="true" />
              <span className="absolute bottom-0 inset-x-0 p-4">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-gold-200">{c.tag}</span>
                <span className="block font-display text-lg font-bold text-white">{c.name}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ---------- Results ---------- */}
      <section ref={resultsRef} className="max-w-7xl mx-auto px-4 pt-16 scroll-mt-20" aria-labelledby="results-title">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">Kết quả</p>
            <h2 id="results-title" className="mt-1 font-display text-3xl font-bold text-ink">
              {filters.city ? `Khách sạn tại ${filters.city}` : 'Tất cả khách sạn'}
            </h2>
            <p className="mt-1 text-sm text-slate-500" aria-live="polite">
              {loading ? 'Đang tìm kiếm…' : `${pagination.total ?? hotels.length} chỗ nghỉ phù hợp`}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 lg:w-auto">
            <TextField
              icon={Search}
              aria-label="Tìm theo tên hoặc địa chỉ"
              placeholder="Tên khách sạn, địa chỉ…"
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              className="sm:w-72"
            />
            <SelectField icon={ArrowUpDown} aria-label="Sắp xếp" value={filters.sort} onChange={(e) => update('sort', e.target.value)} className="sm:w-56">
              {SORTS.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.l}
                </option>
              ))}
            </SelectField>
            <Button variant={showFilters ? 'subtle' : 'outline'} onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" /> Bộ lọc
              {chips.length > 0 && (
                <span className="ml-0.5 min-w-5 h-5 px-1.5 rounded-full bg-brand text-white text-[11px] font-bold inline-flex items-center justify-center">
                  {chips.length}
                </span>
              )}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="anim-pop mb-5 p-5 bg-white rounded-2xl border border-slate-200/80 shadow-card grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SelectField label="Thành phố" icon={MapPin} value={filters.city} onChange={(e) => { setHeroCity(e.target.value); update('city', e.target.value); }}>
              <option value="">Tất cả</option>
              {CITIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </SelectField>
            <TextField label="Loại phòng" icon={BedDouble} placeholder="Deluxe, Suite, Villa…" value={filters.roomType} onChange={(e) => update('roomType', e.target.value)} />
            <TextField label="Giá từ (VNĐ/đêm)" type="number" min="0" step="100000" inputMode="numeric" placeholder="500000" value={filters.minPrice} onChange={(e) => update('minPrice', e.target.value)} />
            <TextField label="Giá đến (VNĐ/đêm)" type="number" min="0" step="100000" inputMode="numeric" placeholder="3000000" value={filters.maxPrice} onChange={(e) => update('maxPrice', e.target.value)} />
          </div>
        )}

        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {chips.map((c) => (
              <button
                key={c.k}
                type="button"
                onClick={() => {
                  if (c.k === 'city') setHeroCity('');
                  update(c.k, '');
                }}
                className="inline-flex items-center gap-1.5 h-9 pl-3 pr-2 rounded-full bg-brand-50 text-brand text-sm font-semibold ring-1 ring-brand-200 hover:bg-brand-100 cursor-pointer transition-colors"
                aria-label={`Bỏ lọc ${c.label}`}
              >
                {c.label} <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={clearAll} className="h-9 px-3 text-sm font-semibold text-slate-500 hover:text-ink cursor-pointer">
              Xóa tất cả
            </button>
          </div>
        )}

        {error ? (
          <EmptyState icon={SearchX} title="Không kết nối được máy chủ" description={error} />
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <HotelCardSkeleton key={i} />
            ))}
          </div>
        ) : hotels.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Không tìm thấy khách sạn phù hợp"
            description="Hãy thử bỏ bớt bộ lọc hoặc chọn thành phố khác."
            action={
              <Button variant="outline" onClick={clearAll}>
                Xóa bộ lọc
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotels.map((h, i) => (
              <HotelCard key={h.id} hotel={h} index={i} query={query} />
            ))}
          </div>
        )}

        {!loading && hotels.length > 0 && (
          <div className="mt-10">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              label="khách sạn"
              onChange={(p) => {
                setFilters((f) => ({ ...f, page: p }));
                scrollToResults();
              }}
            />
          </div>
        )}
      </section>

      {/* ---------- Why us ---------- */}
      <section className="max-w-7xl mx-auto px-4 pt-20" aria-labelledby="why-title">
        <div className="rounded-3xl bg-brand-900 text-white px-6 py-12 sm:px-12 relative overflow-hidden">
          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-gold-500/20 blur-3xl" aria-hidden="true" />
          <h2 id="why-title" className="font-display text-3xl font-bold max-w-lg">
            Vì sao hàng nghìn du khách chọn VietStay?
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <span className="w-12 h-12 rounded-2xl bg-white/10 ring-1 ring-white/15 flex items-center justify-center">
                  <f.icon className="w-6 h-6 text-gold-200" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
