/**
 * Mock data standing in for the API Gateway until the services are wired up.
 * Shapes use the real domain enums so swapping in React Query fetches later
 * is a drop-in replacement (see `api.ts`).
 */
import { CefrLevel, PartOfSpeech } from "@duancanhan/types";
import type {
  ActivityItem,
  QuizQuestion,
  Topic,
  UploadRecord,
  VocabularyCard,
} from "./types";

export const currentUser = {
  name: "Alex Chen",
  email: "alex.chen@example.com",
  streakDays: 7,
  wordsMastered: 1240,
  reviewsDue: 15,
  dailyGoal: 20,
  targetCefr: CefrLevel.B2,
};

const aiWords: VocabularyCard[] = [
  {
    id: "w-algorithm",
    word: "Algorithm",
    ipa: "/ˈæl.ɡə.rɪ.ðəm/",
    stress: "ˈæl",
    partOfSpeech: PartOfSpeech.Noun,
    cefrLevel: CefrLevel.B2,
    vietnameseMeaning:
      "Thuật toán, một tập hợp các quy tắc hoặc hướng dẫn được cung cấp cho máy tính để giúp nó giải quyết vấn đề.",
    exampleSentence:
      "The new algorithm significantly improved search results accuracy.",
  },
  {
    id: "w-heuristic",
    word: "Heuristic",
    ipa: "/hjuˈrɪs.tɪk/",
    stress: "ˈrɪs",
    partOfSpeech: PartOfSpeech.Adjective,
    cefrLevel: CefrLevel.C1,
    vietnameseMeaning:
      "(Phương pháp) tự tìm tòi, khám phá dựa trên kinh nghiệm thay vì theo một quy tắc cứng nhắc.",
    exampleSentence:
      "Antivirus software uses heuristic analysis to detect unknown viruses.",
  },
  {
    id: "w-inference",
    word: "Inference",
    ipa: "/ˈɪn.fər.əns/",
    stress: "ˈɪn",
    partOfSpeech: PartOfSpeech.Noun,
    cefrLevel: CefrLevel.C1,
    vietnameseMeaning:
      "Suy luận, kết luận rút ra từ bằng chứng và lập luận thay vì từ phát biểu trực tiếp.",
    exampleSentence:
      "The model performs inference in milliseconds on modern hardware.",
  },
  {
    id: "w-neural",
    word: "Neural",
    ipa: "/ˈnjʊə.rəl/",
    stress: "ˈnjʊə",
    partOfSpeech: PartOfSpeech.Adjective,
    cefrLevel: CefrLevel.B2,
    vietnameseMeaning:
      "Thuộc về nơ-ron hoặc hệ thần kinh; trong AI chỉ các mạng mô phỏng não bộ.",
    exampleSentence:
      "A neural network learns patterns directly from raw data.",
  },
];

export const topics: Topic[] = [
  {
    id: "ai-basics",
    title: "Artificial Intelligence Basics",
    category: "Technology & Science",
    description:
      "Core vocabulary required to understand modern AI concepts, machine learning principles, and neural network architectures.",
    wordCount: 45,
    mastery: 62,
    icon: "ai",
    words: aiWords,
  },
  {
    id: "biology-1",
    title: "Biology Chapter 1",
    category: "Science",
    description: "Cellular structures and functions.",
    wordCount: 42,
    mastery: 38,
    icon: "biology",
    words: [],
  },
  {
    id: "tech-news",
    title: "Tech News Weekly",
    category: "Technology",
    description: "AI advancements and quantum computing.",
    wordCount: 18,
    mastery: 81,
    icon: "tech",
    words: [],
  },
  {
    id: "travel",
    title: "Travel Conversational",
    category: "Lifestyle",
    description: "Airport, hotel, and restaurant phrases.",
    wordCount: 120,
    mastery: 54,
    icon: "travel",
    words: [],
  },
];

export function getTopic(id: string): Topic | undefined {
  return topics.find((t) => t.id === id);
}

/** Flat deck used by Study Mode. */
export const studyDeck: VocabularyCard[] = [
  {
    id: "s-ephemeral",
    word: "Ephemeral",
    ipa: "/ɪˈfem.ər.əl/",
    stress: "ˈfem",
    partOfSpeech: PartOfSpeech.Adjective,
    cefrLevel: CefrLevel.C1,
    vietnameseMeaning: "Phù du, chóng tàn, tồn tại trong thời gian rất ngắn.",
    exampleSentence: "Social media fame is often ephemeral.",
  },
  ...aiWords,
];

export const quizQuestions: QuizQuestion[] = [
  {
    id: "q1",
    prompt: "The new _______ drastically improved system performance during peak hours.",
    blankAnswer: "algorithm",
    options: [
      { id: "a", label: "Bandwidth" },
      { id: "b", label: "Interface" },
      { id: "c", label: "Algorithm" },
      { id: "d", label: "Monitor" },
    ],
    correctOptionId: "c",
    explanation:
      "An algorithm is a set of instructions designed to perform a specific task. Optimizing algorithms is a primary way developers improve software speed and efficiency.",
  },
  {
    id: "q2",
    prompt: "Antivirus software uses _______ analysis to detect previously unknown threats.",
    blankAnswer: "heuristic",
    options: [
      { id: "a", label: "Heuristic" },
      { id: "b", label: "Static" },
      { id: "c", label: "Linear" },
      { id: "d", label: "Manual" },
    ],
    correctOptionId: "a",
    explanation:
      "Heuristic analysis evaluates behaviour and characteristics rather than matching known signatures, letting it flag threats it has never seen before.",
  },
];

export const recentUploads: UploadRecord[] = [
  {
    id: "u1",
    fileName: "Business_Negotiation_Vocab.docx",
    fileType: "docx",
    status: "done",
    wordCount: 120,
  },
  {
    id: "u2",
    fileName: "El_Quijote_Chapter_1.pdf",
    fileType: "pdf",
    status: "failed",
    error: "File too large",
  },
  {
    id: "u3",
    fileName: "Marketing_Strategy_Q3.pptx",
    fileType: "pptx",
    status: "done",
    wordCount: 45,
  },
];

export const activityFeed: ActivityItem[] = [
  {
    id: "a1",
    kind: "achievement",
    title: "Achievement Unlocked",
    detail: "7-day streak reached! Keep the momentum going.",
    timeAgo: "2h ago",
  },
  {
    id: "a2",
    kind: "review-due",
    title: "Spaced Repetition Due",
    detail: "15 cards from 'AI Basics' are ready for review.",
    timeAgo: "5h ago",
  },
  {
    id: "a3",
    kind: "upload",
    title: "Document Processed",
    detail: "'Marketing_Strategy_Q3.pptx' added 45 new words.",
    timeAgo: "1d ago",
  },
];
