import { useState } from "react";
import styles from "./FaqItem.module.css";
import type { FaqItemType } from "@/types/faq";

interface Props {
  item: FaqItemType;
}

export default function FaqItem({ item }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.item}>
      <div
        className={styles.question}
        onClick={() => setOpen((prev) => !prev)}
      >
        {item.question}
        <span className={`${styles.arrow} ${open ? styles.rotate : ""}`}>
          ▼
        </span>
      </div>

      {open && (
        <div className={styles.answer}>
          {item.answer}
        </div>
      )}
    </div>
  );
}