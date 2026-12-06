import { Hero } from "@/home/components/hero/hero.component";
import { HowItWorks } from "@/home/components/how-it-works/how-it-works.component";
import { Meaning } from "@/home/components/meaning/meaning.component";
import { ProtectLadder } from "@/home/components/protect-ladder/protect-ladder.component";
import { SignalExplorer } from "@/signals/components/signal-explorer/signal-explorer.component";

/**
 * The start screen and only page: what a browser reveals, how this page works, what fingerprinting
 * means for the visitor, every signal in detail, and how to avoid it, as one scrolling page of sections.
 */
export function HomeView() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <SignalExplorer />
      <Meaning />
      <ProtectLadder />
    </>
  );
}
