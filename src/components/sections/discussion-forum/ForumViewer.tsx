"use client";

import { createContext, useContext } from "react";

import {
  resolveForumPerson,
  type ForumPersonDisplay,
  type ForumViewer,
} from "@/lib/forum/anonymity";

const ForumViewerContext = createContext<ForumViewer | null>(null);

/** Logged-in viewer for the forum (null when logged out). Set in the forum layout. */
export function ForumViewerProvider({
  viewer,
  children,
}: {
  viewer: ForumViewer | null;
  children: React.ReactNode;
}) {
  return <ForumViewerContext.Provider value={viewer}>{children}</ForumViewerContext.Provider>;
}

export function useForumViewer(): ForumViewer | null {
  return useContext(ForumViewerContext);
}

/** Display name / photo for a forum member: the viewer's own, else Anonymous. */
export function useForumPerson(userId: string | null | undefined): ForumPersonDisplay {
  return resolveForumPerson(useForumViewer(), userId);
}

/** Name text for a forum member (usable from server components). */
export function ForumPersonName({
  userId,
  className,
}: {
  userId: string | null | undefined;
  className?: string;
}) {
  const { fullName } = useForumPerson(userId);
  return className ? <span className={className}>{fullName}</span> : <>{fullName}</>;
}
