"use client";

import { useEffect, useRef, useState } from "react";
import { defaultPersonaId, personas } from "../lib/personas";

function createWelcomeMessage(persona) {
  return {
    role: "assistant",
    content: persona.welcomeMessage,
  };
}

export default function HomePage() {
  const [selectedPersonaId, setSelectedPersonaId] = useState(defaultPersonaId);
  const [messages, setMessages] = useState([
    createWelcomeMessage(personas[defaultPersonaId]),
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const abortControllerRef = useRef(null);
  const bottomRef = useRef(null);

  const selectedPersona = personas[selectedPersonaId];
  const personaCards = Object.values(personas);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function switchPersona(personaId) {
    const persona = personas[personaId];

    abortControllerRef.current?.abort();
    setSelectedPersonaId(personaId);
    setMessages([createWelcomeMessage(persona)]);
    setInput("");
    setError("");
    setIsLoading(false);
  }

  async function sendMessage(prefilledText) {
    const text = typeof prefilledText === "string" ? prefilledText : input;
    const trimmed = text.trim();

    if (!trimmed || isLoading) {
      return;
    }

    const nextMessages = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          personaId: selectedPersonaId,
          messages: nextMessages,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "The message could not be sent.");
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        { role: "assistant", content: data.reply },
      ]);
    } catch (sendError) {
      if (sendError instanceof Error && sendError.name === "AbortError") {
        return;
      }

      setError(
        sendError instanceof Error
          ? sendError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-7xl flex-col gap-6">
        <section className="glass-panel-strong overflow-hidden rounded-[32px] shadow-panel">
          <div className="grid gap-8 px-6 py-7 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:px-10">
            <div className="space-y-5">
              <div className="inline-flex items-center rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-slate-600">
                Persona-Based AI Chatbot
              </div>
              <div className="space-y-3">
                <h1 className="max-w-2xl font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                  Mentor Chat
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                  A Scaler-inspired AI mentor simulation built for an educational
                  assignment. Switch personas, reset the conversation instantly,
                  and explore how prompt design changes the assistant’s voice.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <span className="rounded-full bg-slateblue/10 px-3 py-1 text-sm font-medium text-slateblue">
                  Gemini-powered
                </span>
                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-sm font-medium text-amber-700">
                  Next.js App Router
                </span>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-700">
                  Three mentor personas
                </span>
              </div>
            </div>
            <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                Assignment Notice
              </p>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                This chatbot is an AI simulation inspired by publicly available
                information about Scaler-related mentors and founders. It is for
                educational use only and does not represent the real individuals.
              </p>
              <div className="mt-5 rounded-2xl bg-slate-950 px-4 py-4 text-sm text-slate-100">
                <p className="font-semibold text-white">Active mentor style</p>
                <p className="mt-1 text-slate-300">{selectedPersona.styleLabel}</p>
                <p className="mt-3 leading-6 text-slate-300">
                  {selectedPersona.shortBio}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid flex-1 gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
          <aside className="space-y-4">
            <div className="glass-panel rounded-[28px] p-5 shadow-panel">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                    Choose Persona
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
                    Mentor switcher
                  </h2>
                </div>
                <div className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500">
                  Resets chat
                </div>
              </div>
              <div className="mt-5 space-y-3">
                {personaCards.map((persona) => {
                  const isActive = persona.id === selectedPersonaId;

                  return (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => switchPersona(persona.id)}
                      className={`w-full rounded-[24px] border p-4 text-left transition ${
                        isActive
                          ? "border-slateblue bg-slateblue text-white shadow-lg shadow-slateblue/20"
                          : "border-slate-200 bg-white/80 text-slate-700 hover:border-slateblue/40 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${
                            isActive
                              ? "bg-white/15 text-white"
                              : "bg-slateblue/10 text-slateblue"
                          }`}
                        >
                          {persona.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{persona.name}</p>
                            {isActive ? (
                              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] uppercase tracking-[0.2em]">
                                Active
                              </span>
                            ) : null}
                          </div>
                          <p
                            className={`mt-1 text-sm ${
                              isActive ? "text-slate-100" : "text-slate-500"
                            }`}
                          >
                            {persona.role}
                          </p>
                          <p
                            className={`mt-3 text-sm leading-6 ${
                              isActive ? "text-slate-100" : "text-slate-600"
                            }`}
                          >
                            {persona.shortBio}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="glass-panel rounded-[28px] p-5 shadow-panel">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                Quick Start
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {selectedPersona.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    disabled={isLoading}
                    className="rounded-full border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-600 transition hover:border-slateblue/40 hover:text-slateblue disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <section className="glass-panel flex min-h-[640px] flex-col rounded-[32px] shadow-panel">
            <div className="border-b border-slate-200/80 px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                    Current conversation
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
                    {selectedPersona.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedPersona.role} • {selectedPersona.styleLabel}
                  </p>
                </div>
                <div className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500">
                  Chat resets on persona change
                </div>
              </div>
            </div>

            <div className="chat-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
              {messages.map((message, index) => {
                const isAssistant = message.role === "assistant";

                return (
                  <div
                    key={`${message.role}-${index}-${message.content.slice(0, 20)}`}
                    className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
                  >
                    <div
                      className={`max-w-3xl rounded-[26px] px-4 py-3 text-sm leading-7 shadow-sm sm:px-5 ${
                        isAssistant
                          ? "bg-white text-slate-700"
                          : "bg-slate-950 text-slate-100"
                      }`}
                    >
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        {isAssistant ? selectedPersona.name : "You"}
                      </p>
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                );
              })}

              {isLoading ? (
                <div className="flex justify-start">
                  <div className="rounded-[24px] bg-white px-4 py-3 shadow-sm">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                      {selectedPersona.name}
                    </p>
                    <div className="flex items-center gap-1">
                      <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-slateblue [animation-delay:-0.2s]" />
                      <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-slateblue [animation-delay:-0.1s]" />
                      <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-slateblue" />
                    </div>
                  </div>
                </div>
              ) : null}

              <div ref={bottomRef} />
            </div>

            <div className="border-t border-slate-200/80 px-5 py-5 sm:px-6">
              {error ? (
                <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-600">
                    Ask {selectedPersona.name.split(" ")[0]}-style guidance
                  </span>
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={4}
                    placeholder="Type your question here. Press Enter to send and Shift+Enter for a new line."
                    className="w-full rounded-[24px] border border-slate-200 bg-white px-4 py-3 text-sm leading-7 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slateblue focus:ring-2 focus:ring-slateblue/15"
                  />
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-500">
                    This mentor voice changes its system prompt whenever you switch personas.
                  </p>
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slateblue disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? "Thinking..." : "Send message"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
