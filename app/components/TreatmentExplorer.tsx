"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { buildWhatsAppUrl } from "../lib/links";

type TreatmentGroup = {
  label?: string;
  items: string[];
};

type TreatmentCategory = {
  id: string;
  number: string;
  tab: string;
  title: string;
  description: string;
  groups: TreatmentGroup[];
};

const categories: TreatmentCategory[] = [
  {
    id: "armonizacion",
    number: "01",
    tab: "Armonización facial",
    title: "Armonización facial y líneas de expresión",
    description:
      "Tratamientos médicos estéticos orientados a acompañar la expresión del rostro, suavizar líneas y equilibrar proporciones, respetando siempre la anatomía y la identidad de cada persona.",
    groups: [
      {
        label: "Expresión facial",
        items: [
          "Tratamiento de líneas de expresión de frente, entrecejo y patas de gallo",
          "Prevención y tratamiento de arrugas dinámicas",
          "Armonización de la expresión facial",
          "Corrección de asimetrías faciales seleccionadas",
          "Tratamiento de líneas nasales (bunny lines)",
          "Tratamiento de bandas platismales del cuello",
          "Tratamiento del bruxismo",
          "Tratamiento de la hiperhidrosis"
        ]
      },
      {
        label: "Volumen y armonización",
        items: [
          "Perfilado, hidratación y aumento de volumen de labios",
          "Tratamiento de surcos nasogenianos",
          "Tratamiento de líneas de marioneta",
          "Restauración de volumen facial en zonas seleccionadas",
          "Armonización facial personalizada"
        ]
      }
    ]
  },
  {
    id: "bioestimulacion",
    number: "02",
    tab: "Bioestimulación y firmeza",
    title: "Bioestimulación y firmeza",
    description:
      "Opciones médicas para estimular los procesos naturales de la piel y mejorar de forma progresiva su firmeza, elasticidad y calidad.",
    groups: [
      {
        label: "Estructura y firmeza",
        items: [
          "Ácido poli-L-láctico (Sculptra)",
          "Hilos de polidioxanona (PDO) monofilamento",
          "Bioestimulación facial, cervical y corporal en zonas seleccionadas",
          "Tratamientos orientados a mejorar la firmeza, elasticidad y calidad de la piel"
        ]
      },
      {
        label: "Regeneración",
        items: [
          "Plasma rico en plaquetas (PRP)",
          "Polinucleótidos y PDRN (ADN de salmón), según el producto utilizado"
        ]
      }
    ]
  },
  {
    id: "piel",
    number: "03",
    tab: "Calidad de piel",
    title: "Calidad y rejuvenecimiento de la piel",
    description:
      "Protocolos para revitalizar, hidratar y mejorar la calidad de la piel del rostro, cuello y manos, diseñados según una valoración médica individual.",
    groups: [
      {
        items: [
          "Mesoterapia facial con NCTF 135 HA",
          "Microneedling médico (Dermapen)",
          "Protocolos de hidratación y revitalización cutánea",
          "Rejuvenecimiento de rostro, cuello y manos",
          "Tratamientos combinados para mejorar la calidad de la piel"
        ]
      }
    ]
  },
  {
    id: "manchas",
    number: "04",
    tab: "Manchas y acné",
    title: "Manchas, acné y textura",
    description:
      "Valoración y manejo médico de alteraciones frecuentes de la piel, con planes de cuidado personalizados y seguimiento.",
    groups: [
      {
        items: [
          "Manejo del melasma",
          "Tratamiento de hiperpigmentación postinflamatoria",
          "Tratamiento de manchas asociadas al fotoenvejecimiento",
          "Peelings químicos médicos",
          "Manejo médico del acné",
          "Tratamiento de cicatrices de acné",
          "Mejoramiento de textura cutánea y apariencia de poros",
          "Protocolos personalizados de skincare"
        ]
      }
    ]
  },
  {
    id: "capilar",
    number: "05",
    tab: "Medicina capilar",
    title: "Medicina capilar",
    description:
      "Evaluación médica de la salud del cuero cabelludo y el cabello para orientar alternativas de manejo de acuerdo con el diagnóstico.",
    groups: [
      {
        items: [
          "Valoración médica capilar",
          "Protocolos de rehabilitación capilar",
          "Tratamientos para la caída del cabello, según diagnóstico médico",
          "Plasma rico en plaquetas capilar",
          "Mesoterapia capilar",
          "Protocolos orientados a favorecer la salud del cuero cabelludo y el fortalecimiento capilar"
        ]
      }
    ]
  },
  {
    id: "corporal",
    number: "06",
    tab: "Corporal",
    title: "Medicina estética corporal",
    description:
      "Alternativas seleccionadas para acompañar objetivos de firmeza y calidad de la piel, siempre bajo valoración e indicación médica.",
    groups: [
      {
        items: [
          "Tratamiento de adiposidad localizada, según valoración e indicación médica",
          "Bioestimulación de colágeno corporal con hilos PDO",
          "Tratamientos orientados a mejorar la firmeza y calidad de la piel"
        ]
      }
    ]
  }
];

export default function TreatmentExplorer() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const category = categories[active];

  const onTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + direction + categories.length) % categories.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="treatment-explorer">
      <div
        className="treatment-tabs"
        role="tablist"
        aria-label="Categorías de tratamientos"
      >
        {categories.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={active === index}
            aria-controls={`panel-${item.id}`}
            tabIndex={active === index ? 0 : -1}
            className={`treatment-tab ${active === index ? "is-active" : ""}`}
            onClick={() => setActive(index)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <div
        key={category.id}
        className="treatment-panel"
        role="tabpanel"
        id={`panel-${category.id}`}
        aria-labelledby={`tab-${category.id}`}
      >
        <div className="treatment-panel-head">
          <div>
            <span className="panel-number">{category.number} —</span>
            <h3>{category.title}</h3>
            <p>{category.description}</p>
          </div>
          <a
            className="button button-outline"
            href={buildWhatsAppUrl(
              `Hola, Dra. Tania. Quisiera información sobre ${category.title.toLowerCase()}.`
            )}
            target="_blank"
            rel="noreferrer"
          >
            Consultar por WhatsApp <ArrowUpRight size={15} />
          </a>
        </div>

        <div
          className={`treatment-groups ${
            category.groups.length === 1 ? "single" : ""
          }`}
        >
          {category.groups.map((group) => (
            <div
              className="treatment-group"
              key={group.label ?? category.id}
            >
              {group.label && <h4>{group.label}</h4>}
              <ul>
                {group.items.map((item) => (
                  <li key={item}>
                    <Check size={14} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
