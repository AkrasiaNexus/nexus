"use client";

import { useEffect, useState } from "react";

// shortcut: works around a React/Next bug where a server action's router update sometimes never commits
// (vercel/next.js#96233, seen on 15.5 and 16.2). Any plain update makes React retry the stranded transition.
// Remove once upstream fixes it.
export function RouterNudge() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 700);
    return () => clearInterval(id);
  }, []);
  return null;
}
