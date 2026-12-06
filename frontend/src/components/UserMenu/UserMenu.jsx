import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import styles from './UserMenu.module.scss';

export default function UserMenu() {
  const { user } = useAuth();
  const login = user?.login || 'Профиль';
  const letter = login.charAt(0).toUpperCase();

  return (
    <div className={styles.wrapper}>
      <button type="button" className={styles.bell} aria-label="Уведомления">
        <svg
          width="20"
          height="18"
          viewBox="0 0 36 33"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M27 11C27 8.81196 26.0518 6.71354 24.364 5.16637C22.6761 3.61919 20.3869 2.75 18 2.75C15.6131 2.75 13.3239 3.61919 11.636 5.16637C9.94821 6.71354 9 8.81196 9 11C9 20.625 4.5 23.375 4.5 23.375H31.5C31.5 23.375 27 20.625 27 11Z"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20.5962 28.875C20.3325 29.2917 19.954 29.6376 19.4986 29.8781C19.0432 30.1186 18.5268 30.2451 18.0012 30.2451C17.4757 30.2451 16.9593 30.1186 16.5039 29.8781C16.0485 29.6376 15.67 29.2917 15.4062 28.875"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Link to="/profile" className={styles.user}>
        <span className={styles.avatar}>{letter}</span>
        <span className={styles.name}>{login}</span>
        <svg
          className={styles.chevron}
          width="10"
          height="6"
          viewBox="0 0 14 8"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1 1L7 7L13 1"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Link>
    </div>
  );
}
