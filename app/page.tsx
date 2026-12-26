"use client";

import { useState } from "react";
import { AlertCircle, Mic } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Toaster } from "@/components/ui/sonner";
import RecordButton from "@/app/components/RecordButton";
import Results, { type AnalysisResult } from "@/app/components/Results";
import ThemeToggle from "@/app/components/ThemeToggle";
import { MAX_CHARS } from "@/lib/limits";
import { getSpeechRecognition } from "@/lib/speech";
import { useIsClient } from "@/lib/use-is-client";

const EXAMPLE = `Sara: I feel like I do all the planning for our trips.
Omar: Sorry to interrupt, but I planned the last one.
Sara: Let me finish. You never ask me what I want.
Omar: You are right. I should have asked you first.`;

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const isClient = useIsClient();
  const speechSupported = isClient && Boolean(getSpeechRecognition());
  const tooLong = text.length > MAX_CHARS;

  const handleTranscript = (newText: string) => {
    setText((prev) => prev + (prev ? " " : "") + newText);
  };

  const handleClear = () => {
    setText("");
    setResult(null);
    setError("");
  };

  const handleAnalyze = async () => {
    if (!text.trim()) {
      toast.error("Empty text", {
        description: "Please paste or record a conversation.",
      });
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || "The server did not respond properly. Please try again.");
      }
      setResult(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
      toast.error("Analysis failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-dvh p-4 md:p-8 bg-gradient-to-br from-slate-50 to-gray-100 dark:from-gray-950 dark:to-slate-900">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center gap-4 mb-6 md:mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold luxury-text">
              WhatUSay
            </h1>
            <p className="text-muted-foreground mt-2">
              See how a conversation went, and how to say it better
            </p>
          </div>
          <ThemeToggle />
        </div>

        <Card className="glass-card border-0 shadow-2xl transition-all duration-300 hover:shadow-3xl">
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl flex items-center gap-2">
              <Mic className="h-6 w-6 text-primary" />
              Your conversation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <Textarea
              aria-label="Conversation text"
              placeholder="Paste a chat here, or press Record and start talking."
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              className="min-h-48 max-h-[50dvh] resize-none overflow-y-auto bg-white/50 dark:bg-gray-800/50 border-0 focus-visible:ring-2 focus-visible:ring-primary text-base md:text-base"
            />

            <div className="flex items-center justify-between gap-3">
              <p className={`text-sm ${tooLong ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}>
                {text.length.toLocaleString("en")} / {MAX_CHARS.toLocaleString("en")} characters
                {tooLong && ". Only the first part will be analyzed."}
              </p>
              <Button
                variant="ghost"
                onClick={text ? handleClear : () => setText(EXAMPLE)}
                disabled={loading}
                className="h-11 px-3 text-primary"
              >
                {text ? "Clear" : "Try an example"}
              </Button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button onClick={handleAnalyze} disabled={loading} size="lg" className="h-11 w-full gap-2 px-5 sm:w-auto">
                {loading ? <Skeleton className="h-4 w-4 rounded-full" /> : null}
                {loading ? "Analyzing..." : "Analyze conversation"}
              </Button>
              <RecordButton
                onTranscript={handleTranscript}
                supported={speechSupported}
              />
            </div>

            {isClient && !speechSupported && (
              <Alert
                variant="default"
                className="bg-amber-50 dark:bg-amber-950 border-amber-200"
              >
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Your browser doesn&apos;t support live recording. You can
                  still paste text, or try Chrome, Edge or Safari.
                </AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {loading && (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-12 w-3/4 rounded-xl" />
              </div>
            )}

            {result && !loading && <Results result={result} />}
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Your text is sent to an AI service for analysis. This app does not store it.
        </p>
      </div>
      <Toaster position="top-center" />
    </main>
  );
}
