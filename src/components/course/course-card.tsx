import Image from "next/image";
import Link from "next/link";
import { BookOpen, Clock, Globe, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatRelativeDate } from "@/lib/utils";

export interface CourseCardData {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  duration: string;
  chapterCount: number;
  bannerUrl?: string | null;
  isPublished?: boolean;
  createdAt?: string | Date;
  authorName?: string;
}

export function CourseCard({
  course,
  href,
  showVisibility = false,
}: {
  course: CourseCardData;
  href: string;
  showVisibility?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
    >
      <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-indigo-600 via-slate-800 to-slate-900">
        {course.bannerUrl && (
          <Image
            src={course.bannerUrl}
            alt={course.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover opacity-80 transition duration-300 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <Badge variant="indigo" className="bg-white/95">
            {course.category}
          </Badge>
        </div>
        {showVisibility && (
          <div className="absolute right-3 top-3">
            {course.isPublished ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[11px] font-medium text-white">
                <Globe className="h-3 w-3" /> Published
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-slate-100">
                <Lock className="h-3 w-3" /> Draft
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-base font-semibold text-slate-900 group-hover:text-indigo-600">
          {course.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600">
          {course.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              {course.chapterCount} ch
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {course.duration}
            </span>
          </div>
          <span className="capitalize">
            {course.authorName
              ? course.authorName
              : course.createdAt
                ? formatRelativeDate(course.createdAt)
                : course.difficulty}
          </span>
        </div>
      </div>
    </Link>
  );
}
