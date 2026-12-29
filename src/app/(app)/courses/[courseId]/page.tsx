"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Lock,
  Play,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { ChapterContentData, CourseOutlineData } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CourseRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  duration: string;
  isPublished: boolean;
  bannerUrl: string | null;
  outlineJson: CourseOutlineData;
}

interface ChapterRecord {
  id: string;
  chapterIndex: number;
  title: string;
  summary: string;
  durationMinutes: number;
  contentJson: ChapterContentData | null;
  videoId: string | null;
}

export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const courseId = params.courseId;

  const [course, setCourse] = useState<CourseRecord | null>(null);
  const [chapters, setChapters] = useState<ChapterRecord[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [updatingPublish, setUpdatingPublish] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}`);
      const data = (await res.json()) as {
        course?: CourseRecord;
        chapters?: ChapterRecord[];
        isOwner?: boolean;
        error?: string;
      };
      if (!res.ok || !data.course) {
        throw new Error(data.error ?? "Failed to load course.");
      }
      setCourse(data.course);
      setChapters(data.chapters ?? []);
      setIsOwner(Boolean(data.isOwner));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading course.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleGenerateContent = async () => {
    setGenerating(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/chapters/generate`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        results?: Array<{ status: string }>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to generate chapters.");
      }
      const okCount = (data.results ?? []).filter(
        (r) => r.status === "generated",
      ).length;
      setMessage(
        `Generated content for ${okCount}/${chapters.length} chapter(s).`,
      );
      await loadCourse();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!course) return;
    setUpdatingPublish(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !course.isPublished }),
      });
      const data = (await res.json()) as {
        course?: CourseRecord;
        error?: string;
      };
      if (!res.ok || !data.course) {
        throw new Error(data.error ?? "Failed to update visibility.");
      }
      setCourse(data.course);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setUpdatingPublish(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this course permanently? This cannot be undone.")) {
      return;
    }
    const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading course...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error ?? "Course not found."}
      </div>
    );
  }

  const generatedCount = chapters.filter((c) => c.contentJson !== null).length;

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      {/* Hero Banner Card */}
      <Card className="overflow-hidden">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="p-6 md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo">{course.category}</Badge>
              <Badge className="capitalize">{course.difficulty}</Badge>
              <Badge variant={course.isPublished ? "emerald" : "default"}>
                {course.isPublished ? (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Published
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" /> Draft
                  </span>
                )}
              </Badge>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {course.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {course.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                {chapters.length} chapters ({generatedCount} generated)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {course.duration}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/courses/${course.id}/learn`}>
                <Button>
                  <Play className="h-4 w-4" />
                  Start learning
                </Button>
              </Link>
              {isOwner && (
                <>
                  <Button
                    variant="secondary"
                    onClick={handleGenerateContent}
                    disabled={generating}
                  >
                    {generating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating lessons...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        {generatedCount === chapters.length && chapters.length > 0
                          ? "Regenerate lessons"
                          : "Generate chapter lessons"}
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleTogglePublish}
                    disabled={updatingPublish}
                  >
                    {course.isPublished ? "Unpublish" : "Publish"}
                  </Button>
                  <Button variant="ghost" onClick={handleDelete}>
                    <Trash2 className="h-4 w-4 text-rose-600" />
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="relative min-h-[180px] bg-gradient-to-br from-indigo-600 to-slate-900">
            {course.bannerUrl && (
              <Image
                src={course.bannerUrl}
                alt={course.title}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            )}
          </div>
        </div>
      </Card>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Prerequisites */}
      {course.outlineJson.prerequisites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prerequisites</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-2">
              {course.outlineJson.prerequisites.map((item) => (
                <li
                  key={item}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Syllabus */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Course Syllabus
        </h2>
        {chapters.map((chapter) => (
          <Card key={chapter.id}>
            <CardContent className="flex flex-col justify-between gap-3 pt-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-600">
                    CH {chapter.chapterIndex + 1}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {chapter.title}
                  </h3>
                  {chapter.contentJson && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  )}
                </div>
                <p className="text-sm text-slate-600">{chapter.summary}</p>
              </div>
              <span className="shrink-0 text-xs font-medium text-slate-500">
                {chapter.durationMinutes} min
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
