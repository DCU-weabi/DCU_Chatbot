import FaqItem from "./FaqItem";

const FAQS = [
  "입학 원서 제출 기간 안내",
  "작년 등급컷 안내",
  "학교 교내 지도",
  "면접 일정 확인",
];

export default function FaqList() {
  return (
    <>
      {FAQS.map((q) => (
        <FaqItem key={q} title={q} />
      ))}
    </>
  );
}