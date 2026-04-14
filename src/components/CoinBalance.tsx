"use client";
import { useEffect, useState } from "react";

type Props = { initial: number };

export default function CoinBalance({ initial }: Props) {
  const [coins, setCoins] = useState(initial);

  useEffect(() => {
    setCoins(initial);
  }, [initial]);

  return (
    <span className="font-serif text-sm px-3 py-1">
      {coins} coins
    </span>
  );
}
