import styles from "./FaqPanel.module.css";

interface Props {
  title: string;
}

export default function FaqItem({ title }: Props) {
  return <button className={styles.item}>{title}</button>;
}