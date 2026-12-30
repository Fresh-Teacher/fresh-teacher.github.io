import { useState, type ImgHTMLAttributes, type SyntheticEvent } from "react";
import { Gamepad2 } from "lucide-react";
import { gameCoverSources } from "@/lib/games/game-cover";

export function useGameCover(thumbnail: string | null | undefined) {
  const [failed, setFailed] = useState({ thumbnail, index: 0 });
  const index = failed.thumbnail === thumbnail ? failed.index : 0;
  const src = gameCoverSources(thumbnail)[index];
  const onError = (event: SyntheticEvent<HTMLImageElement>) => {
    if (event.currentTarget.getAttribute("src") !== src) return;
    setFailed(current => {
      const currentIndex = current.thumbnail === thumbnail ? current.index : 0;
      return currentIndex === index ? { thumbnail, index: index + 1 } : current;
    });
  };
  return { src, onError };
}

type GameCoverProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  thumbnail: string | null | undefined;
};

export function GameCover({ thumbnail, ...props }: GameCoverProps) {
  const { src, onError } = useGameCover(thumbnail);
  return src ? <img {...props} src={src} onError={onError} />
    : <Gamepad2 aria-hidden="true" size={42} />;
}