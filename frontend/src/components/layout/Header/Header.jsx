import { Link } from 'react-router-dom';
import styles from './Header.module.scss';
import logoSvg from '../../../assets/icons/logo.svg';

function Header({ account, onLoginClick }) {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <a href="/" className={styles.logo}>
          <img src={logoSvg} alt="Kira" className={styles.logoImg} />
        </a>

        <nav className={styles.nav}>
          <Link to="/#courses-section" className={styles.navLink}>
            Курсы
          </Link>
          <a href="#footer" className={styles.navLink}>
            Отзывы
          </a>
          <a href="#footer" className={styles.navLink}>
            Контакты
          </a>
        </nav>

        {account ? (
          <Link to="/profile" className={styles.accountLink} aria-label="Открыть профиль">
            <span className={styles.accountAvatar} aria-hidden="true">
              {account.login?.[0]?.toUpperCase()}
            </span>
            {account.login}
            <svg
              className={styles.accountChevron}
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="m2.5 4.5 3.5 3.5 3.5-3.5"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        ) : (
          <button type="button" className={styles.loginBtn} onClick={onLoginClick}>
            Войти
          </button>
        )}
      </div>
    </header>
  );
}

export default Header;
