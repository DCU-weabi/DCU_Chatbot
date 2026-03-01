import Header from "./Header";
import Sidebar from "./Sidebar";
import styles from "./MainLayout.module.css";

interface Props {
  children: React.ReactNode;
  onNewChat?: () => void;
  totalCount?: number;
}

export default function MainLayout({
  children,
  onNewChat,
  totalCount,
}: Props) {
  return (
    <div className={styles.layout}>
      <Header />
      <div className={styles.body}>
        <Sidebar
          onNewChat={onNewChat}
          totalCount={totalCount}
        />
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </div>
  );
}