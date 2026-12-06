import { useEffect, useState } from 'react';

export default function useEnrolledCourseIds() {
  const [ids, setIds] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token') || localStorage.getItem('accessToken');

    if (!token) {
      setIsLoaded(true);
      return undefined;
    }

    let isCancelled = false;

    fetch('/api/learning/courses', { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => {
        if (!isCancelled) setIds(Array.isArray(data) ? data.map((c) => String(c.id)) : []);
      })
      .catch(() => {})
      .finally(() => {
        if (!isCancelled) setIsLoaded(true);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  return { enrolledIds: ids, isLoaded };
}