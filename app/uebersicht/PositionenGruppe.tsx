import React from 'react';
import { Position, MitarbeiterMitZuweisungen } from "@/app/lib/types";
import PositionCardUebersicht from "@/app/uebersicht/PositionCardUebersicht";
import TeamFilter from "@/app/components/TeamFilter";

interface PositionenGruppeProps {
    title: string;
    positionenGruppen: { positionName: string; positionen: Position[] }[];
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    teams: string[];
    teamFilterPositionen: string;
    setTeamFilterPositionen: React.Dispatch<React.SetStateAction<string>>;
}

const PositionenGruppe: React.FC<PositionenGruppeProps> = ({
                                                               title,
                                                               positionenGruppen,
                                                               mitarbeiterListe,
                                                               teams,
                                                               teamFilterPositionen,
                                                               setTeamFilterPositionen,
                                                           }) => {
    return (
        <div>
            <TeamFilter
                teams={teams}
                filterValue={teamFilterPositionen}
                onChange={setTeamFilterPositionen}
            />
            <h3 className="font-semibold mt-2">{title}</h3>
            <div>
                {positionenGruppen.map((gruppe) => (
                    <div key={gruppe.positionName} className="mb-4">
                        {title === "Zugewiesene Positionen" && <h4 className="font-semibold">{gruppe.positionName}</h4>}
                        <div className={`grid ${title === "Nicht zugewiesene Positionen" ? 'grid-cols-1 md:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
                            {gruppe.positionen.map(position => {
                                const zugewiesenAnName = title === "Zugewiesene Positionen" ?
                                    mitarbeiterListe.find(mitarbeiter => {
                                        const tage = ['Freitag', 'Samstag', 'Sonntag'];
                                        for (const tag of tage) {
                                            for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                                                const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                                                const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                                                if (zuweisung && zuweisung.positionsId === position.positionsId) {
                                                    return true;
                                                }
                                            }
                                        }
                                        return false;
                                    })?.name : null;

                                return (
                                    <PositionCardUebersicht
                                        key={position.positionsId}
                                        position={position}
                                        zugewiesenAn={zugewiesenAnName || ''}
                                    />
                                );
                            })}
                        </div>
                    </div>
                ))}
                {positionenGruppen.length === 0 && (
                    <p>{`Keine ${title.toLowerCase()} in diesem Filter.`}</p>
                )}
            </div>
        </div>
    );
};

export default PositionenGruppe;