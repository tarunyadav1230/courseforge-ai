"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FileDown,
  HelpCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import type {
  ChapterContentData,
  CourseOutlineData,
  QuizQuestion,
} from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { exportCourseToPdf } from "@/lib/pdf-export";
import { cn } from "@/lib/utils";

interface CourseData {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  duration: string;
  outlineJson: CourseOutlineData;
}

interface ChapterData {
  id: string;
  chapterIndex: number;
  title: string;
  summary: string;
  durationMinutes: number;
  contentJson: ChapterContentData | null;
  videoId: string | null;
  videoTitle: string | null;
}

interface QuizData {
  id: string;
  title: string;
  questionsJson: QuizQuestion[];
  bestScore: number | null;
  attempts: number;
}

export default function CourseLearnPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;

  const [course, setCourse] = useState<CourseData | null>(null);
  const [chapters, setChapters] = useState<ChapterData[]>([]);
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"chapter" | "quiz">("chapter");
  const [loading, setLoading] = useState(true);
  const [quizLoading, setQuizLoading] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/courses/${courseId}`);
      const data = (await res.json()) as {
        course?: CourseData;
        chapters?: ChapterData[];
        quiz?: QuizData | null;
        completedChapterIds?: string[];
        error?: string;
      };
      if (!res.ok || !data.course) {
        throw new Error(data.error ?? "Failed to load course.");
      }
      setCourse(data.course);
      setChapters(data.chapters ?? []);
      setQuiz(data.quiz ?? null);
      setCompletedIds(new Set(data.completedChapterIds ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading course.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleComplete = async (chapterId: string) => {
    const nextCompleted = !completedIds.has(chapterId);
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (nextCompleted) next.add(chapterId);
      else next.delete(chapterId);
      return next;
    });

    await fetch(`/api/courses/${courseId}/chapters/${chapterId}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: nextCompleted }),
    });
  };

  const handleGenerateQuiz = async () => {
    setQuizLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionCount: 5 }),
      });
      const data = (await res.json()) as { quiz?: QuizData; error?: string };
      if (!res.ok || !data.quiz) {
        throw new Error(data.error ?? "Could not generate quiz.");
      }
      setQuiz(data.quiz);
      setAnswers({});
      setQuizSubmitted(false);
      setViewMode("quiz");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quiz generation failed.");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    const total = quiz.questionsJson.length;
    const correct = quiz.questionsJson.reduce(
      (acc, q, idx) => acc + (answers[idx] === q.correctAnswer ? 1 : 0),
      0,
    );
    const score = Math.round((correct / total) * 100);
    setQuizSubmitted(true);

    const res = await fetch(`/api/courses/${courseId}/quiz`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score }),
    });
    if (res.ok) {
      const data = (await res.json()) as { quiz?: QuizData };
      if (data.quiz) setQuiz(data.quiz);
    }
  };

  const handleExportPdf = async () => {
    if (!course) return;
    setExporting(true);
    try {
      await exportCourseToPdf({
        title: course.title,
        description: course.description,
        category: course.category,
        difficulty: course.difficulty,
        duration: course.duration,
        outline: course.outlineJson,
        chapters,
      });
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading player...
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

  const activeChapter = chapters[selectedIndex];
  const progressPct =
    chapters.length > 0
      ? Math.round((completedIds.size / chapters.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href={`/courses/${courseId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Course overview
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {course.title}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={exporting}
          >
            <FileDown className="h-4 w-4" />
            {exporting ? "Exporting..." : "Export PDF"}
          </Button>
          <Button
            size="sm"
            variant={viewMode === "quiz" ? "secondary" : "primary"}
            onClick={() => (quiz ? setViewMode("quiz") : handleGenerateQuiz())}
            disabled={quizLoading}
          >
            {quizLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <HelpCircle className="h-4 w-4" />
            )}
            {quiz ? "Take Quiz" : "Generate Quiz"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar Chapter List */}
        <Card className="h-fit lg:col-span-1">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Progress</span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {chapters.map((ch, idx) => {
              const isDone = completedIds.has(ch.id);
              const isActive = viewMode === "chapter" && selectedIndex === idx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setSelectedIndex(idx);
                    setViewMode("chapter");
                  }}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition",
                    isActive
                      ? "bg-indigo-50 font-semibold text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  {isDone ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <span className="line-clamp-2">
                    {idx + 1}. {ch.title}
                  </span>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Main Content */}
        <div className="space-y-6 lg:col-span-3">
          {viewMode === "chapter" && activeChapter && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="indigo">
                    Chapter {activeChapter.chapterIndex + 1}
                  </Badge>
                  <Button
                    size="sm"
                    variant={
                      completedIds.has(activeChapter.id)
                        ? "secondary"
                        : "outline"
                    }
                    onClick={() => toggleComplete(activeChapter.id)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {completedIds.has(activeChapter.id)
                      ? "Completed"
                      : "Mark complete"}
                  </Button>
                </div>
                <CardTitle className="mt-2 text-2xl">
                  {activeChapter.title}
                </CardTitle>
                <p className="text-sm text-slate-600">
                  {activeChapter.summary}
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                {activeChapter.videoId && (
                  <div className="overflow-hidden rounded-xl bg-slate-900">
                    <div className="aspect-video w-full">
                      <iframe
                        title={activeChapter.videoTitle ?? activeChapter.title}
                        src={`https://www.youtube.com/embed/${activeChapter.videoId}`}
                        className="h-full w-full"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}

                {activeChapter.contentJson ? (
                  <div className="space-y-6">
                    <p className="text-sm leading-relaxed text-slate-700">
                      {activeChapter.contentJson.overview}
                    </p>

                    {activeChapter.contentJson.sections.map((sec, idx) => (
                      <section
                        key={idx}
                        className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-5"
                      >
                        <h3 className="text-base font-semibold text-slate-900">
                          {sec.heading}
                        </h3>
                        <p className="text-sm leading-relaxed text-slate-700">
                          {sec.explanation}
                        </p>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
                          {sec.keyPoints.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                        {sec.codeExample && (
                          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">
                            <code>{sec.codeExample}</code>
                          </pre>
                        )}
                      </section>
                    ))}

                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-5">
                      <h4 className="text-sm font-semibold text-indigo-900">
                        Hands-on Practice
                      </h4>
                      <p className="mt-1 text-sm text-indigo-800">
                        {activeChapter.contentJson.practicePrompt}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                    <Sparkles className="mx-auto h-6 w-6 text-indigo-500" />
                    <p className="mt-2 text-sm text-slate-600">
                      Detailed lesson content has not been generated for this
                      chapter yet.
                    </p>
                    <Link
                      href={`/courses/${courseId}`}
                      className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline"
                    >
                      Go to course overview to generate lessons
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {viewMode === "quiz" && quiz && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{quiz.title}</CardTitle>
                  {quiz.bestScore !== null && (
                    <Badge variant="emerald">Best: {quiz.bestScore}%</Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Attempts: {quiz.attempts}
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                {quiz.questionsJson.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="space-y-3 rounded-xl border border-slate-200 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt) => {
                        const selected = answers[qIdx] === opt;
                        const isCorrect = opt === q.correctAnswer;
                        let style = "border-slate-200 hover:bg-slate-50";
                        if (quizSubmitted) {
                          if (isCorrect)
                            style =
                              "border-emerald-500 bg-emerald-50 text-emerald-900";
                          else if (selected)
                            style = "border-rose-500 bg-rose-50 text-rose-900";
                        } else if (selected) {
                          style =
                            "border-indigo-500 bg-indigo-50 text-indigo-900";
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [qIdx]: opt }))
                            }
                            className={cn(
                              "rounded-lg border px-3 py-2 text-left text-xs font-medium transition",
                              style,
                            )}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-slate-600">
                        <strong className="text-slate-800">Explanation:</strong>{" "}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                ))}

                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    onClick={handleGenerateQuiz}
                    disabled={quizLoading}
                  >
                    Regenerate Quiz
                  </Button>
                  {!quizSubmitted ? (
                    <Button
                      onClick={handleSubmitQuiz}
                      disabled={
                        Object.keys(answers).length < quiz.questionsJson.length
                      }
                    >
                      Submit Answers
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setAnswers({});
                        setQuizSubmitted(false);
                      }}
                    >
                      Retry Quiz
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
