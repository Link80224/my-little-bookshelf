export type PurchaseLinks = { amazon: string; kindle: string; audible: string };

export function buildPurchaseLinks(title: string, author: string): PurchaseLinks {
  const q = encodeURIComponent(`${title} ${author}`).replace(/%20/g, "+");
  return {
    amazon: `https://www.amazon.com/s?k=${q}`,
    kindle: `https://www.amazon.com/s?k=${q}&i=digital-text`,
    audible: `https://www.audible.com/search?keywords=${q}`,
  };
}
