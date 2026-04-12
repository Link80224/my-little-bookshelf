import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-parchment text-cocoa font-serif">
      <h1 className="text-5xl mb-4">My Little Bookshelf</h1>
      <p className="mb-8 opacity-80">A cozy home for the books you love.</p>
      <div className="flex gap-4">
        <Link href="/signin" className="px-6 py-2 bg-cocoa text-parchment rounded">Sign in</Link>
        <Link href="/signup" className="px-6 py-2 border border-cocoa rounded">Sign up</Link>
      </div>
    </main>
  );
}
