import React, { useEffect, useState } from 'react';
import { User, Phone, Mail, ShieldCheck, Calendar, KeyRound, CalendarCheck, QrCode } from 'lucide-react';
import api from '../api';
import { Button, ConfirmModal, Modal, Panel, StatusBadge, TextField, EmptyState } from '../components/ui';
import { toast } from '../components/toast';
import { formatDate, formatVND } from '../lib/format';

export default function ProfilePage({ onUserUpdate }) {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState({ full_name: '', phone: '' });
  const [pwdForm, setPwdForm] = useState({ old_password: '', new_password: '' });
  const [saving, setSaving] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payConfirmCode, setPayConfirmCode] = useState('');

  const loadProfile = () => {
    api
      .get('/auth/me')
      .then((res) => {
        setProfile(res.data.user);
        setBookings(res.data.bookings || []);
        setForm({ full_name: res.data.user.full_name || '', phone: res.data.user.phone || '' });
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        onUserUpdate(null);
        toast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại', 'info');
      });
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/me', form);
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      const updated = { ...stored, full_name: res.data.full_name };
      localStorage.setItem('user', JSON.stringify(updated));
      onUserUpdate(updated);
      toast(res.data.message, 'success');
      loadProfile();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi cập nhật thông tin', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await api.put('/auth/change-password', pwdForm);
      toast(res.data.message, 'success');
      setPwdForm({ old_password: '', new_password: '' });
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi đổi mật khẩu', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.put(`/bookings/${cancelTarget.id}/cancel`);
      toast(res.data.message, 'success');
      setCancelTarget(null);
      loadProfile();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi hủy đặt phòng', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayBooking = async () => {
    if (!payTarget) return;
    const expected = `BOOKING_${payTarget.id}`;
    if (payConfirmCode.trim().toUpperCase() !== expected) {
      toast(`Vui lòng nhập đúng mã xác nhận: ${expected}`, 'error');
      return;
    }
    setPaying(true);
    try {
      const res = await api.post('/bookings/payments/simulate', {
        booking_id: payTarget.id,
        method: 'vietqr_sim',
      });
      toast(`Thanh toán thành công! Mã GD: ${res.data.transaction_code}`, 'success');
      setPayTarget(null);
      setPayConfirmCode('');
      loadProfile();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi thanh toán', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleVNPay = async () => {
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await api.post('/bookings/vnpay/create-url', { booking_id: payTarget.id });
      window.location.href = res.data.paymentUrl;
    } catch (err) {
      toast(err.response?.data?.message || 'Chưa cấu hình VNPay Sandbox', 'error');
      setPaying(false);
    }
  };

  if (!profile) return <p className="text-center py-16 text-slate-500">Đang tải thông tin tài khoản…</p>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 anim-fade">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">Tài khoản</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink">Hồ sơ cá nhân</h1>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Panel className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold text-ink">Thông tin cá nhân</h2>
            <StatusBadge value={profile.role} />
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <TextField
              label="Họ và tên"
              icon={User}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
            <TextField
              label="Email"
              icon={Mail}
              value={profile.email}
              disabled
              hint={profile.is_verified ? 'Email đã được xác thực' : undefined}
            />
            <TextField
              label="Số điện thoại"
              icon={Phone}
              placeholder="Chưa có số điện thoại"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Trạng thái: {profile.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-4 h-4 text-brand" /> Tham gia: {formatDate(profile.created_at)}
              </span>
            </div>
            <Button type="submit" loading={saving}>Lưu thay đổi</Button>
          </form>
        </Panel>

        <Panel className="p-6 h-fit">
          <div className="flex items-center gap-2 mb-5">
            <KeyRound className="w-5 h-5 text-brand" />
            <h2 className="font-display text-xl font-bold text-ink">
              {profile.has_password ? 'Đổi mật khẩu' : 'Đặt mật khẩu đăng nhập'}
            </h2>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {Boolean(profile.has_password) && (
              <TextField
                label="Mật khẩu hiện tại"
                type="password"
                value={pwdForm.old_password}
                onChange={(e) => setPwdForm({ ...pwdForm, old_password: e.target.value })}
                required
              />
            )}
            <TextField
              label="Mật khẩu mới (tối thiểu 6 ký tự)"
              type="password"
              value={pwdForm.new_password}
              onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
              required
            />
            <Button type="submit" variant="outline" loading={savingPwd}>
              {profile.has_password ? 'Cập nhật mật khẩu' : 'Đặt mật khẩu'}
            </Button>
          </form>
        </Panel>
      </div>

      <Panel className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <CalendarCheck className="w-5 h-5 text-gold-600" />
          <h2 className="font-display text-xl font-bold text-ink">Lịch sử đặt phòng của tôi ({bookings.length})</h2>
        </div>
        {bookings.length === 0 ? (
          <EmptyState title="Bạn chưa có đơn đặt phòng nào" description="Hãy khám phá các khách sạn nổi bật và đặt phòng ngay!" />
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div key={b.id} className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-ink">{b.hotel_name} — {b.room_type_name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {b.city} · {formatDate(b.check_in)} → {formatDate(b.check_out)} · {b.quantity} phòng
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-brand tabular-nums">{formatVND(b.total_price)}</span>
                  <StatusBadge value={b.booking_status} />
                  <StatusBadge value={b.payment_status} />
                  {b.payment_status === 'unpaid' && b.booking_status !== 'cancelled' && (
                    <Button variant="accent" size="sm" onClick={() => setPayTarget(b)}>
                      <QrCode className="w-3.5 h-3.5" /> Thanh toán
                    </Button>
                  )}
                  {['pending', 'confirmed'].includes(b.booking_status) && (
                    <Button variant="outline" size="sm" onClick={() => setCancelTarget(b)} className="text-red-600 border-red-200 hover:bg-red-50">
                      Hủy phòng
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Thanh toán đơn #${payTarget?.id}`}
        description={payTarget ? `${payTarget.hotel_name} — ${payTarget.room_type_name}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPayTarget(null)}>Đóng</Button>
            <Button variant="accent" onClick={handleVNPay} loading={paying}>Thanh toán qua VNPay Sandbox</Button>
          </>
        }
      >
        {payTarget && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Tổng thanh toán: <b className="text-brand text-lg">{formatVND(payTarget.total_price)}</b>
            </p>
            <p className="text-xs text-slate-500">
              Bạn sẽ được chuyển sang cổng thanh toán <b>VNPay Sandbox</b> (hỗ trợ VNPAY-QR, Thẻ ATM/NCB, Thẻ quốc tế).
            </p>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelBooking}
        loading={cancelling}
        title="Xác nhận hủy đặt phòng"
        confirmLabel="Hủy đặt phòng"
        message={`Bạn có chắc muốn hủy đơn đặt phòng tại "${cancelTarget?.hotel_name}" (${cancelTarget?.room_type_name}) không?`}
      />
    </div>
  );
}
