import Link from "next/link";

export default function Home() {
  return (
    <main className="h-screen h-home">
      <section className="h-hero">
        <h1 className="h-ribbon h-ribbon-lg">Biomes</h1>
        <p className="h-hero-lead">Build a landscape, seat the table, and score the valley.</p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <Link href="/map-test" className="btn btn-primary">
            Open map test
          </Link>
          <Link href="/player-test" className="btn btn-outline-primary">
            Player seating
          </Link>
        </div>
      </section>
    </main>
  );
}
