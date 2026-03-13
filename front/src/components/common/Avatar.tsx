import styles from "./Avatar.module.css";

interface Props {
  name: string;
}

export default function Avatar({ name }: Props) {
  return (
    <div className={styles.avatar}>
      {name.charAt(0)}
    </div>
  );
}