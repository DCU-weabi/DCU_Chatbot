import styles from "./ChatHistory.module.css";

interface Props {
  chats?: {
    id: number;
    content: string;
  }[];
}

export default function ChatHistory({ chats = [] }: Props) {
  return (
    <section className={styles.container}>
      <h1>Chat</h1>

      <div className={styles.list}>
        {chats.map((chat) => {
          const [title, description] = chat.content.split("\n");

          return (
            <div key={chat.id} className={styles.box}>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}