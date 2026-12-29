"use client";

import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { CourseCard, type CourseCardData } from "@/components/course/course-card";
import { Input } from "@/components/ui/input";
import { CATEGORIES } from "@/lib/validators";
import { cn } from "@/lib/utils";

export default function ExplorePage() {
  const [courses, setCourses] = useState<CourseCardData[]>([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (query.trim()) params.set("q", query.trim());

    fetch(`/api/courses/explore?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { courses?: CourseCardData[] }) => {
        setCourses(data.courses ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [category, query]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Explore Published Courses
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Discover community-created AI courses ready to study.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search courses..."
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition",
                category === cat
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading catalog...
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          No published courses matched your filter.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              href={`/courses/${course.id}/learn`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
