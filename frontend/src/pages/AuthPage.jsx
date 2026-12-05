import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, KeyRound, ShieldCheck, ArrowRight } from 'lucide-react';
import api from '../api';
import { Button, Panel, Segmented, SmartImage, TextField } from '../components/ui';
import { toast } from '../components/toast';

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !window.google?.accounts?.id) return;
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response) => {
        try {
          const res = await api.post('/auth/google', { credential: response.credential });
          handleSuccess(res.data);
        } catch (err) {
          toast(err.response?.data?.message || 'Lỗi đăng nhập Google', 'error');
        }
      },
    });
    const el = document.getElementById('google-signin-btn');
    if (el) {
      window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', width: '100%' });
    }
  }, [GOOGLE_CLIENT_ID]);

  const handleSendOtp = async () => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast('Vui lòng nhập đúng định dạng Gmail (ví dụ: tenban@gmail.com)', 'error');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await api.post('/auth/otp/send', { email });
      setOtpSent(true);
      setCountdown(60);
      if (res.data.demo_otp) setDemoOtp(res.data.demo_otp);
      toast(res.data.message, 'info');
    } catch (err) {
      toast(err.response?.data?.message || 'Không gửi được OTP', 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSuccess = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    onLogin(data.user);
    toast(`Chào mừng ${data.user.full_name}!`, 'success');
    navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.post('/auth/login', { email, password });
        handleSuccess(res.data);
      } else if (mode === 'register') {
        const res = await api.post('/auth/register', {
          full_name: fullName,
          email,
          phone,
          password,
          otp_code: otpCode,
        });
        handleSuccess(res.data);
      } else if (mode === 'forgot') {
        const res = await api.post('/auth/forgot-password', {
          email,
          otp_code: otpCode,
          new_password: password,
        });
        toast(res.data.message, 'success');
        setMode('login');
        setPassword('');
        setOtpCode('');
        setOtpSent(false);
        setCountdown(0);
      } else if (mode === 'otp') {
        if (!otpSent) {
          await handleSendOtp();
        } else {
          const res = await api.post('/auth/otp/verify', { email, code: otpCode });
          handleSuccess(res.data);
        }
      }
    } catch (err) {
      toast(err.response?.data?.message || 'Có lỗi xảy ra', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleDemo = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', {
        email: 'google.user@gmail.com',
        full_name: 'Google User Demo',
        google_id: 'google_123456789',
      });
      handleSuccess(res.data);
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi đăng nhập Google', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16">
      <Panel className="overflow-hidden grid md:grid-cols-2">
        <div className="relative hidden md:flex flex-col justify-between p-10 bg-brand-900 text-white">
          <SmartImage
            src="https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1000"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-gold-200 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" /> Bảo mật JWT & OTP
            </span>
            <h2 className="mt-6 font-display text-3xl font-bold leading-snug">
              Trải nghiệm đặt phòng đẳng cấp cùng VietStay
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Quản lý lịch đặt phòng, nhận ưu đãi thành viên và thanh toán VietQR chỉ với một chạm.
            </p>
          </div>
          <div className="relative p-4 rounded-2xl bg-white/10 backdrop-blur border border-white/15 text-xs space-y-1.5">
            <p className="font-semibold text-gold-200">Tài khoản dùng thử (mật khẩu: 123456)</p>
            <p>Admin: admin@gmail.com</p>
            <p>Chủ khách sạn: hotel1@gmail.com</p>
            <p>Khách du lịch: du@student.ptithcm.edu.vn</p>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <h1 className="font-display text-2xl font-bold text-ink">Tài khoản VietStay</h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">Chọn phương thức đăng nhập phù hợp với bạn</p>

          <Segmented
            className="w-full grid grid-cols-2 mb-6"
            label="Chế độ xác thực"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setOtpSent(false);
              setDemoOtp('');
              setCountdown(0);
            }}
            options={[
              { value: 'login', label: 'Đăng nhập' },
              { value: 'register', label: 'Đăng ký' },
            ]}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <TextField label="Họ và tên" icon={User} placeholder="Nguyễn Quang Dự" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                <TextField label="Số điện thoại" icon={Phone} placeholder="0901234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </>
            )}
            {mode === 'register' || mode === 'forgot' ? (
              <div className="flex items-end gap-2">
                <TextField
                  className="flex-1"
                  label="Email (Gmail)"
                  type="email"
                  icon={Mail}
                  placeholder="tenban@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendOtp}
                  loading={sendingOtp}
                  disabled={countdown > 0}
                  className="shrink-0"
                >
                  {countdown > 0 ? `Gửi lại (${countdown}s)` : 'Nhận OTP'}
                </Button>
              </div>
            ) : (
              <TextField label="Email" type="email" icon={Mail} placeholder="ban@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            )}

            {(mode === 'register' || mode === 'forgot' || (mode === 'otp' && otpSent)) && (
              <TextField
                label="Mã OTP 6 số (gửi về Gmail)"
                icon={KeyRound}
                placeholder="Nhập mã OTP"
                hint={
                  demoOtp
                    ? `Chưa cấu hình SMTP — Mã OTP demo: ${demoOtp}${countdown > 0 ? ` (hiệu lực ${countdown}s)` : ''}`
                    : countdown > 0
                      ? `Vui lòng kiểm tra Gmail (${countdown}s)`
                      : 'Bấm "Nhận OTP" để lấy mã xác thực qua Gmail'
                }
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                required
              />
            )}

            {mode !== 'otp' && (
              <TextField
                label={mode === 'forgot' ? 'Mật khẩu mới (tối thiểu 6 ký tự)' : 'Mật khẩu'}
                type="password"
                icon={Lock}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            )}

            {mode === 'login' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setOtpSent(false); setCountdown(0); setPassword(''); }}
                  className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {mode === 'login'
                ? 'Đăng nhập'
                : mode === 'register'
                  ? 'Tạo tài khoản'
                  : mode === 'forgot'
                    ? 'Đặt lại mật khẩu'
                    : otpSent ? 'Xác thực OTP' : 'Gửi mã OTP'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-3 text-slate-400 font-medium">Hoặc</span></div>
          </div>

          {GOOGLE_CLIENT_ID ? (
            <div id="google-signin-btn" className="flex justify-center" />
          ) : (
            <Button variant="outline" className="w-full" onClick={handleGoogleDemo} disabled={loading}>
              <span className="w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">G</span>
              Đăng nhập bằng Google (Demo — chưa cấu hình Client ID)
            </Button>
          )}
        </div>
      </Panel>
    </div>
  );
}
