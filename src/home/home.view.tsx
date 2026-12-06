import { BehaviourDemo } from "@/behaviour/components/behaviour-demo/behaviour-demo.component";
import { CheckList } from "@/checks/components/check-list/check-list.component";
import { Hero } from "@/home/components/hero/hero.component";
import { HowItWorks } from "@/home/components/how-it-works/how-it-works.component";
import { Meaning } from "@/home/components/meaning/meaning.component";
import { ProtectLadder } from "@/home/components/protect-ladder/protect-ladder.component";
import { SignalExplorer } from "@/signals/components/signal-explorer/signal-explorer.component";
import { GpuTimingCard } from "@/signals/webgpu-timing/components/gpu-timing-card/gpu-timing-card.component";

/**
 * The start screen and only page: what a browser reveals, how this page works, every signal in
 * detail, the opt-in GPU timing test and behaviour demo, whether the browser's story is consistent, what fingerprinting
 * means for the visitor, and how to avoid it, as one scrolling page of sections.
 */
export function HomeView() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <SignalExplorer />
      <GpuTimingCard />
      <BehaviourDemo />
      <CheckList />
      <Meaning />
      <ProtectLadder />
    </>
  );
}
