import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { Hotel, LogOut, Menu, X, LayoutDashboard, ShieldCheck, Compass } from 'lucide-react';
import HomePage from './pages/HomePage';
import HotelDetailPage from './pages/HotelDetailPage';
import AuthPage from './pages/AuthPage';
import HotelManagerPage from './pages/HotelManagerPage';
import AdminPage from './pages/AdminPage';
import ProfilePage from './pages/ProfilePage';
import PaymentResultPage from './pages/PaymentResultPage';
import { Toaster } from './components/toast';
import { Badge, cx } from './components/ui';
import { initials, } from './lib/format';

const ROLE_LABEL = { admin: 'Admin', hotel: 'Chủ KS', guest: 'Khách' };

function Header({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const links = [
    { to: '/', label: 'Khám phá', icon: Compass, show: true },
    { to: '/hotel-manager', label: 'Quản lý khách sạn', icon: LayoutDashboard, show: user?.role === 'hotel' || user?.role === 'admin' },
    { to: '/admin', label: 'Quản trị', icon: ShieldCheck, show: user?.role === 'admin' },
  ].filter((l) => l.show);

  const linkCls = ({ isActive }) =>
    cx(
      'inline-flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-semibold transition-colors duration-200',
      isActive ? 'text-brand bg-brand-50' : 'text-slate-600 hover:text-ink hover:bg-slate-100'
    );

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 group" aria-label="VietStay - Trang chủ">
            <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-sm group-hover:bg-brand-800 transition-colors">
              <Hotel className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold text-ink tracking-tight">
              Viet<span className="text-gold-600">Stay</span>
            </span>
          </Link>
          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkCls}>
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/70 transition-colors"
                title="Xem hồ sơ cá nhân"
              >
                <span className="w-8 h-8 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center">
                  {initials(user.full_name)}
                </span>
                <span className="text-sm font-semibold text-ink max-w-[140px] truncate">{user.full_name}</span>
                <Badge tone={user.role === 'admin' ? 'navy' : user.role === 'hotel' ? 'gold' : 'slate'}>
                  {ROLE_LABEL[user.role]}
                </Badge>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" /> Đăng xuất
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center h-10 px-5 rounded-xl bg-brand hover:bg-brand-800 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              Đăng nhập
            </Link>
          )}
        </div>

        <button
          type="button"
          className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg text-ink hover:bg-slate-100 cursor-pointer"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Đóng menu' : 'Mở menu'}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white anim-fade">
          <nav className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1" aria-label="Menu di động">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkCls} onClick={() => setOpen(false)}>
                <l.icon className="w-4 h-4" aria-hidden="true" /> {l.label}
              </NavLink>
            ))}
            <div className="h-px bg-slate-200 my-2" />
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="inline-flex items-center gap-2 h-11 px-3 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Đăng xuất ({user.full_name})
              </button>
            ) : (
              <Link to="/auth" onClick={() => setOpen(false)} className="inline-flex items-center justify-center h-11 rounded-xl bg-brand text-white text-sm font-semibold">
                Đăng nhập / Đăng ký
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="bg-ink text-slate-400 mt-20">
      <div className="max-w-7xl mx-auto px-4 py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-xl font-bold text-white">
            Viet<span className="text-gold-500">Stay</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed">
            Hệ thống đặt phòng khách sạn & resort trực tuyến hàng đầu Việt Nam. Trải nghiệm kỳ nghỉ trọn vẹn với giá minh bạch.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Khám phá</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/" className="hover:text-white transition-colors">Tìm kiếm khách sạn</Link></li>
            <li><Link to="/auth" className="hover:text-white transition-colors">Đăng nhập / Đăng ký</Link></li>
            <li><Link to="/profile" className="hover:text-white transition-colors">Tài khoản của tôi</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Dịch vụ & Hỗ trợ</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>Đặt phòng nhanh 24/7</li>
            <li>Thanh toán trực tuyến VietQR</li>
            <li>Chính sách hủy & hoàn phòng</li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Liên hệ</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>Hotline: 1900 6868</li>
            <li>Email: support@vietstay.vn</li>
            <li>TP. Hồ Chí Minh, Việt Nam</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">
        © 2026 VietStay. Bảo lưu mọi quyền.
      </div>
    </footer>
  );
}

function Protected({ user, roles, children }) {
  if (!user) return <Navigate to="/auth" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Shell() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/admin') || location.pathname.startsWith('/hotel-manager');

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:rounded-lg focus:shadow">
        Bỏ qua đến nội dung chính
      </a>
      <Header user={user} onLogout={logout} />
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/hotels/:id" element={<HotelDetailPage user={user} />} />
          <Route path="/payment-result" element={<PaymentResultPage />} />
          <Route path="/auth" element={user ? <Navigate to="/" replace /> : <AuthPage onLogin={setUser} />} />
          <Route
            path="/profile"
            element={
              <Protected user={user}>
                <ProfilePage onUserUpdate={setUser} />
              </Protected>
            }
          />
          <Route
            path="/hotel-manager"
            element={
              <Protected user={user} roles={['hotel', 'admin']}>
                <HotelManagerPage />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected user={user} roles={['admin']}>
                <AdminPage user={user} />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isDashboard && <Footer />}
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
