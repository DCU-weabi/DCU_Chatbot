import RoleCard from "./RoleCard";
import styles from "./RoleSelect.module.css";

interface Props {
  onSelect: (role: "guest" | "student") => void;
}

export default function RoleSelect({ onSelect }: Props) {
  return (
    <div className={styles.container}>
      <RoleCard
        label="Guest"
        imageSrc="/img/guest.svg"
        onClick={() => onSelect("guest")}
      />
      <RoleCard
        label="Student"
        imageSrc="/img/student.svg"
        onClick={() => onSelect("student")}
      />
    </div>
  );
}