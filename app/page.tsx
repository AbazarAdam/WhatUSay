"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Mic } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Toaster } from "@/components/ui/sonner";
import RecordButton from "@/app/components/RecordButton";
import ThemeToggle from "@/app/components/ThemeToggle";

interface AnalysisResult {
  interruptions: number;
  iYouRatio: number;
  sentimentSummary: string;
  reframeSuggestion: string;
}

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);

  const handleTranscript = (newText: string) => {
    setText((prev) => prev + (prev ? " " : "") + newText);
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
      toast.success("Analysis complete", {
        description: "Your conversation health metrics are ready.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
      toast.error("Analysis failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSpeechSupported(
      typeof window !== "undefined" &&
        ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
    );
  }, []);

  return (
    <main className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-slate-50 to-gray-100 dark:from-gray-950 dark:to-slate-900">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold luxury-text">
              WhatUSay
            </h1>
            <p className="text-muted-foreground mt-2">
              Analyze conversation health • Privacy-first
            </p>
          </div>
          <ThemeToggle />
        </div>

        <Card className="glass-card border-0 shadow-2xl transition-all duration-300 hover:shadow-3xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Mic className="h-6 w-6 text-primary" />
              Conversation input
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <Textarea
              placeholder="Paste conversation text or click 'Record' and speak naturally..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              className="resize-none bg-white/50 dark:bg-gray-800/50 border-0 focus-visible:ring-2 focus-visible:ring-primary text-base"
            />

            <div className="flex flex-wrap gap-3">
              <Button onClick={handleAnalyze} disabled={loading} size="lg" className="gap-2">
                {loading ? <Skeleton className="h-4 w-4 rounded-full" /> : null}
                {loading ? "Analyzing..." : "Analyze conversation"}
              </Button>
              <RecordButton
                onTranscript={handleTranscript}
                isRecording={isRecording}
                setIsRecording={setIsRecording}
              />
            </div>

            {speechSupported === false && (
              <Alert
                variant="default"
                className="bg-amber-50 dark:bg-amber-950 border-amber-200"
              >
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Your browser doesn&apos;t support live recording. Please use
                  Chrome, Edge, or Safari for the best experience.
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

            {result && !loading && (
              <div className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-primary/5 to-transparent border border-primary/20 backdrop-blur-sm">
                <h3 className="text-xl font-semibold mb-4">Analysis results</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between border-b pb-1">
                      <span className="font-medium">Interruptions</span>
                      <span className="text-2xl font-bold text-primary">
                        {result.interruptions}
                      </span>
                    </div>
                    <div className="flex justify-between border-b pb-1">
                      <span className="font-medium">I / You ratio</span>
                      <span className="text-2xl font-bold text-primary">
                        {result.iYouRatio.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <div className="font-medium">Sentiment</div>
                      <div className="text-muted-foreground">
                        {result.sentimentSummary}
                      </div>
                    </div>
                    <div>
                      <div className="font-medium">Reframe suggestion</div>
                      <div className="italic text-primary/80">
                        {result.reframeSuggestion}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <Toaster />
    </main>
  );
}
