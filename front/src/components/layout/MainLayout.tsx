import { useState } from "react";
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
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className={styles.layout}>
       <Header onMenuClick={() => setSidebarOpen(true)} />
      <div className={styles.body}>
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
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