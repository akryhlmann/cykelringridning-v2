import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold">Cykelringridning</h1>
      <p className="text-lg text-zinc-600">
        Sønderborg Ringridning Børneland — tilmelding, check-in og resultater.
      </p>
      <ul className="flex flex-col gap-2">
        <li>
          <Link href="/tilmelding" className="font-medium underline">
            Tilmelding
          </Link>
        </li>
        <li>
          <Link href="/admin" className="font-medium underline">
            Admin
          </Link>
        </li>
      </ul>
    </main>
  );
}
