import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users } from "lucide-react";
import { getDisplayName, type ChallengeSaver } from "@/lib/types";

interface SaversListProps {
  savers: ChallengeSaver[];
  count: number;
}

export function SaversList({ savers, count }: SaversListProps) {
  if (count === 0) {
    return null;
  }

  return (
    <section className="panel p-5">
      <h2 className="eyebrow mb-3 flex items-center gap-1.5">
        <Users className="size-3.5" />
        Saved by {count}
      </h2>
      <div>
        <div className="flex flex-wrap gap-1.5">
          {savers.map((saver) => (
            <div
              key={saver.user_id}
              className={`flex items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-2.5 ${saver.isCurrentUser ? "bg-primary/10" : "bg-muted"}`}
            >
              <Avatar className="size-5">
                {saver.profiles.avatar_url && (
                  <AvatarImage
                    src={saver.profiles.avatar_url}
                    alt={saver.isCurrentUser ? "You" : getDisplayName(saver.profiles)}
                  />
                )}
                <AvatarFallback className="text-xs">
                  {saver.isCurrentUser ? "Y" : getDisplayName(saver.profiles).charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className={`text-[0.82rem] ${saver.isCurrentUser ? "font-medium" : ""}`}>
                {saver.isCurrentUser ? "You" : getDisplayName(saver.profiles)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
