import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  BedDouble,
  Compass,
  Bath,
  Check,
  CalendarDays,
  User,
  Phone,
  QrCode,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import api from '../api';
import { Button, Badge, Panel, Skeleton, SmartImage, TextField, SelectField, cx } from '../components/ui';
import { toast } from '../components/toast';
import { formatVND, nightsBetween, parseList, toISODate, addDays } from '../lib/format';

export default function HotelDetailPage({ user }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const today = toISODate(new Date());
  const defaultIn = params.get('checkIn') || today;
  const defaultOut = params.get('checkOut') || toISODate(addDays(new Date(defaultIn), 1));

  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [filterBathtub, setFilterBathtub] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  const [form, setForm] = useState({
    room_type_id: '',
    guest_name: user?.full_name || '',
    guest_phone: user?.phone || '',
    check_in: defaultIn,
    check_out: defaultOut,
    quantity: 1,
  });

  useEffect(() => {
    if (!user) return;
    api.get('/auth/me')
      .then((res) => {
        const u = res.data.user;
        if (u) {
          setForm((f) => ({
            ...f,
            guest_name: f.guest_name || u.full_name || '',
            guest_phone: f.guest_phone || u.phone || '',
          }));
        }
      })
      .catch(() => {});
  }, [user]);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [payConfirmCode, setPayConfirmCode] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/hotels/${id}`)
      .then((res) => {
        setHotel(res.data.hotel);
        const rts = res.data.roomTypes || [];
        setRoomTypes(rts);
        if (rts.length > 0) setForm((f) => ({ ...f, room_type_id: rts[0].id }));
      })
      .catch(() => toast('Không tải được thông tin khách sạn', 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  const selectedRoom = roomTypes.find((r) => String(r.id) === String(form.room_type_id));
  const nights = Math.max(1, nightsBetween(form.check_in, form.check_out));
  const estimatedTotal = selectedRoom ? Number(selectedRoom.price_per_night) * Number(form.quantity || 1) * nights : 0;

  const handleBook = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', { ...form, user_id: user?.id || null });
      setCreatedBooking(res.data.booking);
      setPaymentResult(null);
      toast('Đặt phòng thành công! Vui lòng thanh toán để xác nhận.', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi đặt phòng', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePayment = async () => {
    const expected = `BOOKING_${createdBooking.id}`;
    if (payConfirmCode.trim().toUpperCase() !== expected) {
      toast(`Vui lòng nhập đúng mã xác nhận: ${expected}`, 'error');
      return;
    }
    setPaying(true);
    try {
      const res = await api.post('/bookings/payments/simulate', {
        booking_id: createdBooking.id,
        method: 'vietqr_sim',
      });
      setPaymentResult(res.data);
      toast('Thanh toán VietQR thành công!', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi thanh toán', 'error');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-80 w-full rounded-3xl" />
        <div className="grid lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  const handleVNPay = async () => {
    setPaying(true);
    try {
      const res = await api.post('/bookings/vnpay/create-url', { booking_id: createdBooking.id });
      window.location.href = res.data.paymentUrl;
    } catch (err) {
      toast(err.response?.data?.message || 'Chưa cấu hình VNPay Sandbox', 'error');
      setPaying(false);
    }
  };

  if (!hotel) return null;

  const allAmenities = Array.from(new Set(roomTypes.flatMap((rt) => parseList(rt.amenities))));
  const filteredRooms = roomTypes.filter((rt) => {
    if (filterBathtub && !Boolean(rt.has_bathtub)) return false;
    if (selectedAmenities.length > 0) {
      const rtAmenities = parseList(rt.amenities);
      if (!selectedAmenities.every((a) => rtAmenities.includes(a))) return false;
    }
    return true;
  });

  const toggleAmenity = (a) => {
    setSelectedAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 anim-fade">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand transition-colors">
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách khách sạn
      </Link>

      {/* Hero card */}
      <div className="relative rounded-3xl overflow-hidden bg-ink text-white shadow-lift">
        <SmartImage src={hotel.thumbnail_url} alt={hotel.name} className="w-full h-64 sm:h-80 object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone="gold">
                <MapPin className="w-3.5 h-3.5" /> {hotel.city}
              </Badge>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">{hotel.name}</h1>
            <p className="mt-1 text-sm text-slate-200">{hotel.address}</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
        {/* Left: Description & Room Types */}
        <div className="space-y-6">
          {hotel.description && (
            <Panel className="p-6">
              <h2 className="font-display text-xl font-bold text-ink mb-2">Giới thiệu</h2>
              <p className="text-slate-600 leading-relaxed">{hotel.description}</p>
            </Panel>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-2xl font-bold text-ink">
                Chọn loại phòng ({filteredRooms.length}/{roomTypes.length})
              </h2>
              {(filterBathtub || selectedAmenities.length > 0) && (
                <button
                  type="button"
                  onClick={() => { setFilterBathtub(false); setSelectedAmenities([]); }}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>

            <Panel className="p-4 mb-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 bg-slate-50/70">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lọc tiện ích:</span>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filterBathtub}
                  onChange={(e) => setFilterBathtub(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 cursor-pointer"
                  style={{ accentColor: '#1E3A8A' }}
                />
                Có bồn tắm
              </label>
              {allAmenities.map((a) => (
                <label key={a} className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(a)}
                    onChange={() => toggleAmenity(a)}
                    className="w-4 h-4 rounded border-slate-300 cursor-pointer"
                    style={{ accentColor: '#1E3A8A' }}
                  />
                  {a}
                </label>
              ))}
            </Panel>

            <div className="space-y-4">
              {filteredRooms.length === 0 ? (
                <Panel className="p-8 text-center text-sm text-slate-500">
                  Không có loại phòng nào đáp ứng đầy đủ tiện ích đã chọn.
                </Panel>
              ) : filteredRooms.map((rt) => {
                const amenities = parseList(rt.amenities);
                const images = parseList(rt.images);
                const active = String(form.room_type_id) === String(rt.id);
                return (
                  <Panel
                    key={rt.id}
                    onClick={() => setForm((f) => ({ ...f, room_type_id: rt.id }))}
                    className={cx(
                      'p-4 sm:p-5 cursor-pointer transition-all duration-200 flex flex-col sm:flex-row gap-4',
                      active ? 'ring-2 ring-brand border-brand' : 'hover:border-slate-300'
                    )}
                  >
                    <SmartImage
                      src={images[0] || hotel.thumbnail_url}
                      alt={rt.name}
                      className="w-full sm:w-44 h-36 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-lg font-bold text-ink">{rt.name}</h3>
                          {active && <Badge tone="navy">Đang chọn</Badge>}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1"><BedDouble className="w-3.5 h-3.5 text-brand" /> {rt.bed_type || 'Tiêu chuẩn'}</span>
                          <span className="inline-flex items-center gap-1"><Compass className="w-3.5 h-3.5 text-brand" /> {rt.room_direction || 'Thành phố'}</span>
                          {Boolean(rt.has_bathtub) && <span className="inline-flex items-center gap-1"><Bath className="w-3.5 h-3.5 text-brand" /> Có bồn tắm</span>}
                        </div>
                        {amenities.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {amenities.map((a) => (
                              <span key={a} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs">
                                <Check className="w-3 h-3 text-emerald-600" /> {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs text-slate-500">Còn {rt.total_rooms} phòng</span>
                        <span className="text-xl font-bold text-brand tabular-nums">
                          {formatVND(rt.price_per_night)}
                          <span className="text-xs font-normal text-slate-500"> / đêm</span>
                        </span>
                      </div>
                    </div>
                  </Panel>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Quick Booking + VietQR */}
        <div className="lg:sticky lg:top-24 space-y-6">
          <Panel className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-gold-600" />
              <h2 className="font-display text-xl font-bold text-ink">Đặt phòng nhanh</h2>
            </div>

            <form onSubmit={handleBook} className="space-y-4">
              <SelectField
                label="Loại phòng"
                icon={BedDouble}
                value={form.room_type_id}
                onChange={(e) => setForm({ ...form, room_type_id: e.target.value })}
              >
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name} — {formatVND(rt.price_per_night)}/đêm
                  </option>
                ))}
              </SelectField>

              <TextField
                label="Họ và tên"
                icon={User}
                placeholder="Nguyễn Văn A"
                value={form.guest_name}
                onChange={(e) => setForm({ ...form, guest_name: e.target.value })}
                required
              />
              <TextField
                label="Số điện thoại"
                icon={Phone}
                placeholder="0901234567"
                value={form.guest_phone}
                onChange={(e) => setForm({ ...form, guest_phone: e.target.value })}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="Nhận phòng"
                  type="date"
                  icon={CalendarDays}
                  min={today}
                  value={form.check_in}
                  onChange={(e) => setForm({ ...form, check_in: e.target.value })}
                  required
                />
                <TextField
                  label="Trả phòng"
                  type="date"
                  icon={CalendarDays}
                  min={form.check_in || today}
                  value={form.check_out}
                  onChange={(e) => setForm({ ...form, check_out: e.target.value })}
                  required
                />
              </div>

              <TextField
                label="Số lượng phòng"
                type="number"
                min="1"
                max={selectedRoom?.total_rooms || 10}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
              />

              <div className="p-4 rounded-xl bg-brand-50/70 border border-brand-100 flex items-center justify-between">
                <span className="text-sm text-slate-600">
                  Tạm tính ({nights} đêm × {form.quantity} phòng)
                </span>
                <span className="text-lg font-bold text-brand tabular-nums">{formatVND(estimatedTotal)}</span>
              </div>

              <Button type="submit" variant="accent" className="w-full" size="lg" loading={submitting}>
                Xác nhận đặt phòng
              </Button>
            </form>
          </Panel>

          {createdBooking && (
            <Panel className="p-6 border-2 border-brand anim-pop">
              <div className="flex items-center gap-2 mb-3">
                <QrCode className="w-5 h-5 text-brand" />
                <h3 className="font-display text-lg font-bold text-ink">Đơn #{createdBooking.id}</h3>
              </div>
              <p className="text-sm text-slate-600 mb-4">
                Tổng thanh toán: <b className="text-brand text-base">{formatVND(createdBooking.total_price)}</b> ({createdBooking.nights} đêm)
              </p>

              {!paymentResult ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Chọn 1 trong 2 hình thức thanh toán bên dưới:
                  </p>
                  <Button onClick={handleVNPay} variant="accent" className="w-full" size="lg" loading={paying}>
                    Thanh toán ngay qua VNPay Sandbox
                  </Button>
                  <Button
                    onClick={() => setPaymentResult({ isPayAtHotel: true })}
                    variant="outline"
                    className="w-full"
                    size="lg"
                  >
                    Thanh toán khi nhận phòng (Tại khách sạn)
                  </Button>
                </div>
              ) : paymentResult.isPayAtHotel ? (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 space-y-2">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-brand" />
                    <div>
                      <p className="font-bold text-sm">Đã giữ phòng thành công!</p>
                      <p className="text-xs mt-0.5">
                        Quý khách vui lòng thanh toán <b>{formatVND(createdBooking.total_price)}</b> tại quầy khi nhận phòng.
                      </p>
                    </div>
                  </div>
                  {user && (
                    <Link to="/profile" className="block pt-1">
                      <Button variant="subtle" size="sm" className="w-full">Xem đơn trong Hồ sơ của tôi</Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
                  <div>
                    <p className="font-bold text-sm">Thanh toán thành công!</p>
                    <p className="text-xs mt-0.5">Mã giao dịch: {paymentResult.transaction_code}</p>
                  </div>
                </div>
              )}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
