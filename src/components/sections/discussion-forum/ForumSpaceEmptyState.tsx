import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Headset,
  Link2,
  Megaphone,
  MessagesSquare,
  SearchX,
  UserPlus,
} from "lucide-react";

import { FORUM_HOME_PATH, type ForumSpaceKind } from "@/lib/forum/paths";

const COURSES_PATH = "/courses";
const CONTACT_PATH = "/contact";

type ForumSpaceEmptyStateProps = {
  kind: ForumSpaceKind;
  /** Active search with no matches: show "no results" instead of onboarding. */
  search?: string;
  /** List page to go back to when clearing the search. */
  clearHref: string;
};

const COPY: Record<
  ForumSpaceKind,
  {
    noun: string;
    title: string;
    body: string;
    steps: { icon: typeof BookOpen; title: string; text: string }[];
  }
> = {
  "study-group": {
    noun: "groups",
    title: "You're not in any groups yet",
    body: "Groups are private chats for your batch: talk to mentors, share notes, send voice notes and clear doubts together.",
    steps: [
      {
        icon: GraduationCap,
        title: "Enrol in a course",
        text: "Batch groups come with your Rodha course.",
      },
      {
        icon: UserPlus,
        title: "Get added by your mentor",
        text: "Your mentor adds you once your batch starts.",
      },
      {
        icon: Link2,
        title: "Or use an invite link",
        text: "Open a group invite link to join it directly.",
      },
    ],
  },
  channel: {
    noun: "channels",
    title: "No channels for you yet",
    body: "Channels bring announcements, class schedules and updates from the Rodha team, so you never miss what matters for your course.",
    steps: [
      {
        icon: GraduationCap,
        title: "Enrol in a course",
        text: "Each course has its own announcement channels.",
      },
      {
        icon: Megaphone,
        title: "Added automatically",
        text: "Your course channels appear here once you're enrolled.",
      },
      {
        icon: Headset,
        title: "Missing one?",
        text: "Contact support and we'll add you.",
      },
    ],
  },
};

/**
 * Empty Groups / Channels list: explains how students get in and offers
 * "Explore courses" + "Contact support". With an active search it shows a
 * compact "no matches" state instead.
 */
export function ForumSpaceEmptyState({ kind, search, clearHref }: ForumSpaceEmptyStateProps) {
  const copy = COPY[kind];
  const Icon = kind === "channel" ? Megaphone : MessagesSquare;

  if (search) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
          <SearchX className="size-6" aria-hidden />
        </span>
        <div>
          <p className="text-body font-semibold text-neutral-900">
            No {copy.noun} match “{search}”
          </p>
          <p className="mt-1 text-body-sm text-neutral-600">Check the spelling or try a shorter name.</p>
        </div>
        <Link
          href={clearHref}
          className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-white px-3.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-orange-300 hover:text-orange-600"
        >
          Show all {copy.noun}
        </Link>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden px-4 py-10 sm:px-8 sm:py-14">
      {/* Soft backdrop */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-orange-50 to-transparent"
        aria-hidden
      />

      <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
        <span className="relative inline-flex size-16 items-center justify-center rounded-2xl bg-white text-orange-500 shadow-[0_10px_30px_rgba(249,115,22,0.18)] ring-1 ring-orange-100">
          <Icon className="size-8" aria-hidden />
          <span className="absolute -right-1.5 -top-1.5 inline-flex size-6 items-center justify-center rounded-full bg-orange-500 text-white ring-2 ring-white">
            <UserPlus className="size-3.5" aria-hidden />
          </span>
        </span>

        <h2 className="mt-5 text-h3 font-bold text-neutral-900">{copy.title}</h2>
        <p className="mt-2 max-w-lg text-body-sm leading-relaxed text-neutral-600">{copy.body}</p>

        <ol className="mt-7 grid w-full gap-3 text-left sm:grid-cols-3">
          {copy.steps.map(({ icon: StepIcon, title, text }, index) => (
            <li
              key={title}
              className="flex gap-3 rounded-xl border border-section-beige bg-white p-3.5 sm:flex-col sm:gap-2"
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600">
                <StepIcon className="size-4.5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-body-sm font-semibold text-neutral-900">
                  <span className="sr-only">Step {index + 1}: </span>
                  {title}
                </p>
                <p className="mt-0.5 text-caption leading-relaxed text-neutral-600">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-7 flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          <Link
            href={COURSES_PATH}
            className="btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-body-sm font-semibold"
          >
            <BookOpen className="size-4" aria-hidden />
            Explore courses
          </Link>
          <Link
            href={CONTACT_PATH}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-orange-300 bg-white px-5 text-body-sm font-semibold text-orange-600 transition-colors hover:bg-orange-50"
          >
            <Headset className="size-4" aria-hidden />
            Contact support
          </Link>
        </div>

        <Link
          href={FORUM_HOME_PATH}
          className="mt-5 inline-flex items-center gap-1 text-caption font-semibold text-neutral-500 transition-colors hover:text-orange-600"
        >
          Meanwhile, browse the open forum
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
