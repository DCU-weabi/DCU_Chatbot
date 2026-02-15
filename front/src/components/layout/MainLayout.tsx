import Header from "./Header";
import Sidebar from "./sidebar";
import styles from "./MainLayout.module.css";

interface Props {
  children: React.ReactNode;
}

export default function MainLayout({ children }: Props) {
  return (
    <div className={styles.layout}>
      <Header isLogin={false} />
      <div className={styles.body}>
        <Sidebar />
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </div>
  );
}