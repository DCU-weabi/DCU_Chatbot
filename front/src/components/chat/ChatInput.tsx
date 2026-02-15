import { useState } from "react";
import styles from "./ChatInput.module.css";

interface Props {
  onSend: (msg: string) => void;
}

export default function ChatInput({ onSend }: Props) {
  const [text, setText] = useState("");

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.box}>
        <textarea
          className={styles.textarea}
          placeholder="무엇이든 물어보세요."
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={1}
        />

        <div className={styles.icons}>
          <button><img src="/icon/file_icon.svg" alt="file icon" /></button>
          <button><img src="/icon/emotion_icon.svg" alt="emotion icon" /></button>
          <button><img src="/icon/picture_icon.svg" alt="picture icon" /></button>
          <button><img src="/icon/write_icon.svg" alt="write icon" /></button>
        </div>

        <button className={styles.send} onClick={handleSend}>
          ▶
        </button>
      </div>
    </div>
  );
}
