"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { CATEGORIES, DIFFICULTIES } from "@/lib/validators";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, label: "Category" },
  { id: 2, label: "Topic & Goal" },
  { id: 3, label: "Structure" },
];

export default function CreateCoursePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] =
    useState<(typeof DIFFICULTIES)[number]>("beginner");
  const [chapterCount, setChapterCount] = useState(5);
  const [duration, setDuration] = useState("2 hours");
  const [includeVideo, setIncludeVideo] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canProceed =
    step === 1 ? Boolean(category) : step === 2 ? topic.trim().length >= 3 : true;

  const handleGenerate = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/courses/generate-outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          category,
          difficulty,
          chapterCount,
          duration,
          includeVideo,
          description: description.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        course?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.course) {
        setError(data.error ?? "Failed to generate course outline.");
        return;
      }
      router.push(`/courses/${data.course.id}`);
    } catch {
      setError("Network error while generating outline.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Create a New Course
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Tell CourseForge AI what you want to learn and it will design your
          complete syllabus.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
        {STEPS.map((item, idx) => {
          const completed = step > item.id;
          const active = step === item.id;
          return (
            <div key={item.id} className="flex flex-1 items-center">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold",
                    completed
                      ? "bg-emerald-500 text-white"
                      : active
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-500",
                  )}
                >
                  {completed ? <Check className="h-4 w-4" /> : item.id}
                </span>
                <span
                  className={cn(
                    "hidden text-sm font-medium sm:inline",
                    active ? "text-slate-900" : "text-slate-500",
                  )}
                >
                  {item.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div className="mx-3 h-px flex-1 bg-slate-200" />
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Choose a subject category
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "rounded-xl border p-4 text-left text-sm font-medium transition",
                      category === cat
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="topic">Course topic</Label>
                <Input
                  id="topic"
                  placeholder="e.g., TypeScript Generics & Type-Level Programming"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">
                  Goals or extra context (optional)
                </Label>
                <Textarea
                  id="description"
                  placeholder="Mention your background, specific frameworks, or project goals..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Difficulty level</Label>
                <div className="grid grid-cols-3 gap-3">
                  {DIFFICULTIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-sm font-medium capitalize transition",
                        difficulty === level
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="chapters">Number of chapters</Label>
                  <select
                    id="chapters"
                    value={chapterCount}
                    onChange={(e) => setChapterCount(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {[3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <option key={num} value={num}>
                        {num} chapters
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="duration">Target duration</Label>
                  <select
                    id="duration"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="1 hour">1 hour</option>
                    <option value="2 hours">2 hours</option>
                    <option value="4 hours">4 hours</option>
                    <option value="6 hours">6 hours</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Include curated YouTube videos
                  </p>
                  <p className="text-xs text-slate-500">
                    Automatically match relevant video tutorials for each chapter.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={includeVideo}
                  onChange={(e) => setIncludeVideo(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </label>
            </div>
          )}

          {/* Controls */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || submitting}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 3 ? (
              <Button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                disabled={!canProceed}
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating syllabus...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Course Outline
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
