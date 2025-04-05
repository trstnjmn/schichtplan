import Link from "next/link";

export default function Home() {

    return (
        <div>
            <h1>Schichtplan</h1>
            <Link className="btn btn-primary" href="mitarbeiter">Mitarbeiter </Link>
        </div>
    );
}