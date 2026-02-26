import styles from "./MyChatList.module.css";

const dummyChats = [
  "졸업학점 관련 질문",
  "봉사활동 신청 방법",
  "기숙사 외박 신청 방법",
  "학과사무실 위치",
  "균형교양 교과목",
  "성적증명서 발급 방법",
];

export default function LeftPanel() {
  return (
    <aside className={styles.panel}>
      <h3>내 채팅</h3>
      <ul>
        {dummyChats.map((chat) => (
          <li key={chat}>{chat}</li>
        ))}
      </ul>
    </aside>
  );
}
