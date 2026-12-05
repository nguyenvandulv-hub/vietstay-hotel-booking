import { useEffect, useState } from 'react';
import api from './api';

// Tải danh sách có phân trang / tìm kiếm / lọc / sắp xếp từ API
export function useApiList(url, params = {}) {
  const [state, setState] = useState({
    data: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
    loading: true,
    error: null,
  });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(params);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    api
      .get(url, { params })
      .then((res) => {
        if (!alive) return;
        const data = res.data.data || [];
        setState({
          data,
          pagination: res.data.pagination || { page: 1, totalPages: 1, total: data.length },
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        if (!alive) return;
        setState((s) => ({
          ...s,
          loading: false,
          error: err.response?.data?.message || 'Không tải được dữ liệu',
        }));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, key, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}
