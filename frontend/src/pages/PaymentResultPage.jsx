import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import api from '../api';
import { Button, Panel } from '../components/ui';
import { formatVND } from '../lib/format';

export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [result, setResult] = useState(null);

  useEffect(() => {
    const queryStr = params.toString();
    if (!queryStr) {
      setStatus('error');
      setResult({ message: 'Không có thông tin giao dịch VNPay' });
      return;
    }
    api
      .get(`/bookings/vnpay/return?${queryStr}`)
      .then((res) => {
        if (res.data.success) {
          setStatus('success');
          setResult(res.data);
        } else {
          setStatus('error');
          setResult(res.data);
        }
      })
      .catch((err) => {
        setStatus('error');
        setResult({ message: err.response?.data?.message || 'Xác thực giao dịch thất bại' });
      });
  }, [params]);

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <Panel className="p-8 text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto" />
            <h1 className="font-display text-2xl font-bold text-ink">Đang xác thực giao dịch VNPay…</h1>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h1 className="font-display text-2xl font-bold text-ink">Thanh toán VNPay thành công!</h1>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-1">
              <p>Mã đơn đặt phòng: <b>#{result.booking_id}</b></p>
              <p>Số tiền: <b>{formatVND(result.amount)}</b></p>
              <p>Mã giao dịch VNPay: <b>{result.transaction_code}</b></p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/profile"><Button>Xem đơn của tôi</Button></Link>
              <Link to="/"><Button variant="outline">Về trang chủ</Button></Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-14 h-14 text-red-600 mx-auto" />
            <h1 className="font-display text-2xl font-bold text-ink">Thanh toán chưa hoàn tất</h1>
            <p className="text-sm text-slate-600">{result?.message || 'Giao dịch bị hủy hoặc thất bại'}</p>
            <Link to="/"><Button variant="outline"><ArrowLeft className="w-4 h-4" /> Quay lại trang chủ</Button></Link>
          </>
        )}
      </Panel>
    </div>
  );
}
