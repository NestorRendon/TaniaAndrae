"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";

type ResultItem = {
  src: string;
  category: string;
  title: string;
  description: string;
};

const results: ResultItem[] = [
  {
    src: "/images/resultados/frente-1.jpeg",
    category: "Líneas de expresión",
    title: "Líneas de expresión · frente",
    description:
      "Registro antes y después de un tratamiento médico orientado a suavizar las líneas horizontales de la frente."
  },
  {
    src: "/images/resultados/piel-1.jpeg",
    category: "Calidad de piel",
    title: "Calidad de piel · rostro y textura",
    description:
      "Registro antes y después de un protocolo orientado a mejorar la textura y la calidad de la piel del rostro."
  },
  {
    src: "/images/resultados/frente-2.jpeg",
    category: "Líneas de expresión",
    title: "Armonización de la expresión · frente",
    description:
      "Registro antes y después de un tratamiento de líneas de expresión en la frente."
  },
  {
    src: "/images/resultados/armonizacion-1.jpeg",
    category: "Armonización facial",
    title: "Armonización facial · rostro completo",
    description:
      "Registro antes y después de una valoración y tratamiento de armonización facial personalizado."
  },
  {
    src: "/images/resultados/frente-3.jpeg",
    category: "Líneas de expresión",
    title: "Líneas de expresión · frente",
    description:
      "Registro antes y después de un tratamiento orientado a suavizar las líneas de la frente."
  },
  {
    src: "/images/resultados/piel-2.jpeg",
    category: "Calidad de piel",
    title: "Calidad de piel · perfil facial",
    description:
      "Registro antes y después de un protocolo enfocado en la calidad y luminosidad de la piel."
  },
  {
    src: "/images/resultados/frente-4.jpeg",
    category: "Líneas de expresión",
    title: "Líneas de expresión · frente y entrecejo",
    description:
      "Registro antes y después de un tratamiento médico de líneas de expresión en frente y entrecejo."
  },
  {
    src: "/images/resultados/piel-3.jpeg",
    category: "Calidad de piel",
    title: "Calidad de piel · rostro",
    description:
      "Registro antes y después de un protocolo de mejoramiento de la calidad y textura cutánea."
  },
  {
    src: "/images/resultados/frente-5.jpeg",
    category: "Líneas de expresión",
    title: "Líneas de expresión · frente",
    description:
      "Registro antes y después de un tratamiento de líneas de expresión en la frente."
  }
];

const filters = [
  "Todos",
  ...Array.from(new Set(results.map((item) => item.category)))
];

export default function ResultsGallery() {
  const [filter, setFilter] = useState("Todos");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      filter === "Todos"
        ? results
        : results.filter((item) => item.category === filter),
    [filter]
  );

  const close = useCallback(() => setActiveIndex(null), []);

  const step = useCallback(
    (direction: number) => {
      setActiveIndex((current) => {
        if (current === null) return null;
        return (current + direction + filtered.length) % filtered.length;
      });
    },
    [filtered.length]
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeIndex, close, step]);

  const activeItem =
    activeIndex === null ? null : filtered[activeIndex] ?? null;

  return (
    <>
      <div
        className="results-filters"
        role="group"
        aria-label="Filtrar resultados"
      >
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            className={`results-filter ${filter === item ? "is-active" : ""}`}
            aria-pressed={filter === item}
            onClick={() => {
              setFilter(item);
              setActiveIndex(null);
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="results-grid">
        {filtered.map((item, index) => (
          <figure className="result-card" key={item.src}>
            <button
              type="button"
              className="result-button"
              aria-label={`Ampliar imagen: ${item.title}`}
              onClick={() => setActiveIndex(index)}
            >
              <div className="result-image">
                <Image
                  src={item.src}
                  alt={`Antes y después: ${item.title}`}
                  fill
                  sizes="(max-width: 680px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="result-img"
                />
                <span className="result-badge">Antes · Después</span>
                <span className="result-zoom" aria-hidden="true">
                  <Maximize2 size={15} />
                </span>
              </div>
              <figcaption>
                <span>{item.category}</span>
                <strong>{item.title}</strong>
              </figcaption>
            </button>
          </figure>
        ))}
      </div>

      {activeItem && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={close}
        >
          <button
            type="button"
            className="lightbox-close"
            aria-label="Cerrar imagen"
            onClick={(event) => {
              event.stopPropagation();
              close();
            }}
          >
            <X size={21} />
          </button>

          <button
            type="button"
            className="lightbox-nav prev"
            aria-label="Imagen anterior"
            onClick={(event) => {
              event.stopPropagation();
              step(-1);
            }}
          >
            <ArrowLeft size={21} />
          </button>

          <div
            className="lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="lightbox-img"
              src={activeItem.src}
              alt={`Antes y después: ${activeItem.title}`}
            />
            <div className="lightbox-caption">
              <span>{activeItem.category}</span>
              <strong>{activeItem.title}</strong>
              <p>{activeItem.description}</p>
            </div>
          </div>

          <button
            type="button"
            className="lightbox-nav next"
            aria-label="Imagen siguiente"
            onClick={(event) => {
              event.stopPropagation();
              step(1);
            }}
          >
            <ArrowRight size={21} />
          </button>
        </div>
      )}
    </>
  );
}
