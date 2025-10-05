import TimelineView from "@/components/timeline/TimelineView";

const Timeline = () => {
  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="text-center space-y-4 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-energy/10 to-ki/10 blur-3xl -z-10 animate-pulse" />
        <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-energy to-ki bg-clip-text text-transparent animate-gradient-shift bg-[length:200%_auto]">
          DBD:Z Timeline
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          All current sagas for DBD:Z
        </p>
      </div>
      <TimelineView />
    </div>
  );
};

export default Timeline;
