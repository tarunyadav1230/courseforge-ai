"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Loader2, Sparkles, Video } from "lucide-react";
import type { VideoAnalysisResult } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

interface SavedAnalysis {
  id: string;
  youtubeUrl: string;
  videoId: string;
  title: string;
  analysisJson: VideoAnalysisResult;
  createdAt: string;
}

export default function VideoStudioPage() {
  const [url, setUrl] = useState("");
  const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
  const [active, setActive] = useState<SavedAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/video-studio/analyze")
      .then((res) => res.json())
      .then((data: { analyses?: SavedAnalysis[] }) => {
        const list = data.analyses ?? [];
        setAnalyses(list);
        if (list[0]) setActive(list[0]);
      })
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/video-studio/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeUrl: url }),
      });
      const data = (await res.json()) as {
        analysis?: SavedAnalysis;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        setError(data.error ?? "Failed to analyze video.");
        return;
      }
      setAnalyses((prev) => [data.analysis!, ...prev]);
      setActive(data.analysis);
      setUrl("");
    } catch {
      setError("Network error while analyzing video.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Video Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Turn any captioned YouTube lecture into concise summaries, markdown
          study notes, and practice questions.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={handleAnalyze}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="youtube-url">YouTube video URL</Label>
              <Input
                id="youtube-url"
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Notes
                </>
              )}
            </Button>
          </form>
          {error && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {active ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="overflow-hidden">
              <div className="aspect-video w-full bg-slate-900">
                <iframe
                  title={active.title}
                  src={`https://www.youtube.com/embed/${active.videoId}`}
                  className="h-full w-full"
                  allowFullScreen
                />
              </div>
              <CardHeader>
                <CardTitle>{active.title}</CardTitle>
                <p className="text-sm text-slate-600">
                  {active.analysisJson.summary}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {active.analysisJson.keyConcepts.map((concept) => (
                    <Badge key={concept} variant="indigo">
                      {concept}
                    </Badge>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none text-slate-700">
                  <ReactMarkdown>
                    {active.analysisJson.studyNotesMarkdown}
                  </ReactMarkdown>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Recent Analyses
            </h2>
            {analyses.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(item)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  active.id === item.id
                    ? "border-indigo-500 bg-indigo-50/60"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <Video className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span className="line-clamp-2 text-sm font-medium text-slate-800">
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          Paste a YouTube video link above to generate your first AI study pack.
        </div>
      )}
    </div>
  );
}
