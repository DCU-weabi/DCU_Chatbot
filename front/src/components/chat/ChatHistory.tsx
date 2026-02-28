import styles from "./ChatHistory.module.css";

interface ChatItem {
  id: number;
  title: string;
  description: string;
}

interface Props {
  chats?: ChatItem[];
  onSelect: (id: number) => void;
}

export default function ChatHistory({ chats = [], onSelect }: Props) {
  return (
    <section className={styles.container}>
      <h1 className={styles.heading}>Chat</h1>

      <div className={styles.list}>
        {chats.map((chat) => (
          <div
            key={chat.id}
            className={styles.box}
            onClick={() => onSelect(chat.id)}   
          >
            <h3 className={styles.title}>{chat.title}</h3>
            <p className={styles.description}>{chat.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}