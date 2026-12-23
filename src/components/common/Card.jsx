function Card({ children, className = '' }) {
  return <section className={`surface-card p-6 ${className}`}>{children}</section>;
}

export default Card;
