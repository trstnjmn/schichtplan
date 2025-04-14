import {ExtraSchichtIcon, FunkIcon, RaeumungspositionIcon, TeamHeader} from "@/app/components/Icons";

interface CardHeaderProbs {
    item: {
        position?: string;
        name?: string;
        team: string;
        extraschicht?: boolean;
        raeumungsposition?: boolean;
        funk?: boolean;
    };
}

export const CardHeader = ({ item }: CardHeaderProbs) => {
    return (
        <div
            className="flex flex-col bg-base-300/10 rounded-t-lg px-4 py-2 text-xl font-bold min-h-16">
            <div className="flex justify-between items-center gap-2">
                <h2 className="card-title">{item.name}{item.position}</h2>
                <div>
                    <TeamHeader teamHeader={item.team}/>
                    <div className="flex justify-end items-center gap-2">
                        {item.extraschicht && (
                            <ExtraSchichtIcon/>
                        )}
                        {item.raeumungsposition && (
                            <RaeumungspositionIcon/>
                        )}
                        {item.funk && (
                            <FunkIcon/>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};