import styles from "./Card.module.css";

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export default function Card({ children, ...rest }: Props) {
  return (
    <div className={styles.card} {...rest}>
      {children}
    </div>
  );
}