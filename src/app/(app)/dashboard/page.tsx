"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Globe, Loader2, PlusCircle, Sparkles } from "lucide-react";
import { CourseCard, type CourseCardData } from "@/components/course/course-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardPage() {
  const [courses, setCourses] = useState<CourseCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/courses")
      .then(async (res) => {
        const data = (await res.json()) as {
          courses?: CourseCardData[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? "Failed to load courses.");
        if (active) setCourses(data.courses ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const publishedCount = courses.filter((c) => c.isPublished).length;
  const totalChapters = courses.reduce((acc, c) => acc + c.chapterCount, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Your Learning Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create AI-structured courses, track progress, and publish to Explore.
          </p>
        </div>
        <Link href="/create">
          <Button>
            <PlusCircle className="h-4 w-4" />
            New course
          </Button>
        </Link>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Courses
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {courses.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Published
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {publishedCount}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Chapters
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {totalChapters}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Course Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading your courses...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : courses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No courses yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-600">
              Generate your first structured course outline with lessons, videos,
              and quizzes in under a minute.
            </p>
            <Link href="/create" className="mt-6">
              <Button>
                <PlusCircle className="h-4 w-4" />
                Create your first course
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              href={`/courses/${course.id}`}
              showVisibility
            />
          ))}
        </div>
      )}
    </div>
  );
}
