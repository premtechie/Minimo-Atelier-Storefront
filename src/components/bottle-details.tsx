import { SafeImg } from "./safe-img";
import { Icon, type IconName } from "./icon";
import { DetailTabs, type DetailTab } from "./detail-tabs";
import type { CareItem } from "./pdp";
import { materialPic, type DimensionPic, type MaterialPics } from "@/lib/bottles";
import { measures, pointIcon, type CareTip, type Described } from "@/lib/description";

/** The bottle's own photo with its height and width drawn beside it. */
function DimensionPicture({ pic, tall, wide, name }: { pic: DimensionPic; tall: string; wide: string; name: string }) {
  const x = pic.left - 85;
  const y = pic.bottom + 38;
  const mid = (a: number, b: number) => (a + b) / 2;
  return (
    <figure className="d-dims-pic">
      <SafeImg src={pic.src} alt={`${name}: ${tall} tall and ${wide} wide`} loading="lazy" decoding="async" />
      <svg viewBox="0 0 1000 1000" aria-hidden="true">
        <defs>
          <marker id="dims-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" />
          </marker>
        </defs>
        <path className="d-dims-line" markerStart="url(#dims-tip)" markerEnd="url(#dims-tip)" d={`M${x} ${pic.top}V${pic.bottom}`} />
        <path className="d-dims-line" markerStart="url(#dims-tip)" markerEnd="url(#dims-tip)" d={`M${pic.left} ${y}H${pic.right}`} />
        <text x={x - 22} y={mid(pic.top, pic.bottom)} transform={`rotate(-90 ${x - 22} ${mid(pic.top, pic.bottom)})`}>
          {tall}
        </text>
        <text x={pic.right + 70} y={y + 14}>
          {wide}
        </text>
      </svg>
    </figure>
  );
}

const Tile = ({ icon, title, text }: { icon: IconName; title: string; text?: string | null }) => (
  <li>
    <span className="d-care-icon">
      <Icon name={icon} size={22} />
    </span>
    <span>
      <strong>{title}</strong>
      {text && <span>{text}</span>}
    </span>
  </li>
);

/** A material shown on the part of the bottle it makes. */
const PartCard = ({ src, title, text }: { src: string; title: string; text: string | null }) => (
  <li>
    <SafeImg src={src} alt="" loading="lazy" decoding="async" />
    <strong>{title}</strong>
    {text && <span>{text}</span>}
  </li>
);

/** "304 stainless steel (body)" is the material and the part it makes. */
const materialParts = (s: string) =>
  s.split(/,\s*(?![^(]*\))/).map((m) => {
    const hit = /^(.+?)\s*\((.+)\)$/.exec(m.trim());
    const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    return hit ? { title: cap(hit[1]), text: cap(hit[2]) } : { title: cap(m.trim()), text: null };
  });

type Props = {
  name: string;
  said: Described | null;
  /** Shown when the shop has not written a description. */
  fallback: string;
  capacity?: string | null;
  material?: string | null;
  pic?: DimensionPic;
  materialPics?: MaterialPics;
  care: { tips: CareTip[]; notes: string[] };
  /** How it is wrapped and sent. */
  service: CareItem[];
};

/** What a bottle is, its features, and its measurements, materials and care behind tabs. */
export function BottleDetails({ name, said, fallback, capacity, material, pic, materialPics, care, service }: Props) {
  const specs = said?.specs ?? {};
  const marks = measures(specs.size);
  const rows = ([["Dimensions", specs.size], ["Weight", specs.weight], ["Capacity", capacity], ["In the box", specs.box]] as [string, string | null | undefined][]).filter((r): r is [string, string] => !!r[1]);
  const made = specs.materials ?? material;
  const words = said ? said.intro : [fallback];
  const tabs: DetailTab[] = [
    ...(rows.length
      ? [
          {
            id: "size",
            label: specs.size ? "Dimensions" : "Size",
            body: (
              <div className="d-dims">
                {pic && marks && <DimensionPicture pic={pic} {...marks} name={name} />}
                <dl className="d-dims-list">
                  {rows.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ),
          },
        ]
      : []),
    ...(made
      ? [
          {
            id: "materials",
            label: "Materials",
            body: (
              <ul className={materialPics ? "d-parts" : "d-tiles"}>
                {materialParts(made).map((m) => {
                  const src = materialPic(m.title, materialPics);
                  return src ? <PartCard key={m.title} src={src} {...m} /> : <Tile key={m.title} icon="gem" {...m} />;
                })}
              </ul>
            ),
          },
        ]
      : []),
    {
      id: "care",
      label: "Care",
      body: (
        <>
          <ul className="d-tiles">
            {care.tips.map((t) => (
              <Tile key={t.label} icon={t.icon} title={t.label} />
            ))}
          </ul>
          {care.notes.length > 0 && <p className="d-tab-note">{care.notes.join(" ")}</p>}
        </>
      ),
    },
    {
      id: "more",
      label: "More information",
      body: (
        <>
          <h4 className="d-more-title">About {name}</h4>
          {[said?.lead, ...words, ...(said?.more ?? [])].filter(Boolean).map((t) => (
            <p key={t} className="d-more-text">
              {t}
            </p>
          ))}
          {!!said?.points.length && (
            <>
              <h4 className="d-more-title">Highlights</h4>
              <ul className="d-more-list">
                {said.points.map((p) => (
                  <li key={p.line}>
                    <Icon name="check" size={18} />
                    <span>
                      <strong>{p.title}</strong>
                      {p.text && `: ${p.text}`}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h4 className="d-more-title">Wrapping and delivery</h4>
          <ul className="d-tiles">
            {service.map((s) => (
              <Tile key={s.label} icon={s.icon ?? "gift"} title={s.value ?? s.label} text={s.value ? s.label : null} />
            ))}
          </ul>
        </>
      ),
    },
  ];
  return (
    <section className="d-bottle" aria-labelledby="h-about">
      <p className="d-eyebrow">Description</p>
      <h2 className="d-section-title d-bottle-lead" id="h-about">
        {said?.lead ?? `About ${name}`}
      </h2>
      {words.map((t) => (
        <p key={t} className="d-story-body">
          {t}
        </p>
      ))}
      {!!said?.points.length && (
        <>
          <h3 className="d-bottle-sub">Product features</h3>
          <ul className="d-tiles d-tiles--cards">
            {said.points.map((p) => (
              <Tile key={p.line} icon={pointIcon(p)} title={p.title} text={p.text} />
            ))}
          </ul>
        </>
      )}
      <h3 className="d-bottle-sub">Product details</h3>
      <DetailTabs tabs={tabs} />
    </section>
  );
}
