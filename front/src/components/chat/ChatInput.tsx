import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import styles from "./ChatInput.module.css";

interface Props {
  onSend: (
    text: string,
    files?: File[],
    language?: string,
  ) => void;
}

interface PreviewFile {
  file: File;
  preview?: string;
}

export default function ChatInput({ onSend }: Props) {
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [files, setFiles] = useState<PreviewFile[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const { t, i18n } = useTranslation("sidebar");

  const handleSend = () => {
    if (!text.trim() && files.length === 0) return;

    onSend(
      text,
      files.map((item) => item.file),
      i18n.language
    );

    files.forEach((item) => {
      if (item.preview) {
        URL.revokeObjectURL(item.preview);
      }
    });

    setText("");
    setFiles([]);
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
  }, [text]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.currentTarget.files;
    if (!fileList) return;

    const selected = Array.from(fileList).map((file) => ({
      file,
      preview: file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined,
    }));

    setFiles((prev) => [...prev, ...selected]);
    e.currentTarget.value = "";
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => {
      const fileToRemove = prev[index];
      if (fileToRemove.preview) {
        URL.revokeObjectURL(fileToRemove.preview);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleEmojiClick = (emoji: string) => {
    setText((prev) => prev + emoji);
    setShowEmoji(false);
  };

  useEffect(() => {
    return () => {
      files.forEach((item) => {
        if (item.preview) {
          URL.revokeObjectURL(item.preview);
        }
      });
    };
  }, [files]);

  return (
    <div className={styles.wrapper}>
      {files.length > 0 && (
        <div className={styles.preview}>
          {files.map((item, index) => (
            <div key={index} className={styles.fileItem}>
              {item.preview ? (
                <img
                  src={item.preview}
                  alt="preview"
                  className={styles.thumbnail}
                />
              ) : (
                <div className={styles.fileIcon}>📄</div>
              )}

              <span className={styles.fileName}>{item.file.name}</span>

              <button
                className={styles.removeBtn}
                onClick={() => handleRemoveFile(index)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      <div className={styles.box}>
        <textarea
          ref={textareaRef}
          className={styles.textarea}
          value={text}
          placeholder={t("placeholder")}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          rows={1}
        />

        <div className={styles.icons}>
          <button onClick={() => fileInputRef.current?.click()}>
            <img src="/icon/file_icon.svg" alt={t("file")} />
          </button>
          <button onClick={() => setShowEmoji((prev) => !prev)}>
            <img src="/icon/emotion_icon.svg" alt={t("emotion")} />
          </button>
          <button onClick={() => imageInputRef.current?.click()}>
            <img src="/icon/picture_icon.svg" alt={t("picture")} />
          </button>
        </div>

        <button
          onClick={handleSend}
          disabled={!text.trim() && files.length === 0}
          className={styles.sendBtn}
        >
          <img src="/icon/send_icon.svg" alt={t("send")} />
        </button>

        <input
          type="file"
          ref={fileInputRef}
          style={{ display: "none" }}
          multiple
          onChange={handleFileSelect}
        />

        <input
          type="file"
          ref={imageInputRef}
          style={{ display: "none" }}
          accept="image/*"
          multiple
          onChange={handleFileSelect}
        />
        {showEmoji && (
          <div className={styles.emojiPicker}>
            {["😀", "😂", "😍", "👍", "🔥", "🎓"].map((emoji) => (
              <span key={emoji} onClick={() => handleEmojiClick(emoji)}>
                {emoji}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

}