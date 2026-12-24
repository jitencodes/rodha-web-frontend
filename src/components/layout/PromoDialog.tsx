"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useSelectedWebsiteCategory } from "@/hooks/useSelectedWebsiteCategory";
import type { WebsiteCategoryViewModel } from "@/lib/api/modules/categories/types";
import type {
  PromotionalBannerGroupViewModel,
  PromotionalBannerViewModel,
} from "@/lib/api/modules/promotional-banner/types";
import { examYearSelectOptions } from "@/data/account/profile-options";
import {
  isBlockedPhoneKey,
  NAME_MAX_LENGTH,
  PHONE_LENGTH,
  sanitizeNameInput,
  sanitizePhoneInput,
  validateEmail,
  validateExam,
  validateExamYear,
  validateName,
  validatePhone,
} from "@/lib/form-validation";
import { PROMO_SHOWN_KEY, rememberNow, wasStoredWithinDay } from "@/lib/site-prompts";
import { submitLead } from "@/lib/submit-lead";
import { cn } from "@/lib/utils";

const VIDEO_AUTOPLAY_DELAY_MS = 1500;

interface PromoDialogProps {
  groups: PromotionalBannerGroupViewModel[];
  delayMs: number;
  intervalMs: number;
  isLoggedIn: boolean;
  categories: WebsiteCategoryViewModel[];
}

function categorySlugFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/category\/([^/]+)/);
  return match?.[1]?.trim().toLowerCase() || null;
}

function bannersForVertical(
  groups: PromotionalBannerGroupViewModel[],
  categoryId: number | null,
  slug: string | null
): PromotionalBannerViewModel[] {
  if (groups.length === 1 && groups[0]?.websiteCategoryId == null) {
    return groups[0].banners;
  }
  const match = groups.find((group) => {
    if (slug && group.websiteCategorySlug === slug) return true;
    if (categoryId != null && group.websiteCategoryId === categoryId) return true;
    return false;
  });
  return match?.banners ?? [];
}

export function PromoDialog({
  groups,
  delayMs,
  intervalMs,
  isLoggedIn,
  categories,
}: PromoDialogProps) {
  const pathname = usePathname();
  const pathSlug = categorySlugFromPath(pathname);
  const { selectedId, hasPreference } = useSelectedWebsiteCategory({
    pathnameSlug: pathSlug,
  });
  const verticalKey = `${pathSlug ?? ""}:${pathSlug || hasPreference ? selectedId : ""}`;
  const banners = bannersForVertical(
    groups,
    pathSlug || hasPreference ? selectedId : null,
    pathSlug
  );
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [carouselKey, setCarouselKey] = useState(verticalKey);
  if (carouselKey !== verticalKey) {
    setCarouselKey(verticalKey);
    setIndex(0);
  }
  const safeIndex = banners.length ? index % banners.length : 0;
  const popup = banners[safeIndex] ?? null;

  useEffect(() => {
    if (banners.length === 0 || wasStoredWithinDay(PROMO_SHOWN_KEY)) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        // Never compete with an open dialog (e.g. the checkout sidebar).
        if (document.querySelector('[aria-modal="true"]')) {
          schedule();
          return;
        }
        rememberNow(PROMO_SHOWN_KEY);
        setOpen(true);
      }, delayMs);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [banners.length, delayMs]);

  useEffect(() => {
    if (!open || banners.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % banners.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [open, banners.length, intervalMs]);

  if (!open || !popup) return null;

  function close() {
    rememberNow(PROMO_SHOWN_KEY);
    setOpen(false);
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/70"
        aria-label="Close promotion"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={popup.title}
        className={cn(
          "relative max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white text-neutral-900 shadow-2xl",
          isLoggedIn ? "max-w-3xl" : "max-w-5xl"
        )}
      >
        <button
          type="button"
          onClick={close}
          className="absolute top-3 right-3 z-10 inline-flex size-9 items-center justify-center rounded-full bg-black/60 text-white"
          aria-label="Close promotion"
        >
          <X className="size-4" />
        </button>
        <div
          className={cn(
            "grid",
            !isLoggedIn && "lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]"
          )}
        >
          <div className="relative">
            <PromoMedia key={popup.id} popup={popup} />
            {banners.length > 1 ? (
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                {banners.map((banner, bannerIndex) => (
                  <button
                    key={banner.id}
                    type="button"
                    aria-label={`Show promotion ${bannerIndex + 1}`}
                    aria-current={bannerIndex === safeIndex}
                    onClick={() => setIndex(bannerIndex)}
                    className={cn(
                      "size-2.5 rounded-full",
                      bannerIndex === safeIndex
                        ? "bg-white ring-1 ring-black/40"
                        : "bg-white/60 ring-1 ring-black/25"
                    )}
                  />
                ))}
              </div>
            ) : null}
          </div>
          {!isLoggedIn ? (
            <PromoLeadForm
              categories={categories}
              banner={popup}
              onSuccess={close}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function openExternal(url: string | null) {
  if (!url?.trim()) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

function PromoMedia({ popup }: { popup: PromotionalBannerViewModel }) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (popup.mediaType !== "VIDEO" || !popup.youtubeId) return;
    const timer = window.setTimeout(() => setPlaying(true), VIDEO_AUTOPLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [popup.mediaType, popup.youtubeId]);

  if (popup.mediaType === "VIDEO" && popup.youtubeId) {
    const watchUrl =
      popup.link ||
      popup.youtubeUrl ||
      `https://www.youtube.com/watch?v=${popup.youtubeId}`;

    return (
      <button
        type="button"
        className="relative aspect-video w-full cursor-pointer overflow-hidden bg-black text-left"
        aria-label={`${popup.title} — open video`}
        onClick={() => openExternal(watchUrl)}
      >
        {playing ? (
          <iframe
            title={popup.title}
            src={`https://www.youtube.com/embed/${popup.youtubeId}?autoplay=1&mute=1&rel=0&playsinline=1`}
            className="pointer-events-none h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={popup.imageUrl ?? `https://img.youtube.com/vi/${popup.youtubeId}/hqdefault.jpg`}
            alt={popup.title}
            className="h-auto w-full object-contain"
          />
        )}
      </button>
    );
  }

  if (!popup.imageUrl) return null;

  const media = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={popup.imageUrl}
      alt={popup.title}
      className="h-auto w-full object-contain my-auto"
    />
  );

  if (popup.link) {
    return (
      <a
        href={popup.link}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex min-h-[220px] items-center justify-center bg-neutral-100"
        aria-label={`${popup.title} — open link`}
      >
        {media}
      </a>
    );
  }

  return <div className="relative min-h-[220px] flex items-center justify-center bg-neutral-100">{media}</div>;
}

function PromoLeadForm({
  categories,
  banner,
  onSuccess,
}: {
  categories: WebsiteCategoryViewModel[];
  banner: PromotionalBannerViewModel;
  onSuccess: () => void;
}) {
  const yearOptions = useMemo(() => examYearSelectOptions(), []);
  const examOptions = categories.map((category) => ({
    value: category.id,
    label: category.menuLabel || category.name,
  }));
  const [exam, setExam] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [examYear, setExamYear] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const yearError =
      validateExamYear(examYear, true) ||
      (yearOptions.some((option) => option.value === examYear)
        ? undefined
        : "Please select an exam year.");
    const nextErrors = {
      exam: validateExam(exam),
      name: validateName(name),
      phone: validatePhone(phone),
      email: validateEmail(email),
      examYear: yearError,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    setErrorMessage("");
    const selectedCategoryId = Number.parseInt(exam, 10);
    const bannerMatchesVertical =
      banner.websiteCategoryId != null &&
      Number.isFinite(selectedCategoryId) &&
      selectedCategoryId === banner.websiteCategoryId;
    const result = await submitLead({
      formType: "lead-capture",
      name: name.trim(),
      phone,
      email: email.trim(),
      exam,
      examYear,
      promotionalBannerId: bannerMatchesVertical ? banner.id : undefined,
    });
    setLoading(false);
    if (!result.ok) {
      setErrorMessage(result.error || "Unable to submit your details.");
      return;
    }
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 p-5 sm:p-6">
      <h2 className="text-h4 font-semibold">Start your preparation</h2>
      <p className="text-body-sm text-neutral-600">
        Tell us your exam and we will help you pick the right course.
      </p>
      <DropdownSelect
        aria-label="Exam"
        placeholder="Exam"
        value={exam}
        onChange={setExam}
        options={examOptions}
        variant="light"
        error={errors.exam}
        triggerWidth="full"
      />
      <Input
        variant="light"
        placeholder="Name"
        value={name}
        maxLength={NAME_MAX_LENGTH}
        onChange={(event) => setName(sanitizeNameInput(event.target.value))}
        error={errors.name}
        autoComplete="name"
      />
      <Input
        variant="light"
        placeholder="Mobile"
        value={phone}
        inputMode="numeric"
        maxLength={PHONE_LENGTH}
        onKeyDown={(event) => {
          if (isBlockedPhoneKey(event.key)) event.preventDefault();
        }}
        onChange={(event) => setPhone(sanitizePhoneInput(event.target.value))}
        error={errors.phone}
        autoComplete="tel"
      />
      <Input
        variant="light"
        type="email"
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errors.email}
        autoComplete="email"
      />
      <DropdownSelect
        aria-label="Exam year"
        placeholder="Exam year"
        value={examYear}
        onChange={setExamYear}
        options={yearOptions}
        variant="light"
        error={errors.examYear}
        triggerWidth="full"
      />
      {errorMessage ? (
        <p className="text-body-sm text-red-600">{errorMessage}</p>
      ) : null}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Submitting..." : "Submit"}
      </Button>
    </form>
  );
}
