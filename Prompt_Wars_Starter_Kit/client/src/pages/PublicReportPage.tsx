import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Keyboard,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { useSpeechVoice } from '../hooks/useSpeechVoice';
import type {
  ExtractedEmergencyReport,
  ExtractionMode,
  FollowUpAnswer,
  SeverityLevel,
  SubmissionReceipt,
  SupportedLanguage,
} from '../types/emergency';

interface PublicReportPageProps {
  language: SupportedLanguage;
}

type Stage = 'capture' | 'understanding' | 'follow_up' | 'review' | 'submitted';

const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  critical: 'bg-red-100 text-red-800 border-red-300',
  high: 'bg-amber-100 text-amber-800 border-amber-300',
  moderate: 'bg-sky-100 text-sky-800 border-sky-300',
  unknown: 'bg-slate-100 text-slate-700 border-slate-300',
};

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PublicReportPage({ language }: PublicReportPageProps) {
  const t = TRANSLATIONS[language];
  const {
    speechSupported,
    ttsSupported,
    isRecording,
    interimTranscript,
    micError,
    isSpeaking,
    startRecording,
    stopRecording,
    speakText,
    stopSpeaking,
  } = useSpeechVoice(language);

  const [stage, setStage] = useState<Stage>('capture');
  const [transcript, setTranscript] = useState('');
  const [usedVoice, setUsedVoice] = useState(false);
  const [usedText, setUsedText] = useState(false);
  const [showTextFallback, setShowTextFallback] = useState(!speechSupported);
  const [voiceGuidance, setVoiceGuidance] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordingTarget, setRecordingTarget] = useState<'main' | string | null>(null);

  const [extracted, setExtracted] = useState<ExtractedEmergencyReport | null>(null);
  const [extractionMode, setExtractionMode] = useState<ExtractionMode>('fallback_parser');
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [collectedFollowUps, setCollectedFollowUps] = useState<FollowUpAnswer[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  // Sync manual fallback visibility if mic fails or is unsupported
  useEffect(() => {
    if (!speechSupported || micError === 'denied' || micError === 'unavailable') {
      setShowTextFallback(true);
    }
  }, [speechSupported, micError]);

  // Stop any active mic if user switches language
  useEffect(() => {
    if (isRecording) {
      stopRecording();
      setRecordingTarget(null);
    }
    stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleToggleMainMic = () => {
    setErrorMsg(null);
    if (isRecording && recordingTarget === 'main') {
      stopRecording();
      setRecordingTarget(null);
      return;
    }

    setRecordingTarget('main');
    const started = startRecording((chunk) => {
      setUsedVoice(true);
      setTranscript((prev) => (prev ? `${prev.trim()} ${chunk}` : chunk));
    });
    if (!started) {
      setRecordingTarget(null);
      setShowTextFallback(true);
    }
  };

  const handleToggleAnswerMic = (field: string) => {
    setErrorMsg(null);
    if (isRecording && recordingTarget === field) {
      stopRecording();
      setRecordingTarget(null);
      return;
    }

    setRecordingTarget(field);
    const started = startRecording((chunk) => {
      setUsedVoice(true);
      setAnswerDrafts((prev) => ({
        ...prev,
        [field]: prev[field] ? `${prev[field].trim()} ${chunk}` : chunk,
      }));
    });
    if (!started) {
      setRecordingTarget(null);
    }
  };

  const runExtraction = async (followUpAnswers: FollowUpAnswer[] = [], currentDraft: ExtractedEmergencyReport | null = null) => {
    if (isRecording) {
      stopRecording();
      setRecordingTarget(null);
    }
    const cleanTranscript = transcript.trim();
    if (!cleanTranscript) {
      setErrorMsg(t.transcriptPlaceholder);
      return;
    }

    setErrorMsg(null);
    setStage('understanding');

    try {
      const res = await fetch('/api/reports/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: cleanTranscript,
          language,
          followUpAnswers,
          currentDraft,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze emergency report.');
      }

      setExtracted(data.extracted);
      setExtractionMode(data.extractionMode);
      setFallbackReason(data.fallbackReason || null);

      const questions = data.extracted.followUpQuestions || [];
      if (questions.length > 0 && followUpAnswers.length === 0) {
        setStage('follow_up');
        if (voiceGuidance && ttsSupported) {
          speakText(questions.map((q: { question: string }) => q.question).join(' '));
        }
      } else {
        setStage('review');
        if (voiceGuidance && ttsSupported) {
          speakText(t.reviewTitle);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process report.');
      setStage('capture');
    }
  };

  const handleApplyFollowUps = () => {
    if (!extracted) return;
    const newAnswers: FollowUpAnswer[] = [];
    for (const q of extracted.followUpQuestions) {
      const ans = (answerDrafts[q.field] || '').trim();
      if (ans) {
        newAnswers.push({ field: q.field, question: q.question, answer: ans });
      }
    }
    const mergedFollowUps = [...collectedFollowUps, ...newAnswers];
    setCollectedFollowUps(mergedFollowUps);
    setAnswerDrafts({});

    if (newAnswers.length === 0) {
      setStage('review');
      return;
    }
    void runExtraction(mergedFollowUps, extracted);
  };

  const updateExtractedField = <K extends keyof ExtractedEmergencyReport>(
    key: K,
    value: ExtractedEmergencyReport[K]
  ) => {
    if (!extracted) return;
    setExtracted({ ...extracted, [key]: value });
  };

  const handleSubmitReport = async () => {
    if (!extracted) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    const inputMode = usedVoice && usedText ? 'mixed' : usedVoice ? 'voice' : 'text';

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          originalTranscript: transcript.trim(),
          englishTranslation: extracted.englishTranslation || '',
          emergencyType: extracted.emergencyType || 'unknown',
          areaLocation: extracted.areaLocation || 'unknown',
          affectedPopulation: extracted.affectedPopulation,
          foodSupplies: extracted.foodSupplies || 'unknown',
          waterRequirements: extracted.waterRequirements || 'unknown',
          medicalRequirements: extracted.medicalRequirements || 'unknown',
          clothingOtherSupplies: extracted.clothingOtherSupplies || 'unknown',
          urgentMedicalConcerns: extracted.urgentMedicalConcerns || 'unknown',
          additionalInfo: extracted.additionalInfo || '',
          severity: extracted.severity || 'unknown',
          missingFields: extracted.missingFields || [],
          followUpAnswers: collectedFollowUps,
          inputMode,
          extractionMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }

      setReceipt(data);
      setStage('submitted');
      if (voiceGuidance && ttsSupported) {
        speakText(`${t.submittedTitle}. ${t.referenceLabel}: ${data.referenceCode}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit emergency report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    stopRecording();
    stopSpeaking();
    setStage('capture');
    setTranscript('');
    setUsedVoice(false);
    setUsedText(false);
    setExtracted(null);
    setAnswerDrafts({});
    setCollectedFollowUps([]);
    setReceipt(null);
    setErrorMsg(null);
  };

  const activeStepIndex =
    stage === 'capture' || stage === 'understanding'
      ? 0
      : stage === 'follow_up'
        ? 1
        : stage === 'review'
          ? 2
          : 3;

  const steps = [t.stepSpeak, t.stepClarify, t.stepConfirm, t.stepDone];

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Top Access & Voice Guidance Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {t.badgeNoLogin}
        </span>

        {ttsSupported && (
          <button
            type="button"
            onClick={() => {
              if (voiceGuidance) stopSpeaking();
              setVoiceGuidance((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              voiceGuidance
                ? 'bg-[#0B1628] text-white border-[#0B1628]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            {voiceGuidance ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            <span>{voiceGuidance ? t.voiceGuidanceOn : t.voiceGuidanceOff}</span>
          </button>
        )}
      </div>

      {/* Hero Title */}
      <section className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1628] tracking-tight">{t.heroTitle}</h1>
        <p className="mt-2 text-base sm:text-lg text-slate-600 leading-relaxed">{t.heroSubtitle}</p>
      </section>

      {/* Progress Stepper */}
      <nav aria-label="Reporting progress" className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
        {steps.map((label, idx) => {
          const isCurrent = idx === activeStepIndex;
          const isDone = idx < activeStepIndex;
          return (
            <div
              key={label}
              className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold text-center transition-colors ${
                isCurrent
                  ? 'bg-[#0B1628] text-white border-[#0B1628] shadow-sm'
                  : isDone
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-white text-slate-500 border-slate-200'
              }`}
            >
              {label}
            </div>
          );
        })}
      </nav>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {/* STAGE 1 & 2: CAPTURE / UNDERSTANDING */}
      {(stage === 'capture' || stage === 'understanding') && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Voice Control Center */}
          <div className="bg-gradient-to-b from-[#0B1628] to-[#11223D] text-white px-5 sm:px-8 py-8 flex flex-col items-center text-center">
            {!speechSupported && (
              <div className="mb-5 w-full max-w-xl p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-100 text-xs sm:text-sm text-left flex items-start gap-2.5">
                <Keyboard className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                <span>{t.micUnavailableNotice}</span>
              </div>
            )}

            {micError === 'denied' && (
              <div className="mb-5 w-full max-w-xl p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-100 text-xs sm:text-sm text-left flex items-start gap-2.5">
                <MicOff className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                <span>{t.micPermissionDenied}</span>
              </div>
            )}

            {/* Large Prominent Microphone Button */}
            <div className="relative flex items-center justify-center my-2">
              {isRecording && recordingTarget === 'main' && (
                <span className="absolute inset-0 rounded-full bg-red-500 animate-pulse-ring" aria-hidden="true" />
              )}
              <button
                type="button"
                disabled={!speechSupported || stage === 'understanding'}
                onClick={handleToggleMainMic}
                aria-label={isRecording && recordingTarget === 'main' ? t.tapToStop : t.tapToSpeak}
                className={`relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center gap-1.5 font-bold shadow-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isRecording && recordingTarget === 'main'
                    ? 'bg-red-600 hover:bg-red-500 text-white scale-105 ring-4 ring-red-400/40'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950 ring-4 ring-sky-400/20'
                }`}
              >
                {stage === 'understanding' ? (
                  <Loader2 className="w-10 h-10 animate-spin" />
                ) : isRecording && recordingTarget === 'main' ? (
                  <>
                    <Square className="w-8 h-8 fill-current" />
                    <span className="text-xs font-mono tracking-wider">{formatTimer(recordSeconds)}</span>
                  </>
                ) : (
                  <Mic className="w-11 h-11" />
                )}
              </button>
            </div>

            <p className="mt-4 text-lg sm:text-xl font-bold tracking-tight">
              {stage === 'understanding'
                ? t.understandingState
                : isRecording && recordingTarget === 'main'
                  ? t.listeningNow
                  : t.tapToSpeak}
            </p>
            <p className="mt-1 text-sm text-slate-300 max-w-xl">
              {isRecording && recordingTarget === 'main' ? t.tapToStop : t.speakHint}
            </p>

            {/* Toggle Manual Entry */}
            {speechSupported && (
              <button
                type="button"
                onClick={() => setShowTextFallback((v) => !v)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer"
              >
                <Keyboard className="w-4 h-4" />
                <span>{showTextFallback ? t.toggleVoiceOn : t.toggleManualOn}</span>
              </button>
            )}
          </div>

          {/* Live Transcript + Manual Fallback Panel */}
          <div className="p-5 sm:p-8 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label htmlFor="emergency-transcript" className="text-sm font-bold text-slate-800">
                  {t.transcriptLabel}
                </label>
                {transcript && (
                  <button
                    type="button"
                    onClick={() => setTranscript('')}
                    className="text-xs font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    {t.clearTranscript}
                  </button>
                )}
              </div>

              <textarea
                id="emergency-transcript"
                rows={4}
                value={
                  isRecording && recordingTarget === 'main' && interimTranscript
                    ? `${transcript ? `${transcript} ` : ''}${interimTranscript}`
                    : transcript
                }
                onChange={(e) => {
                  setUsedText(true);
                  setTranscript(e.target.value);
                }}
                readOnly={!showTextFallback && isRecording}
                placeholder={t.transcriptPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20 px-4 py-3 text-base sm:text-lg text-slate-900 leading-relaxed transition-colors"
              />

              {/* Demo Sample Quick-Test Strip */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">{t.demoSamplesLabel}</span>
                <button
                  type="button"
                  onClick={() => {
                    setUsedText(true);
                    setShowTextFallback(true);
                    setTranscript(t.demoSampleText);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {t.demoSampleBadge}: {t.languageName}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
              <button
                type="button"
                disabled={!transcript.trim() || stage === 'understanding'}
                onClick={() => void runExtraction([], null)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white font-bold text-base shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {stage === 'understanding' ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{t.analyzingButton}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>{t.analyzeButton}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 3: FOLLOW-UP QUESTIONS FOR MISSING INFORMATION */}
      {stage === 'follow_up' && extracted && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#0B1628]">{t.followUpTitle}</h2>
              <p className="mt-1 text-sm sm:text-base text-slate-600">{t.followUpSubtitle}</p>
            </div>
            <ExtractionModePill mode={extractionMode} t={t} reason={fallbackReason} />
          </div>

          <div className="space-y-4">
            {extracted.followUpQuestions.map((q) => {
              const isAnsweringMic = isRecording && recordingTarget === q.field;
              return (
                <div key={q.field} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base font-semibold text-slate-900">{q.question}</p>
                    {ttsSupported && (
                      <button
                        type="button"
                        onClick={() => (isSpeaking ? stopSpeaking() : speakText(q.question))}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>{isSpeaking ? t.stopReading : t.readAloud}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={
                        isAnsweringMic && interimTranscript
                          ? `${answerDrafts[q.field] ? `${answerDrafts[q.field]} ` : ''}${interimTranscript}`
                          : answerDrafts[q.field] || ''
                      }
                      onChange={(e) => {
                        setUsedText(true);
                        setAnswerDrafts((prev) => ({ ...prev, [q.field]: e.target.value }));
                      }}
                      placeholder={t.typeAnswerPlaceholder}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => handleToggleAnswerMic(q.field)}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          isAnsweringMic
                            ? 'bg-red-600 text-white'
                            : 'bg-[#0B1628] text-white hover:bg-slate-800'
                        }`}
                      >
                        {isAnsweringMic ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                        <span>{isAnsweringMic ? t.stopAnswerMic : t.speakAnswer}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStage('review')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-100 cursor-pointer"
            >
              {t.skipToReview}
            </button>
            <button
              type="button"
              onClick={handleApplyFollowUps}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base shadow-sm cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{t.updateWithAnswers}</span>
            </button>
          </div>
        </section>
      )}

      {/* STAGE 4: REVIEW & CONFIRMATION */}
      {stage === 'review' && extracted && (
        <section className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0B1628]">{t.reviewTitle}</h2>
                <p className="mt-1 text-sm sm:text-base text-slate-600">{t.reviewSubtitle}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <ExtractionModePill mode={extractionMode} t={t} reason={fallbackReason} />
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${
                    SEVERITY_STYLES[extracted.severity]
                  }`}
                >
                  {t.fields.severity}: {extracted.severity}
                </span>
              </div>
            </div>

            {/* Preserved Original Language + English Translation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 text-slate-100">
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-300 mb-1.5">
                  {t.originalTranscriptTitle} ({t.languageName})
                </div>
                <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap">{transcript}</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  {t.englishSummaryTitle}
                </div>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {extracted.englishTranslation || transcript}
                </p>
              </div>
            </div>

            {/* 9 Structured Editable Fields */}
            <div>
              <p className="text-xs font-medium text-slate-500 mb-3 inline-flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" />
                {t.editHint}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <EditableField
                  label={t.fields.emergencyType}
                  value={extracted.emergencyType}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('emergencyType', v)}
                />
                <EditableField
                  label={t.fields.areaLocation}
                  value={extracted.areaLocation}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('areaLocation', v)}
                />
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    {t.fields.affectedPopulation}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={extracted.affectedPopulation ?? ''}
                    placeholder={t.unknownLabel}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      updateExtractedField('affectedPopulation', val === '' ? null : Math.max(0, Number(val)));
                    }}
                    className={`w-full rounded-lg border px-3 py-2 text-base font-medium ${
                      extracted.affectedPopulation === null
                        ? 'border-amber-300 bg-amber-50/40 text-slate-700'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  />
                </div>
                <EditableField
                  label={t.fields.urgentMedicalConcerns}
                  value={extracted.urgentMedicalConcerns}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('urgentMedicalConcerns', v)}
                />
                <EditableField
                  label={t.fields.waterRequirements}
                  value={extracted.waterRequirements}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('waterRequirements', v)}
                />
                <EditableField
                  label={t.fields.foodSupplies}
                  value={extracted.foodSupplies}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('foodSupplies', v)}
                />
                <EditableField
                  label={t.fields.medicalRequirements}
                  value={extracted.medicalRequirements}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('medicalRequirements', v)}
                />
                <EditableField
                  label={t.fields.clothingOtherSupplies}
                  value={extracted.clothingOtherSupplies}
                  unknownLabel={t.unknownLabel}
                  onChange={(v) => updateExtractedField('clothingOtherSupplies', v)}
                />
              </div>

              <div className="mt-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  {t.fields.additionalInfo}
                </label>
                <textarea
                  rows={2}
                  value={extracted.additionalInfo}
                  onChange={(e) => updateExtractedField('additionalInfo', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:text-base text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStage('capture')}
                className="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-100 cursor-pointer"
              >
                {t.backToSpeak}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleSubmitReport()}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-400 text-white font-bold text-base shadow-md cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{t.submittingButton}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>{t.submitButton}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 5: SUBMITTED RECEIPT */}
      {stage === 'submitted' && receipt && (
        <section className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-6 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <ClipboardCheck className="w-9 h-9" />
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1628]">{t.submittedTitle}</h2>
            <p className="mt-2 text-base text-slate-600 max-w-xl mx-auto">{t.submittedSubtitle}</p>
          </div>

          <div className="max-w-lg mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="p-4 rounded-xl bg-slate-900 text-white">
              <div className="text-xs uppercase tracking-wider text-slate-400">{t.referenceLabel}</div>
              <div className="mt-1 text-xl font-mono font-bold text-sky-300">{receipt.referenceCode}</div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs uppercase tracking-wider text-amber-800 font-semibold">
                {t.coordinationQueuedLabel}
              </div>
              <div className="mt-1 text-sm font-medium text-amber-950">{t.coordinationQueuedDesc}</div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 max-w-lg mx-auto text-left text-xs sm:text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Orchestrator Queue Summary: </span>
            {receipt.coordination.summary}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B1628] hover:bg-slate-800 text-white font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.newReportButton}</span>
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

function EditableField({
  label,
  value,
  unknownLabel,
  onChange,
}: {
  label: string;
  value: string;
  unknownLabel: string;
  onChange: (val: string) => void;
}) {
  const isUnk = !value || value.trim().toLowerCase() === 'unknown';
  return (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">{label}</label>
      <input
        type="text"
        value={isUnk ? '' : value}
        placeholder={unknownLabel}
        onChange={(e) => onChange(e.target.value || 'unknown')}
        className={`w-full rounded-lg border px-3 py-2 text-base font-medium ${
          isUnk ? 'border-amber-300 bg-amber-50/40 text-slate-700' : 'border-slate-300 bg-white text-slate-900'
        }`}
      />
    </div>
  );
}

function ExtractionModePill({
  mode,
  t,
  reason,
}: {
  mode: ExtractionMode;
  t: (typeof TRANSLATIONS)['en'];
  reason: string | null;
}) {
  if (mode === 'live_gemini') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <Sparkles className="w-3.5 h-3.5" />
        {t.liveGeminiBadge}
      </span>
    );
  }
  return (
    <span
      title={reason || undefined}
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200"
    >
      <AlertTriangle className="w-3.5 h-3.5" />
      {t.fallbackBadge}
    </span>
  );
}
