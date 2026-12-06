import { Link } from 'react-router-dom';
import styles from './Header.module.scss';
import logoSvg from '../../../assets/icons/logo.svg';
import { useAuth } from '../../../hooks/useAuth';
import UserMenu from '../../UserMenu/UserMenu';

function Header({ onLoginClick }) {
  const { isAuth } = useAuth();

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link to="/" className={styles.logo}>
          <img src={logoSvg} alt="Kira" className={styles.logoImg} />
        </Link>

        <nav className={styles.nav}>
          <Link to="/#courses-section" className={styles.navLink}>
            Курсы
          </Link>
          <Link to="/#footer" className={styles.navLink}>
            Отзывы
          </Link>
          <Link to="/#footer" className={styles.navLink}>
            Контакты
          </Link>
        </nav>

        {isAuth ? (
          <UserMenu />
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
