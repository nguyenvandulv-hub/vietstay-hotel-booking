import React, { useEffect, useState } from 'react';
import {
  BedDouble,
  CalendarCheck,
  CalendarClock,
  BarChart3,
  Plus,
  Search,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import api from '../api';
import DashboardShell from '../components/DashboardShell';
import {
  Button,
  Checkbox,
  ConfirmModal,
  EmptyState,
  IconButton,
  KpiCard,
  Modal,
  Pagination,
  Panel,
  SelectField,
  SortHeader,
  StatusBadge,
  TableSkeleton,
  TextField,
  td,
  th,
  useDebounce,
} from '../components/ui';
import { toast } from '../components/toast';
import { useApiList } from '../hooks';
import { formatDate, formatVND, toISODate } from '../lib/format';

const NAV = [
  { id: 'rooms', label: 'Loại phòng', icon: BedDouble },
  { id: 'availability', label: 'Trạng thái theo ngày', icon: CalendarClock },
  { id: 'bookings', label: 'Đơn đặt phòng', icon: CalendarCheck },
  { id: 'stats', label: 'Thống kê phòng', icon: BarChart3 },
];

const EMPTY_ROOM = {
  hotel_id: 1,
  name: '',
  bed_type: '',
  room_direction: '',
  has_bathtub: false,
  price_per_night: 1000000,
  total_rooms: 5,
};

export default function HotelManagerPage() {
  const [tab, setTab] = useState('rooms');

  // Room types state
  const [roomSearch, setRoomSearch] = useState('');
  const [roomSort, setRoomSort] = useState({ sortBy: 'id', order: 'desc' });
  const [roomPage, setRoomPage] = useState(1);
  const debouncedRoomSearch = useDebounce(roomSearch);
  const roomsQuery = useApiList('/hotel-manager/room-types', {
    page: roomPage,
    limit: 8,
    search: debouncedRoomSearch,
    sortBy: roomSort.sortBy,
    order: roomSort.order,
  });

  // Room modal (create/edit)
  const [roomModal, setRoomModal] = useState({ open: false, data: EMPTY_ROOM });
  const [savingRoom, setSavingRoom] = useState(false);
  const [deleteRoom, setDeleteRoom] = useState(null);

  // Availability form
  const [availForm, setAvailForm] = useState({
    room_type_id: '',
    date: toISODate(new Date()),
    available_count: 5,
    is_blocked: false,
  });
  const [savingAvail, setSavingAvail] = useState(false);

  // Bookings state
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatus, setBookingStatus] = useState('');
  const [bookingPage, setBookingPage] = useState(1);
  const debouncedBookingSearch = useDebounce(bookingSearch);
  const bookingsQuery = useApiList('/hotel-manager/bookings', {
    page: bookingPage,
    limit: 8,
    search: debouncedBookingSearch,
    status: bookingStatus,
  });

  // Stats state
  const [statsRange, setStatsRange] = useState({ from: '2026-01-01', to: '2026-12-31' });
  const [stats, setStats] = useState([]);
  const [statsLoading, setStatsLoading] = useState(false);

  useEffect(() => {
    if (roomsQuery.data.length > 0 && !availForm.room_type_id) {
      setAvailForm((f) => ({ ...f, room_type_id: roomsQuery.data[0].id }));
    }
  }, [roomsQuery.data, availForm.room_type_id]);

  useEffect(() => {
    setStatsLoading(true);
    api
      .get('/hotel-manager/stats', { params: statsRange })
      .then((res) => setStats(res.data.data || []))
      .catch(() => {})
      .finally(() => setStatsLoading(false));
  }, [statsRange]);

  const toggleRoomSort = (field) => {
    setRoomSort((s) => ({
      sortBy: field,
      order: s.sortBy === field && s.order === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    setSavingRoom(true);
    try {
      const payload = roomModal.data;
      if (payload.id) {
        await api.put(`/hotel-manager/room-types/${payload.id}`, payload);
        toast('Cập nhật loại phòng thành công', 'success');
      } else {
        await api.post('/hotel-manager/room-types', payload);
        toast('Thêm loại phòng thành công', 'success');
      }
      setRoomModal({ open: false, data: EMPTY_ROOM });
      roomsQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi lưu loại phòng', 'error');
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async () => {
    try {
      await api.delete(`/hotel-manager/room-types/${deleteRoom.id}`);
      toast('Đã xóa loại phòng', 'success');
      setDeleteRoom(null);
      roomsQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi xóa loại phòng', 'error');
    }
  };

  const handleUpdateAvail = async (e) => {
    e.preventDefault();
    setSavingAvail(true);
    try {
      await api.put('/hotel-manager/availability', availForm);
      toast('Đã cập nhật trạng thái phòng theo ngày', 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi cập nhật trạng thái', 'error');
    } finally {
      setSavingAvail(false);
    }
  };

  const handleBookingStatus = async (id, booking_status) => {
    try {
      await api.put(`/hotel-manager/bookings/${id}/status`, { booking_status });
      toast('Đã cập nhật trạng thái đặt phòng', 'success');
      bookingsQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi cập nhật trạng thái', 'error');
    }
  };

  const totalRooms = stats.reduce((s, x) => s + Number(x.total_rooms || 0), 0);
  const totalBooked = stats.reduce((s, x) => s + Number(x.booked_rooms || 0), 0);
  const totalCheckedIn = stats.reduce((s, x) => s + Number(x.checked_in_rooms || 0), 0);
  const totalCancelled = stats.reduce((s, x) => s + Number(x.cancelled_rooms || 0), 0);
  const totalAvailable = Math.max(0, totalRooms - totalBooked);
  const donutTotal = Math.max(1, totalAvailable + totalBooked + totalCheckedIn + totalCancelled);
  const pctAvail = (totalAvailable / donutTotal) * 100;
  const pctBooked = (totalBooked / donutTotal) * 100;
  const pctCheckedIn = (totalCheckedIn / donutTotal) * 100;
  const pctCancelled = (totalCancelled / donutTotal) * 100;
  const maxBar = Math.max(1, ...stats.map((s) => Number(s.total_rooms || 0)));

  return (
    <DashboardShell
      section="Quản lý Khách sạn"
      items={NAV}
      active={tab}
      onChange={setTab}
      subtitle="Quản lý loại phòng, trạng thái trống theo ngày, đơn đặt phòng và thống kê"
      actions={
        tab === 'rooms' && (
          <Button onClick={() => setRoomModal({ open: true, data: EMPTY_ROOM })}>
            <Plus className="w-4 h-4" /> Thêm loại phòng
          </Button>
        )
      }
    >
      {tab === 'rooms' && (
        <Panel className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <TextField
              icon={Search}
              placeholder="Tìm tên loại phòng, loại giường…"
              value={roomSearch}
              onChange={(e) => { setRoomSearch(e.target.value); setRoomPage(1); }}
              className="w-full sm:w-72"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className={th}><SortHeader label="Loại phòng" field="name" {...roomSort} onSort={toggleRoomSort} /></th>
                  <th className={th}>Khách sạn</th>
                  <th className={th}>Giường / Hướng</th>
                  <th className={th}><SortHeader label="Giá/đêm" field="price_per_night" {...roomSort} onSort={toggleRoomSort} /></th>
                  <th className={th}><SortHeader label="Tổng phòng" field="total_rooms" {...roomSort} onSort={toggleRoomSort} /></th>
                  <th className={th}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {roomsQuery.loading ? (
                  <TableSkeleton rows={5} cols={6} />
                ) : roomsQuery.data.length === 0 ? (
                  <tr>
                    <td colSpan={6}><EmptyState title="Chưa có loại phòng nào" /></td>
                  </tr>
                ) : (
                  roomsQuery.data.map((r) => (
                    <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                      <td className={`${td} font-semibold text-ink`}>{r.name}</td>
                      <td className={`${td} text-slate-600`}>{r.hotel_name}</td>
                      <td className={`${td} text-slate-600`}>{r.bed_type || '—'} · {r.room_direction || '—'}</td>
                      <td className={`${td} font-semibold text-brand tabular-nums`}>{formatVND(r.price_per_night)}</td>
                      <td className={`${td} tabular-nums`}>{r.total_rooms}</td>
                      <td className={td}>
                        <div className="flex items-center gap-1">
                          <IconButton icon={Pencil} label="Sửa" onClick={() => setRoomModal({ open: true, data: r })} />
                          <IconButton icon={Trash2} label="Xóa" tone="danger" onClick={() => setDeleteRoom(r)} />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100">
            <Pagination {...roomsQuery.pagination} label="loại phòng" onChange={setRoomPage} />
          </div>
        </Panel>
      )}

      {tab === 'availability' && (
        <Panel className="p-6 max-w-xl">
          <h2 className="font-display text-xl font-bold text-ink mb-1">Cập nhật phòng trống theo ngày</h2>
          <p className="text-sm text-slate-500 mb-6">Thiết lập số lượng phòng còn trống hoặc khóa phòng cho từng ngày cụ thể.</p>
          <form onSubmit={handleUpdateAvail} className="space-y-4">
            <SelectField
              label="Loại phòng"
              value={availForm.room_type_id}
              onChange={(e) => setAvailForm({ ...availForm, room_type_id: e.target.value })}
            >
              {roomsQuery.data.map((r) => (
                <option key={r.id} value={r.id}>{r.hotel_name} — {r.name}</option>
              ))}
            </SelectField>
            <TextField
              label="Ngày áp dụng"
              type="date"
              value={availForm.date}
              onChange={(e) => setAvailForm({ ...availForm, date: e.target.value })}
              required
            />
            <TextField
              label="Số phòng còn trống"
              type="number"
              min="0"
              value={availForm.available_count}
              onChange={(e) => setAvailForm({ ...availForm, available_count: e.target.value })}
              required
            />
            <Checkbox
              label="Khóa không cho đặt ngày này"
              checked={availForm.is_blocked}
              onChange={(v) => setAvailForm({ ...availForm, is_blocked: v })}
            />
            <Button type="submit" loading={savingAvail}>Lưu trạng thái ngày</Button>
          </form>
        </Panel>
      )}

      {tab === 'bookings' && (
        <Panel className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <TextField
              icon={Search}
              placeholder="Tìm tên khách hoặc SĐT…"
              value={bookingSearch}
              onChange={(e) => { setBookingSearch(e.target.value); setBookingPage(1); }}
              className="w-full sm:w-72"
            />
            <SelectField
              value={bookingStatus}
              onChange={(e) => { setBookingStatus(e.target.value); setBookingPage(1); }}
              className="w-full sm:w-52"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="pending">Chờ xác nhận</option>
              <option value="confirmed">Đã xác nhận</option>
              <option value="checked_in">Đã nhận phòng</option>
              <option value="cancelled">Đã hủy</option>
            </SelectField>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className={th}>Khách hàng</th>
                  <th className={th}>Phòng</th>
                  <th className={th}>Thời gian ở</th>
                  <th className={th}>Tổng tiền</th>
                  <th className={th}>Trạng thái</th>
                  <th className={th}>Cập nhật</th>
                </tr>
              </thead>
              <tbody>
                {bookingsQuery.loading ? (
                  <TableSkeleton rows={5} cols={6} />
                ) : bookingsQuery.data.length === 0 ? (
                  <tr>
                    <td colSpan={6}><EmptyState title="Chưa có đơn đặt phòng nào" /></td>
                  </tr>
                ) : (
                  bookingsQuery.data.map((b) => (
                    <tr key={b.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                      <td className={td}>
                        <p className="font-semibold text-ink">{b.guest_name}</p>
                        <p className="text-xs text-slate-500">{b.guest_phone}</p>
                      </td>
                      <td className={td}>
                        <p className="font-medium text-ink">{b.room_type_name}</p>
                        <p className="text-xs text-slate-500">{b.hotel_name} · {b.quantity} phòng</p>
                      </td>
                      <td className={`${td} text-slate-600 text-xs`}>
                        {formatDate(b.check_in)} → {formatDate(b.check_out)}
                      </td>
                      <td className={`${td} font-semibold text-brand tabular-nums`}>{formatVND(b.total_price)}</td>
                      <td className={td}>
                        <div className="flex flex-col gap-1 items-start">
                          <StatusBadge value={b.booking_status} />
                          <StatusBadge value={b.payment_status} />
                        </div>
                      </td>
                      <td className={td}>
                        {['checked_in', 'cancelled'].includes(b.booking_status) ? (
                          <span className="text-xs text-slate-400 italic">Đã hoàn tất</span>
                        ) : (
                          <SelectField
                            value={b.booking_status}
                            onChange={(e) => handleBookingStatus(b.id, e.target.value)}
                            className="w-40"
                          >
                            {b.booking_status === 'pending' && (
                              <>
                                <option value="pending">Chờ xác nhận</option>
                                <option value="confirmed">Đã xác nhận</option>
                                <option value="cancelled">Đã hủy</option>
                              </>
                            )}
                            {b.booking_status === 'confirmed' && (
                              <>
                                <option value="confirmed">Đã xác nhận</option>
                                <option value="checked_in">Đã nhận phòng</option>
                                <option value="cancelled">Đã hủy</option>
                              </>
                            )}
                          </SelectField>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100">
            <Pagination {...bookingsQuery.pagination} label="đơn đặt phòng" onChange={setBookingPage} />
          </div>
        </Panel>
      )}

      {tab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={BedDouble} label="Tổng số phòng" value={totalRooms} tone="navy" index={0} />
            <KpiCard icon={CalendarCheck} label="Phòng đã đặt" value={totalBooked} tone="gold" index={1} />
            <KpiCard icon={CheckCircle2} label="Đã nhận phòng" value={totalCheckedIn} tone="green" index={2} />
            <KpiCard icon={XCircle} label="Đã hủy" value={totalCancelled} tone="red" index={3} />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-6">
            <Panel className="p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">Tỷ lệ trạng thái phòng</h3>
                <p className="text-xs text-slate-500 mt-0.5">Tổng quan trong khoảng thời gian đã chọn</p>
              </div>
              <div className="my-6 flex items-center justify-center">
                <svg viewBox="0 0 36 36" className="w-44 h-44 -rotate-90" aria-label="Biểu đồ tròn trạng thái phòng">
                  <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#E2E8F0" strokeWidth="4" />
                  <circle
                    cx="18" cy="18" r="15.915" fill="transparent" stroke="#1E3A8A" strokeWidth="4"
                    strokeDasharray={`${pctAvail} ${100 - pctAvail}`} strokeDashoffset="0"
                  />
                  <circle
                    cx="18" cy="18" r="15.915" fill="transparent" stroke="#CA8A04" strokeWidth="4"
                    strokeDasharray={`${pctBooked} ${100 - pctBooked}`} strokeDashoffset={-pctAvail}
                  />
                  <circle
                    cx="18" cy="18" r="15.915" fill="transparent" stroke="#10B981" strokeWidth="4"
                    strokeDasharray={`${pctCheckedIn} ${100 - pctCheckedIn}`} strokeDashoffset={-(pctAvail + pctBooked)}
                  />
                  <circle
                    cx="18" cy="18" r="15.915" fill="transparent" stroke="#EF4444" strokeWidth="4"
                    strokeDasharray={`${pctCancelled} ${100 - pctCancelled}`} strokeDashoffset={-(pctAvail + pctBooked + pctCheckedIn)}
                  />
                </svg>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-brand shrink-0" /> Còn trống: <b>{totalAvailable}</b></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-gold-500 shrink-0" /> Đã đặt: <b>{totalBooked}</b></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" /> Đã nhận: <b>{totalCheckedIn}</b></div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500 shrink-0" /> Đã hủy: <b>{totalCancelled}</b></div>
              </div>
            </Panel>

            <Panel className="p-6">
              <h3 className="font-display text-lg font-bold text-ink">Công suất theo loại phòng</h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-5">So sánh tổng phòng và số phòng đã đặt (Top 6)</p>
              <div className="space-y-4">
                {stats.slice(0, 6).map((s) => {
                  const totalW = (Number(s.total_rooms || 0) / maxBar) * 100;
                  const bookedW = s.total_rooms > 0 ? Math.min(100, (Number(s.booked_rooms || 0) / Number(s.total_rooms)) * 100) : 0;
                  return (
                    <div key={s.id} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-ink truncate max-w-[65%]">{s.room_type_name} · <span className="text-slate-400 font-normal">{s.hotel_name}</span></span>
                        <span className="text-slate-600 tabular-nums">{s.booked_rooms}/{s.total_rooms} phòng</span>
                      </div>
                      <div className="h-3 rounded-full bg-slate-100 overflow-hidden" style={{ width: `${Math.max(15, totalW)}%` }}>
                        <div className="h-full rounded-full bg-gradient-to-r from-brand to-gold-500 transition-all duration-500" style={{ width: `${bookedW}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>

          <Panel className="overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-end gap-4">
              <TextField label="Từ ngày" type="date" value={statsRange.from} onChange={(e) => setStatsRange({ ...statsRange, from: e.target.value })} />
              <TextField label="Đến ngày" type="date" value={statsRange.to} onChange={(e) => setStatsRange({ ...statsRange, to: e.target.value })} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className={th}>Loại phòng</th>
                    <th className={th}>Khách sạn</th>
                    <th className={th}>Tổng phòng</th>
                    <th className={th}>Đã đặt</th>
                    <th className={th}>Đã nhận phòng</th>
                    <th className={th}>Đã hủy</th>
                  </tr>
                </thead>
                <tbody>
                  {statsLoading ? (
                    <TableSkeleton rows={4} cols={6} />
                  ) : (
                    stats.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className={`${td} font-semibold text-ink`}>{s.room_type_name}</td>
                        <td className={`${td} text-slate-600`}>{s.hotel_name}</td>
                        <td className={`${td} tabular-nums`}>{s.total_rooms}</td>
                        <td className={`${td} font-semibold text-brand tabular-nums`}>{s.booked_rooms}</td>
                        <td className={`${td} font-semibold text-emerald-600 tabular-nums`}>{s.checked_in_rooms}</td>
                        <td className={`${td} text-red-600 tabular-nums`}>{s.cancelled_rooms}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* Modal Thêm / Sửa loại phòng */}
      <Modal
        open={roomModal.open}
        onClose={() => setRoomModal({ open: false, data: EMPTY_ROOM })}
        title={roomModal.data.id ? 'Sửa loại phòng' : 'Thêm loại phòng mới'}
        footer={
          <>
            <Button variant="outline" onClick={() => setRoomModal({ open: false, data: EMPTY_ROOM })}>Hủy</Button>
            <Button type="submit" form="room-form" loading={savingRoom}>Lưu loại phòng</Button>
          </>
        }
      >
        <form id="room-form" onSubmit={handleSaveRoom} className="space-y-4">
          <TextField label="Tên loại phòng" value={roomModal.data.name} onChange={(e) => setRoomModal({ ...roomModal, data: { ...roomModal.data, name: e.target.value } })} required />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Loại giường" value={roomModal.data.bed_type || ''} onChange={(e) => setRoomModal({ ...roomModal, data: { ...roomModal.data, bed_type: e.target.value } })} />
            <TextField label="Hướng phòng" value={roomModal.data.room_direction || ''} onChange={(e) => setRoomModal({ ...roomModal, data: { ...roomModal.data, room_direction: e.target.value } })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Giá / đêm (VNĐ)" type="number" value={roomModal.data.price_per_night} onChange={(e) => setRoomModal({ ...roomModal, data: { ...roomModal.data, price_per_night: e.target.value } })} required />
            <TextField label="Tổng số phòng" type="number" value={roomModal.data.total_rooms} onChange={(e) => setRoomModal({ ...roomModal, data: { ...roomModal.data, total_rooms: e.target.value } })} required />
          </div>
          <Checkbox
            label="Có bồn tắm"
            checked={Boolean(roomModal.data.has_bathtub)}
            onChange={(v) => setRoomModal({ ...roomModal, data: { ...roomModal.data, has_bathtub: v } })}
          />
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteRoom)}
        onClose={() => setDeleteRoom(null)}
        onConfirm={handleDeleteRoom}
        title="Xóa loại phòng"
        message={`Bạn có chắc muốn xóa loại phòng "${deleteRoom?.name}"?`}
      />
    </DashboardShell>
  );
}
