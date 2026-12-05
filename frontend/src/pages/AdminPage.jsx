import React, { useState } from 'react';
import { Users, Hotel, KeyRound, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import api from '../api';
import DashboardShell from '../components/DashboardShell';
import {
  Button,
  ConfirmModal,
  EmptyState,
  IconButton,
  Modal,
  Pagination,
  Panel,
  SelectField,
  StatusBadge,
  TableSkeleton,
  TextField,
  td,
  th,
  useDebounce,
} from '../components/ui';
import { toast } from '../components/toast';
import { useApiList } from '../hooks';

const NAV = [
  { id: 'users', label: 'Tài khoản', icon: Users },
  { id: 'hotels', label: 'Khách sạn', icon: Hotel },
  { id: 'password', label: 'Đổi mật khẩu', icon: KeyRound },
];

const EMPTY_HOTEL = { name: '', city: '', address: '', description: '', thumbnail_url: '', status: 'active' };

export default function AdminPage() {
  const [tab, setTab] = useState('users');

  // Users state
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userPage, setUserPage] = useState(1);
  const debouncedUserSearch = useDebounce(userSearch);
  const usersQuery = useApiList('/admin/users', {
    page: userPage,
    limit: 8,
    search: debouncedUserSearch,
    role: userRole,
  });
  const [editUser, setEditUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);

  // Hotels state
  const [hotelSearch, setHotelSearch] = useState('');
  const [hotelCity, setHotelCity] = useState('');
  const [hotelPage, setHotelPage] = useState(1);
  const debouncedHotelSearch = useDebounce(hotelSearch);
  const hotelsQuery = useApiList('/admin/hotels', {
    page: hotelPage,
    limit: 8,
    search: debouncedHotelSearch,
    city: hotelCity,
  });
  const [hotelModal, setHotelModal] = useState({ open: false, data: EMPTY_HOTEL });
  const [deleteHotel, setDeleteHotel] = useState(null);

  // Password state
  const [pwdForm, setPwdForm] = useState({ old_password: '', new_password: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/users/${editUser.id}`, editUser);
      toast('Cập nhật tài khoản thành công', 'success');
      setEditUser(null);
      usersQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi cập nhật tài khoản', 'error');
    }
  };

  const handleDeleteUser = async () => {
    try {
      await api.delete(`/admin/users/${deleteUser.id}`);
      toast('Đã xóa tài khoản', 'success');
      setDeleteUser(null);
      usersQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi xóa tài khoản', 'error');
    }
  };

  const handleSaveHotel = async (e) => {
    e.preventDefault();
    try {
      const payload = hotelModal.data;
      if (payload.id) {
        await api.put(`/admin/hotels/${payload.id}`, payload);
        toast('Cập nhật khách sạn thành công', 'success');
      } else {
        await api.post('/admin/hotels', payload);
        toast('Thêm khách sạn thành công', 'success');
      }
      setHotelModal({ open: false, data: EMPTY_HOTEL });
      hotelsQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi lưu khách sạn', 'error');
    }
  };

  const handleDeleteHotel = async () => {
    try {
      await api.delete(`/admin/hotels/${deleteHotel.id}`);
      toast('Đã xóa khách sạn', 'success');
      setDeleteHotel(null);
      hotelsQuery.reload();
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi xóa khách sạn', 'error');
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

  return (
    <DashboardShell
      section="Quản trị Hệ thống"
      items={NAV}
      active={tab}
      onChange={setTab}
      subtitle="Quản lý tài khoản người dùng, danh sách khách sạn và bảo mật"
      actions={
        tab === 'hotels' && (
          <Button onClick={() => setHotelModal({ open: true, data: EMPTY_HOTEL })}>
            <Plus className="w-4 h-4" /> Thêm khách sạn
          </Button>
        )
      }
    >
      {tab === 'users' && (
        <Panel className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <TextField
              icon={Search}
              placeholder="Tìm tên hoặc email…"
              value={userSearch}
              onChange={(e) => { setUserSearch(e.target.value); setUserPage(1); }}
              className="w-full sm:w-72"
            />
            <SelectField value={userRole} onChange={(e) => { setUserRole(e.target.value); setUserPage(1); }} className="w-full sm:w-48">
              <option value="">Tất cả vai trò</option>
              <option value="guest">Khách du lịch</option>
              <option value="hotel">Chủ khách sạn</option>
              <option value="admin">Admin</option>
            </SelectField>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className={th}>Họ tên</th>
                  <th className={th}>Email</th>
                  <th className={th}>Vai trò</th>
                  <th className={th}>Trạng thái</th>
                  <th className={th}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {usersQuery.loading ? (
                  <TableSkeleton rows={5} cols={5} />
                ) : usersQuery.data.length === 0 ? (
                  <tr><td colSpan={5}><EmptyState title="Không tìm thấy tài khoản" /></td></tr>
                ) : (
                  usersQuery.data.map((u) => (
                    <tr key={u.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                      <td className={`${td} font-semibold text-ink`}>{u.full_name}</td>
                      <td className={`${td} text-slate-600`}>{u.email}</td>
                      <td className={td}><StatusBadge value={u.role} /></td>
                      <td className={td}><StatusBadge value={u.status} /></td>
                      <td className={td}>
                        <div className="flex items-center gap-1">
                          <IconButton icon={Pencil} label="Sửa" onClick={() => setEditUser(u)} />
                          <IconButton icon={Trash2} label="Xóa" tone="danger" onClick={() => setDeleteUser(u)} />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100">
            <Pagination {...usersQuery.pagination} label="tài khoản" onChange={setUserPage} />
          </div>
        </Panel>
      )}

      {tab === 'hotels' && (
        <Panel className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <TextField
              icon={Search}
              placeholder="Tìm tên hoặc địa chỉ…"
              value={hotelSearch}
              onChange={(e) => { setHotelSearch(e.target.value); setHotelPage(1); }}
              className="w-full sm:w-72"
            />
            <SelectField value={hotelCity} onChange={(e) => { setHotelCity(e.target.value); setHotelPage(1); }} className="w-full sm:w-48">
              <option value="">Tất cả thành phố</option>
              <option value="Hồ Chí Minh">Hồ Chí Minh</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Đà Lạt">Đà Lạt</option>
              <option value="Nha Trang">Nha Trang</option>
              <option value="Phú Quốc">Phú Quốc</option>
            </SelectField>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className={th}>Khách sạn</th>
                  <th className={th}>Thành phố</th>
                  <th className={th}>Địa chỉ</th>
                  <th className={th}>Trạng thái</th>
                  <th className={th}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {hotelsQuery.loading ? (
                  <TableSkeleton rows={5} cols={5} />
                ) : hotelsQuery.data.length === 0 ? (
                  <tr><td colSpan={5}><EmptyState title="Không tìm thấy khách sạn" /></td></tr>
                ) : (
                  hotelsQuery.data.map((h) => (
                    <tr key={h.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                      <td className={`${td} font-semibold text-ink`}>{h.name}</td>
                      <td className={`${td} text-slate-600`}>{h.city}</td>
                      <td className={`${td} text-slate-600 max-w-xs truncate`}>{h.address}</td>
                      <td className={td}><StatusBadge value={h.status} /></td>
                      <td className={td}>
                        <div className="flex items-center gap-1">
                          <IconButton icon={Pencil} label="Sửa" onClick={() => setHotelModal({ open: true, data: h })} />
                          <IconButton icon={Trash2} label="Xóa" tone="danger" onClick={() => setDeleteHotel(h)} />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100">
            <Pagination {...hotelsQuery.pagination} label="khách sạn" onChange={setHotelPage} />
          </div>
        </Panel>
      )}

      {tab === 'password' && (
        <Panel className="p-6 max-w-md">
          <h2 className="font-display text-xl font-bold text-ink mb-1">Đổi mật khẩu quản trị</h2>
          <p className="text-sm text-slate-500 mb-6">Mật khẩu mới phải có ít nhất 6 ký tự.</p>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <TextField
              label="Mật khẩu hiện tại"
              type="password"
              value={pwdForm.old_password}
              onChange={(e) => setPwdForm({ ...pwdForm, old_password: e.target.value })}
              required
            />
            <TextField
              label="Mật khẩu mới"
              type="password"
              value={pwdForm.new_password}
              onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
              required
            />
            <Button type="submit" loading={savingPwd}>Cập nhật mật khẩu</Button>
          </form>
        </Panel>
      )}

      {/* Modal Sửa User */}
      <Modal
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title="Cập nhật tài khoản"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditUser(null)}>Hủy</Button>
            <Button type="submit" form="user-form">Lưu thay đổi</Button>
          </>
        }
      >
        {editUser && (
          <form id="user-form" onSubmit={handleSaveUser} className="space-y-4">
            <TextField label="Họ và tên" value={editUser.full_name} onChange={(e) => setEditUser({ ...editUser, full_name: e.target.value })} required />
            <TextField label="Số điện thoại" value={editUser.phone || ''} onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="Vai trò" value={editUser.role} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}>
                <option value="guest">Khách du lịch</option>
                <option value="hotel">Chủ khách sạn</option>
                <option value="admin">Admin</option>
              </SelectField>
              <SelectField label="Trạng thái" value={editUser.status} onChange={(e) => setEditUser({ ...editUser, status: e.target.value })}>
                <option value="active">Hoạt động</option>
                <option value="locked">Đã khóa</option>
              </SelectField>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Thêm/Sửa Khách sạn */}
      <Modal
        open={hotelModal.open}
        onClose={() => setHotelModal({ open: false, data: EMPTY_HOTEL })}
        title={hotelModal.data.id ? 'Sửa khách sạn' : 'Thêm khách sạn mới'}
        footer={
          <>
            <Button variant="outline" onClick={() => setHotelModal({ open: false, data: EMPTY_HOTEL })}>Hủy</Button>
            <Button type="submit" form="hotel-form">Lưu khách sạn</Button>
          </>
        }
      >
        <form id="hotel-form" onSubmit={handleSaveHotel} className="space-y-4">
          <TextField label="Tên khách sạn" value={hotelModal.data.name} onChange={(e) => setHotelModal({ ...hotelModal, data: { ...hotelModal.data, name: e.target.value } })} required />
          <TextField label="Thành phố" value={hotelModal.data.city} onChange={(e) => setHotelModal({ ...hotelModal, data: { ...hotelModal.data, city: e.target.value } })} required />
          <TextField label="Địa chỉ" value={hotelModal.data.address} onChange={(e) => setHotelModal({ ...hotelModal, data: { ...hotelModal.data, address: e.target.value } })} required />
          <TextField label="Link ảnh đại diện" value={hotelModal.data.thumbnail_url || ''} onChange={(e) => setHotelModal({ ...hotelModal, data: { ...hotelModal.data, thumbnail_url: e.target.value } })} />
        </form>
      </Modal>

      <ConfirmModal open={Boolean(deleteUser)} onClose={() => setDeleteUser(null)} onConfirm={handleDeleteUser} title="Xóa tài khoản" message={`Xóa tài khoản "${deleteUser?.email}"?`} />
      <ConfirmModal open={Boolean(deleteHotel)} onClose={() => setDeleteHotel(null)} onConfirm={handleDeleteHotel} title="Xóa khách sạn" message={`Xóa khách sạn "${deleteHotel?.name}"?`} />
    </DashboardShell>
  );
}
