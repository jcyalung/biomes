import Link from "next/link";

export default function Home() {
  return (
    <main className="container py-5">
      <h1 className="mb-4">Harmonies</h1>
      <Link href="/map-test" className="btn btn-primary">
        Open map test
      </Link>
    </main>
  );
}
