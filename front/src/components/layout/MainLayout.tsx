import Header from "./Header";
import Sidebar from "./Sidebar";
import styles from "./MainLayout.module.css";

interface Props {
  children: React.ReactNode;
}

export default function MainLayout({ children }: Props) {
  return (
    <div className={styles.layout}>
      <Header/>
      <div className={styles.body}>
        <Sidebar />
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </div>
  );
}