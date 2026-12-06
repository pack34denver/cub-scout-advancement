import "./App.css";
import { loadAdvancement, parseAdvancement } from "./parser";
import type { AdventureRequirements, Scout } from "./parser";
import { downloadDenPdf, downloadScoutPdf } from "./pdfGenerator";
import { useRef, useState } from "react";
import type { JSX } from "react";
import QRCode from "react-qr-code";

const DEMO_SCOUTS: Scout[] = [
  {
    name: "Benny Baker",
    nextRank: "Tiger",
    inProgressAdventures: [
      {
        name: "Team Tiger",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/team-tiger",
        requirements: {
          "1": "Play a game with your den, or family members, that has a set of rules. Discuss why rules are important to the game you are playing.",
          "2": "With your Tiger Adult Partner, choose a job that will help your team. Follow through by doing that job at least once.",
          "3": "Play a game that requires at least 2 teams with your den, or two other family members. Afterwards discuss what it means to be part of a team and what makes a good team member.",
          "4": "Participate in a service project.",
        },
      },
      {
        name: "Tiger Circles",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/tiger-circles",
        requirements: {
          "1": "With your parent or legal guardian talk about your family's faith traditions.  Identify three holidays or celebrations that are part of your family's faith traditions. Draw a picture of your favorite family's faith tradition holiday or celebration.",
          "2": "With your family, attend a religious service OR other gathering that shows how your family expresses Family & Reverence.",
          "3": "Carry out an act of kindness.",
        },
      },
    ],
    availableAdventures: [
      {
        name: "Champions for Nature (Tiger)",
        type: 'elective',
        url: "https://www.scouting.org/cub-scout-adventures/champions-for-nature-tiger",
        requirements: {},
      },
      {
        name: "Sky is the Limit",
        type: 'elective',
        url: "https://www.scouting.org/cub-scout-adventures/sky-is-the-limit",
        requirements: {},
      },
      {
        name: "Rolling Tigers",
        type: 'elective',
        url: "https://www.scouting.org/cub-scout-adventures/rolling-tigers",
        requirements: {},
      },
    ],
    completedAdventures: [
      {
        name: "Tiger Bites",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/tiger-bites",
        requirements: {},
      },
      {
        name: "Tiger's Roar",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/tigers-roar",
        requirements: {},
      },
    ],
  },
  {
    name: "Cora Carter",
    nextRank: "Tiger",
    inProgressAdventures: [
      {
        name: "Tigers in the Wild",
        type: 'elective',
        url: "https://www.scouting.org/cub-scout-adventures/tigers-in-the-wild",
        requirements: {
          "1": "Identify the Cub Scout Six Essentials. Show what you do with each item.",
          "2": "With your den leader or Tiger adult partner, learn about the Outdoor Code.",
          "3": "With your den, pack, or family, take a walk outside spending for at least 20 minutes exploring the outdoors with your Cub Scout Six Essentials. While outside, identify things that you see with your Tiger adult partner that are natural and things that are manmade.",
          "4": "Identify common animals that are found where you live. Learn which of those animals is domesticated and which animal is wild. Draw a picture of your favorite animal.",
          "5": "Look for a tree where you live. Describe how this tree is helpful.",
        },
      },
    ],
    availableAdventures: [
      {
        name: "Floats And Boats",
        type: 'elective',
        url: "https://www.scouting.org/cub-scout-adventures/floats-and-boats",
        requirements: {},
      },
      {
        name: "Safe And Smart",
        type: 'elective',
        url: "https://www.scouting.org/cub-scout-adventures/safe-and-smart",
        requirements: {},
      },
    ],
    completedAdventures: [
      {
        name: "Team Tiger",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/team-tiger",
        requirements: {},
      },
    ],
  },
  {
    name: "Danny Davis",
    nextRank: "Wolf",
    inProgressAdventures: [
      {
        name: "Council Fire",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/council-fire",
        requirements: {
          "1": "Learn how to properly care for and fold the United States flag. With your den or pack, participate in a flag ceremony.",
          "2": "Identify three points of the Scout Law that are important to being a good neighbor.",
          "3": "Build a model of your home.",
          "4": "Using the same materials from requirement 3, create a model of a building in your community.",
          "5": "Using the models built in requirements 3 and 4, create a neighborhood.",
          "6": "Participate in a service project. Explain how your volunteering is helpful to your neighborhood.",
        },
      },
      {
        name: "Paws on the Path",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/paws-on-the-path",
        requirements: {
          "1": "Identify the Cub Scout Six Essentials. Show what you do with each item.",
          "2": "Learn about the buddy system and how it works in the outdoors. Pick a buddy for your walk.",
          "3": "Identify appropriate clothes and shoes for your walk outside. Do your best to wear them on your walk.",
          "4": "Learn about the Outdoor Code and Leave No Trace Principle for Kids.",
          "5": "With your den, pack, or family, take a walk outside for at least 30 minutes to explore nature in your surroundings. Describe four different animals, domestic or wild, that you could see on your walk.",
        },
      },
    ],
    availableAdventures: [
      {
        name: "Safety in Numbers",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/safety-in-numbers",
        requirements: {},
      },
      {
        name: "Footsteps",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/footsteps",
        requirements: {},
      },
    ],
    completedAdventures: [
      {
        name: "Running With the Pack",
        type: 'required',
        url: "https://www.scouting.org/cub-scout-adventures/running-with-the-pack",
        requirements: {},
      },
    ],
  },
];

// Helper to derive den logo filename
const getDenLogoName = (rankName: string) => {
  return rankName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
};

// Helper to derive adventure image filename
const getAdventureImageFilename = (rank: string, advName: string): string => {
  const cleanRankName = rank.toLowerCase().trim().replaceAll(" ", "-");
  const cleanName = advName
    .replace(/\s*\([^)]+\)\s*$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return new URL(
    `./assets/img/${cleanRankName}/${cleanName}.png`,
    import.meta.url,
  ).href;
};

interface PrintScoutButtonProps {
  scout: Scout;
  rank: string;
  denLogoPath: string;
}

const PrintScoutButton = ({
  scout,
  rank,
  denLogoPath,
}: PrintScoutButtonProps) => {
  const [exporting, setExporting] = useState(false);

  const handleClick = async () => {
    try {
      setExporting(true);
      await downloadScoutPdf(
        scout,
        rank,
        denLogoPath,
        getAdventureImageFilename,
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      disabled={exporting}
      onClick={handleClick}
      style={{
        padding: "0.35rem 0.75rem",
        margin: 0,
        fontSize: "0.85rem",
        lineHeight: 1.2,
        alignSelf: "center",
        flexShrink: 0,
        cursor: exporting ? "wait" : "pointer",
      }}
    >
      {exporting ? "⏳ Building PDF..." : "📄 Download PDF"}
    </button>
  );
};

interface PrintDenButtonProps {
  rank: string;
  denScouts: Scout[];
  denLogoPath: string;
}

const PrintDenButton = ({
  rank,
  denScouts,
  denLogoPath,
}: PrintDenButtonProps) => {
  const [exporting, setExporting] = useState(false);

  const handleClick = async () => {
    try {
      setExporting(true);
      await downloadDenPdf(
        rank,
        denScouts,
        denLogoPath,
        getAdventureImageFilename,
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      disabled={exporting}
      onClick={handleClick}
      style={{
        margin: 0,
        padding: "0.35rem 0.75rem",
        fontSize: "0.85rem",
        lineHeight: 1.2,
        flexShrink: 0,
        cursor: exporting ? "wait" : "pointer",
      }}
    >
      {exporting
        ? "⏳ Building Den PDF..."
        : `📄 Download Den PDF (${denScouts.length})`}
    </button>
  );
};

interface CsvLoaderButtonProps {
  onFileLoaded: (csvText: string) => void;
  buttonText?: string;
}

const CsvLoaderButton = ({
  onFileLoaded,
  buttonText = "Load CSV File",
}: CsvLoaderButtonProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") {
        onFileLoaded(text);
      }
    };
    reader.readAsText(file);

    event.target.value = "";
  };

  return (
    <>
      <input
        type="file"
        accept=".csv"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <button onClick={handleButtonClick} className="load-btn">
        {buttonText}
      </button>
    </>
  );
};

const AdventureTitle = ({
  rank,
  adventure,
}: {
  rank: string;
  adventure: AdventureRequirements;
}): JSX.Element => {
  const advImgPath = getAdventureImageFilename(rank, adventure.name);
  return (
    <div
      style={{
        fontWeight: "bold",
        marginBottom: "0.4em",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-start",
        gap: "0.5em",
      }}
    >
      <img
        src={advImgPath}
        alt=""
        style={{
          width: "36px",
          height: "36px",
          objectFit: "contain",
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: "1.05rem", textAlign: "left" }}>
        {adventure.name}
      </span>
    </div>
  );
};

const AdventureQRCode = ({
  adventure,
}: {
  adventure: AdventureRequirements;
}): JSX.Element => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minWidth: "60px",
      }}
    >
      <div
        data-url={adventure.url}
        style={{
          width: "60px",
          height: "60px",
        }}
      >
        <QRCode
          value={adventure.url}
          size={60}
          fgColor="#000000"
          bgColor="#ffffff"
        />
      </div>
      <a
        href={adventure.url}
        target="_blank"
        rel="noreferrer"
        style={{
          fontSize: "0.65rem",
          color: "#3182ce",
          textDecoration: "none",
          marginTop: "3px",
          textAlign: "center",
        }}
      >
        See adventure
      </a>
    </div>
  );
};

interface AdventureCardProps {
  rank: string;
  adventure: AdventureRequirements;
}

const InProgressAdventureCard = ({
  rank,
  adventure,
}: AdventureCardProps): JSX.Element => (
  <div
    className="adventure-card"
    style={{
      background: "#f8f9fa",
      border: "1px solid #e2e8f0",
      borderRadius: "6px",
      padding: "0.75rem",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: "15px",
    }}
  >
    <div style={{ flexGrow: 1, textAlign: "left" }}>
      <AdventureTitle rank={rank} adventure={adventure} />
      <div
        style={{
          margin: "0 0 6px 0",
          fontSize: "0.85rem",
          color: "#4a5568",
        }}
      >
        {Object.entries(adventure.requirements).map((req) => (
          <div
            key={req[0]}
            style={{
              color: "#2d3748",
              marginBottom: "3px",
            }}
          >
            <strong>{req[0]}.</strong> {req[1]}
          </div>
        ))}
      </div>
    </div>

    <AdventureQRCode adventure={adventure} />
  </div>
);

const AvailableElectiveCard = ({
  rank,
  adventure,
}: AdventureCardProps): JSX.Element => (
  <div
    className="adventure-card"
    style={{
      background: "#f8f9fa",
      border: "1px solid #e2e8f0",
      borderRadius: "6px",
      padding: "12px",
      display: "flex",
      flexDirection: "column",
      alignItems: "stretch",
      justifyContent: "space-between",
      gap: "10px",
    }}
  >
    <AdventureTitle rank={rank} adventure={adventure} />
    <div
      style={{
        display: "flex",
        justifyContent: "center",
      }}
    >
      <AdventureQRCode adventure={adventure} />
    </div>
  </div>
);

const CompletedAdventureCard = ({
  rank,
  adventure,
}: AdventureCardProps): JSX.Element => (
  <div
    className="adventure-card"
    style={{
      background: "#f8f9fa",
      border: "1px solid #e2e8f0",
      borderRadius: "6px",
      padding: "12px",
      display: "flex",
      alignItems: "center",
      gap: "10px",
    }}
  >
    <AdventureTitle rank={rank} adventure={adventure} />
  </div>
);

interface ScoutCardProps {
  scout: Scout;
  denLogoPath: string;
  rank: string;
}

const ScoutCard = ({
  scout,
  denLogoPath,
  rank,
}: ScoutCardProps): JSX.Element => {
  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: "12px",
  };

  const sectionTitleStyle = {
    color: "#333",
    margin: "0 0 0.5rem 0",
    fontSize: "1rem",
    borderBottom: "1px solid #eee",
    paddingBottom: "3px",
  };

  const emptyTextStyle = {
    fontSize: "0.85rem",
    color: "#666",
    fontStyle: "italic" as const,
  };

  return (
    <div
      className="scout-card"
      style={{
        background: "#ffffff",
        border: "1px solid #cbd5e0",
        borderRadius: "8px",
        padding: "1.5rem",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          borderBottom: "2px solid var(--primary, #2b6cb0)",
          paddingBottom: "0.5rem",
          marginBottom: "1rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            minWidth: 0,
          }}
        >
          <img
            src={denLogoPath}
            alt=""
            style={{
              width: "32px",
              height: "32px",
              objectFit: "contain",
              flexShrink: 0,
            }}
            onError={(e: any) => {
              e.target.style.display = "none";
            }}
          />
          <h3
            style={{
              margin: 0,
              fontSize: "1.2rem",
              lineHeight: 1.2,
              color: "var(--primary, #2b6cb0)",
            }}
          >
            {scout.name}
          </h3>
        </div>

        <PrintScoutButton scout={scout} rank={rank} denLogoPath={denLogoPath} />
      </div>

      {/* Pending / In Progress Adventures */}
      <div className="adventure-section" style={{ marginBottom: "1.25rem" }}>
        <h4 className="adventure-section-title" style={sectionTitleStyle}>
          ⏳ In Progress
        </h4>
        {scout.inProgressAdventures.length === 0 ? (
          <p style={{ ...emptyTextStyle, margin: "0 0 1rem 0" }}>
            No adventures currently in progress.
          </p>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              marginBottom: "1rem",
            }}
          >
            {scout.inProgressAdventures.map((adv, aIdx) => (
              <InProgressAdventureCard key={aIdx} rank={rank} adventure={adv} />
            ))}
          </div>
        )}
      </div>

      {/* Available Electives */}
      <div className="adventure-section" style={{ marginBottom: "1.25rem" }}>
        <h4 className="adventure-section-title" style={sectionTitleStyle}>
          📌 Available Electives
        </h4>
        {scout.availableAdventures.length === 0 ? (
          <p style={{ ...emptyTextStyle, margin: "0 0 1rem 0" }}>
            No remaining available electives.
          </p>
        ) : (
          <div
            className="adventure-grid"
            style={{ ...gridStyle, marginBottom: "1rem" }}
          >
            {scout.availableAdventures.map((adv, aIdx) => (
              <AvailableElectiveCard key={aIdx} rank={rank} adventure={adv} />
            ))}
          </div>
        )}
      </div>

      {/* Completed Adventures */}
      <div className="adventure-section">
        <h4 className="adventure-section-title" style={sectionTitleStyle}>
          🎉 Completed
        </h4>
        {scout.completedAdventures.length === 0 ? (
          <p style={{ ...emptyTextStyle, margin: 0 }}>
            No adventures completed yet.
          </p>
        ) : (
          <div className="adventure-grid" style={gridStyle}>
            {scout.completedAdventures.map((adv, aIdx) => (
              <CompletedAdventureCard key={aIdx} rank={rank} adventure={adv} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function App() {
  const [scouts, setScouts] = useState<Scout[] | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileLoaded = async (csvText: string) => {
    try {
      setLoading(true);
      setError(null);
      const rows = await loadAdvancement(csvText);
      const parsedScouts = await parseAdvancement(rows);
      setScouts(parsedScouts);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to parse advancement report.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemo = () => {
    setError(null);
    setScouts(DEMO_SCOUTS);
  };

  const handleReset = () => {
    setScouts(null);
    setError(null);
  };

  // Group scouts by nextRank (Den)
  const scoutsByDen = scouts
    ? scouts.reduce(
        (acc, scout) => {
          const rank = scout.nextRank || "Unknown";
          if (!acc[rank]) acc[rank] = [];
          acc[rank].push(scout);
          return acc;
        },
        {} as Record<string, Scout[]>,
      )
    : {};

  return (
    <div
      className="app-container"
      style={{
        padding: "2rem",
        maxWidth: "1200px",
        margin: "0 auto",
        fontFamily: "sans-serif",
      }}
    >
      <header style={{ marginBottom: "2rem", textAlign: "center" }}>
        <h1>⚜️ Cub Scout Advancement Reporting</h1>
        <p>Transform Scoutbook-generated CSV files into advancement reports.</p>
      </header>

      {!scouts && (
        <div
          style={{
            textAlign: "center",
            marginBottom: "2rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "0.75rem",
            }}
          >
            <CsvLoaderButton
              onFileLoaded={handleFileLoaded}
              buttonText="Select Scoutbook CSV Report"
            />
            <button
              type="button"
              onClick={handleLoadDemo}
              style={{ cursor: "pointer" }}
            >
              🧪 Try Demo Report
            </button>
          </div>
          {loading && (
            <p style={{ marginTop: "0.25rem", color: "#3182ce" }}>
              Processing advancement report...
            </p>
          )}
          {error && (
            <p style={{ marginTop: "0.25rem", color: "red" }}>Error: {error}</p>
          )}
        </div>
      )}

      {scouts && (
        <div style={{ marginBottom: "2rem", textAlign: "center" }}>
          <button
            onClick={handleReset}
            style={{ padding: "0.5rem 1rem", cursor: "pointer" }}
          >
            Upload Another Report
          </button>
          <p style={{ marginTop: "0.5rem", fontWeight: "bold" }}>
            {scouts.length} Scouts analyzed successfully.
          </p>
        </div>
      )}

      {scouts &&
        Object.entries(scoutsByDen).map(([rank, denScouts]) => {
          const denLogoKey = getDenLogoName(rank);
          const denLogoPath = new URL(
            `./assets/img/logos/${denLogoKey}.png`,
            import.meta.url,
          ).href;

          return (
            <section key={rank} style={{ marginBottom: "2.5rem" }}>
              <h2
                style={{
                  color: "var(--primary, #2b6cb0)",
                  borderBottom: "2px solid #e2e8f0",
                  paddingBottom: "0.5rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <img
                  src={denLogoPath}
                  alt={rank}
                  style={{
                    width: "40px",
                    height: "40px",
                    objectFit: "contain",
                  }}
                  onError={(e: any) => {
                    e.target.style.display = "none";
                  }}
                />
                {rank} ({denScouts.length} Scout{denScouts.length == 1 ? "" : "s" })
                <PrintDenButton
                  rank={rank}
                  denScouts={denScouts}
                  denLogoPath={denLogoPath}
                />
              </h2>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "1.5rem",
                  marginTop: "1rem",
                }}
              >
                {denScouts.map((scout, sIdx) => {
                  const scoutKey = `${rank}-${scout.name}-${sIdx}`;
                  return (
                    <ScoutCard
                      key={scoutKey}
                      scout={scout}
                      denLogoPath={denLogoPath}
                      rank={rank}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}

      {!scouts && (
        <section
          style={{
            marginTop: "3rem",
            background: "#f7fafc",
            padding: "1.5rem",
            borderRadius: "8px",
          }}
        >
          <h3>Instructions</h3>
          <ul style={{ fontSize: "0.9rem", color: "#4a5568" }}>
            <li>
              In Scoutbook, open{" "}
              <a
                href="https://advancements.scouting.org/reports#custom"
                target="_blank"
              >
                Reports Custom Reports
              </a>
              .
            </li>
            <li>
              Click "+ New Report", and then select "New Custom Report (Report
              Builder)".
            </li>
            <li>
              Include from Settings: "Show Empty Requirements", "Show
              Requirement Descriptions", "Show CS Adventure Requirements", "Show
              Next Rank".
            </li>
            <li>
              Include from Selections: "Rank Status", "Rank Requirements",
              "Required Adventures", "Elective Adventures".
            </li>
            <li>Include the Scouts that you'd like to get a report for.</li>
            <li>
              Save under a "Report Title" you'd remember, and Run (if it fails,
              try selecting fewer scouts/just one Den)
            </li>
            <li>
              Once the report is generated, download the CSV version, and upload
              it here.
            </li>
          </ul>
          <figure style={{ margin: "1.25rem 0 0 0", textAlign: "center" }}>
            <img
              src={
                new URL("./assets/img/report-options.png", import.meta.url).href
              }
              alt="Scoutbook Custom Report Builder settings and selection checkboxes"
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius: "6px",
                border: "1px solid #cbd5e0",
              }}
            />
          </figure>
          <h3>Example report</h3>
          <figure style={{ margin: "1.25rem 0 0 0", textAlign: "center" }}>
            <img
              src={
                new URL("./assets/img/example-report.png", import.meta.url).href
              }
              alt="Example report for one Tiger Scout"
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius: "6px",
                border: "1px solid #cbd5e0",
              }}
            />
          </figure>
        </section>
      )}
      <footer
        style={{
          marginTop: "auto",
          paddingTop: "2.5rem",
          paddingBottom: "1rem",
          textAlign: "center",
          fontSize: "0.85rem",
          color: "#718096",
        }}
      >
        Made with ⚜️ in CO - Data is fully processed on your browser -{" "}
        <a
          href="https://github.com/pack34denver/cub-scout-advancement"
          target="_blank"
          style={{ textDecoration: "none" }}
        >
          🤖 see source
        </a>
      </footer>
    </div>
  );
}
