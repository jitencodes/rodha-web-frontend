export type CategoryIncludedItem = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

export const CATEGORY_INCLUDED = {
  badge: "Your Edge",
  titleBefore: "What's Included",
  titleAccent: "in Your Prep",
  subtitle:
    "From foundation classes to mocks, mentorship, and daily practice — everything you need stays in one system.",
} as const;

/** Shared across category landings until CMS-driven copy is available. */
export const CATEGORY_INCLUDED_ITEMS: CategoryIncludedItem[] = [
  {
    id: "foundation-classes",
    title: "Rodha Foundation Classes",
    description:
      "Build rock-solid fundamentals with structured lectures that close concept gaps before you move to advanced problem-solving.",
    icon: "/assets/icons/book.svg",
  },
  {
    id: "daily-hw",
    title: "Daily HW Submission",
    description:
      "Stay consistent with daily homework that reinforces class learning and keeps accountability high every single day.",
    icon: "/assets/icons/check.svg",
  },
  {
    id: "afterclass-mentorship",
    title: "Rodha Afterclass Mentorship",
    description:
      "Get post-class guidance so doubts don’t pile up — mentors help you convert classroom takeaways into exam-ready skills.",
    icon: "/assets/icons/mentorship.svg",
  },
  {
    id: "daily-rcs",
    title: "Rodha Daily RCs",
    description:
      "Sharpen reading speed and comprehension with daily RCs designed to improve accuracy under timed exam pressure.",
    icon: "/assets/icons/guidance.svg",
  },
  {
    id: "sheets-multiverse",
    title: "Rodha Sheets Multiverse",
    description:
      "Practice across multiple sheet formats and difficulty levels so you master patterns, not just one question type.",
    icon: "/assets/icons/practice.svg",
  },
  {
    id: "topic-tests",
    title: "350+ Topic Tests / Sectionals",
    description:
      "Drill every topic with 350+ tests and sectionals, each backed by video solutions to learn from every miss.",
    icon: "/assets/icons/result-oriented.svg",
  },
  {
    id: "mocks",
    title: "50+ Mocks with Video Solutions",
    description:
      "Simulate the real exam with 50+ full mocks and detailed video solutions to refine strategy, speed, and stamina.",
    icon: "/assets/icons/star.svg",
  },
  {
    id: "gk-pi",
    title: "Regular GK / PI Classes",
    description:
      "Stay interview-ready with regular GK and PI sessions that build awareness, confidence, and structured answers.",
    icon: "/assets/icons/faculty.svg",
  },
  {
    id: "ptms",
    title: "Regular PTMs",
    description:
      "Track progress through regular parent–teacher meetings with clear feedback on strengths, gaps, and next steps.",
    icon: "/assets/icons/calendar.svg",
  },
  {
    id: "rodha-buddy",
    title: "Rodha Buddy Doubt Solving App",
    description:
      "Clear doubts anytime on Rodha Buddy — get quick, reliable support while you practice, revise, or prepare for mocks.",
    icon: "/assets/icons/ai-buddy.svg",
  },
];
