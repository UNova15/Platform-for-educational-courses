import { useEffect, useState } from 'react';
import { request } from '../api/apiClient';
import { AUTH_EVENT, getToken } from '../utils/auth';

export default function useOwnedCourseIds() {
  const [tick, setTick] = useState(0);
  const [ids, setIds] = useState([]);

  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    window.addEventListener(AUTH_EVENT, handler);
    return () => window.removeEventListener(AUTH_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!getToken()) return undefined;
    let isCancelled = false;

    request('/owned/courses')
      .then((list) => {
        if (!isCancelled) setIds((list || []).map((c) => String(c.id)));
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [tick]);

  return getToken() ? ids : [];
}
