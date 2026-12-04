import React from 'react';
import styles from './CatalogCourseCard.module.scss';

export const CatalogCourseCard = ({ title, price = 'Бесплатно', onClick }) => {
  return (
    <div className={styles.catalogCard} onClick={onClick}>
      <div className={styles.titleWrapper}>
        <h3 className={styles.courseTitle}>{title}</h3>
      </div>
      <div className={styles.price}>{price}</div>
    </div>
  );
};

export default CatalogCourseCard;
