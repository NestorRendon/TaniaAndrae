import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  Clock,
  GraduationCap,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Quote,
  ShieldCheck,
  Sparkles,
  Stethoscope
} from "lucide-react";
import SiteHeader from "./components/SiteHeader";
import TreatmentExplorer from "./components/TreatmentExplorer";
import ResultsGallery from "./components/ResultsGallery";
import {
  EMAIL,
  INSTAGRAM_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_URL,
  buildWhatsAppUrl
} from "./lib/links";

const values = [
  "Seguridad médica",
  "Naturalidad",
  "Ética profesional",
  "Atención personalizada",
  "Confianza",
  "Bienestar",
  "Respeto por la belleza individual"
];

const pillars = [
  {
    number: "01",
    title: "Seguridad médica",
    description:
      "Cada procedimiento se realiza con criterio médico, ética profesional y evidencia científica."
  },
  {
    number: "02",
    title: "Naturalidad",
    description:
      "Buscamos resultados armónicos, naturales y progresivos, respetando la anatomía y la identidad de cada persona."
  },
  {
    number: "03",
    title: "Ética profesional",
    description:
      "Valoración honesta, expectativas realistas y decisiones tomadas pensando siempre en tu bienestar."
  },
  {
    number: "04",
    title: "Atención personalizada",
    description:
      "Escucha, evaluación individual y seguimiento médico en cada etapa de tu proceso."
  }
];

const steps = [
  {
    number: "01",
    title: "Valoración médica",
    description:
      "Evaluación individualizada de tus necesidades, objetivos y antecedentes, con escucha y criterio médico."
  },
  {
    number: "02",
    title: "Plan personalizado",
    description:
      "Diseño de un plan de tratamiento a tu medida, con expectativas realistas y opciones adecuadas para ti."
  },
  {
    number: "03",
    title: "Procedimiento",
    description:
      "Tratamientos médicos estéticos realizados bajo estándares de seguridad médica y ética profesional."
  },
  {
    number: "04",
    title: "Seguimiento",
    description:
      "Acompañamiento y seguimiento médico posterior a los procedimientos, además de asesoría en el cuidado de tu piel."
  }
];

const cities = [
  {
    name: "Apartadó",
    note: "Jornada de atención en Apartadó, Antioquia. La dirección se comparte al confirmar tu cita."
  },
  {
    name: "Medellín",
    note: "Jornada de atención en Medellín, Antioquia. La dirección se comparte al confirmar tu cita."
  },
  {
    name: "Frontino",
    note: "Jornada de atención en Frontino, Antioquia. La dirección se comparte al confirmar tu cita."
  }
];

const visitSteps = [
  {
    title: "Elige día y hora",
    text: "Entra a «Agendar cita», elige el tipo de valoración, la ciudad, la fecha y la hora disponibles."
  },
  {
    title: "Crea tu cuenta",
    text: "Regístrate con tu nombre, WhatsApp y correo. El horario queda reservado durante 2 horas."
  },
  {
    title: "Paga y sube tu comprobante",
    text: "Paga la seña por Nequi o transferencia Bancolombia y sube el comprobante desde tu cita."
  },
  {
    title: "Recibe la confirmación",
    text: "La Dra. Tania verifica el pago y confirma tu cita. Te comparte la dirección y las indicaciones previas."
  }
];

const faqs = [
  {
    question: "¿Qué es la medicina estética?",
    answer:
      "Es un área de la medicina enfocada en el cuidado integral de la piel, la prevención y el manejo de los signos del envejecimiento y la armonización facial, siempre con criterio médico y evidencia científica."
  },
  {
    question: "¿Necesito una valoración antes de un procedimiento?",
    answer:
      "Sí. Los procedimientos se realizan únicamente cuando existe indicación médica, tras una valoración individual que permita definir el plan más adecuado para ti."
  },
  {
    question: "¿Los resultados son inmediatos?",
    answer:
      "Dependen del tratamiento y de cada paciente. Buscamos resultados naturales, armónicos y progresivos, con seguimiento médico posterior a los procedimientos."
  },
  {
    question: "¿En qué ciudades atiendes?",
    answer:
      "Atiendo en Apartadó, Medellín y Frontino, Antioquia, bajo cita previa y de acuerdo con la disponibilidad y programación de jornadas en cada ciudad."
  },
  {
    question: "¿Cómo agendo mi cita?",
    answer:
      "Desde el botón «Agendar cita» de esta página: elige el servicio, la ciudad, la fecha y la hora, crea tu cuenta y sube tu comprobante de pago. También puedes escribir por WhatsApp al " +
      WHATSAPP_DISPLAY +
      "."
  },
  {
    question: "¿Cómo pago mi cita?",
    answer:
      "Al reservar, el horario se guarda durante 2 horas. Puedes pagar la seña por Nequi o transferencia Bancolombia y subir el comprobante desde tu cita. La cita queda confirmada cuando la Dra. Tania verifica el pago."
  },
  {
    question: "¿Puedo cancelar o cambiar mi cita?",
    answer:
      "Puedes cancelar desde «Mi cuenta» mientras la cita esté pendiente de pago o de revisión. Si ya está confirmada, escríbele a la Dra. Tania por WhatsApp para revisar un cambio según disponibilidad."
  },
  {
    question: "¿Quién realiza los procedimientos?",
    answer:
      "La Dra. Tania Elizabeth Andrade Estrada, médica y cirujana de la Universidad de Antioquia, con máster en Medicina Estética, Nutrición y Antienvejecimiento por la UDIMA (España) y 5 años de experiencia médica."
  },
  {
    question: "¿Puedo realizarme procedimientos si estoy embarazada, lactando o tengo alguna condición médica?",
    answer:
      "Cada caso debe valorarse de manera individual. Comparte tu situación durante la valoración médica para determinar la mejor conducta y las opciones seguras para ti."
  },
  {
    question: "¿Qué incluye el acompañamiento?",
    answer:
      "Evaluación individualizada, diseño de un plan de tratamiento personalizado, asesoría en cuidado de la piel, prevención y manejo de los signos del envejecimiento y seguimiento médico posterior a los procedimientos."
  }
];

export default function Home() {
  return (
    <main id="inicio">
      <SiteHeader />

      {/* Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              Medicina estética · Nutrición · Antienvejecimiento
            </p>
            <h1 id="hero-title">
              Realzamos tu belleza, <em>respetando tu esencia.</em>
            </h1>
            <p className="lead">
              Medicina estética personalizada en Apartadó, Medellín y Frontino.
              Cuidamos tu piel con criterio médico, seguridad y resultados
              naturales.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/agendar">
                Agenda tu valoración <ArrowUpRight size={17} />
              </Link>
              <a className="button button-ghost" href="#resultados">
                Ver resultados <ArrowDown size={16} />
              </a>
            </div>
            <p className="hero-booking-note">
              <CalendarDays size={15} aria-hidden="true" />
              Agenda en línea · Seña por Nequi o transferencia Bancolombia
            </p>
            <ul className="hero-trust">
              <li>
                <GraduationCap size={17} aria-hidden="true" />
                <span>
                  <strong>Médica y Cirujana</strong>
                  <small>Universidad de Antioquia</small>
                </span>
              </li>
              <li>
                <Stethoscope size={17} aria-hidden="true" />
                <span>
                  <strong>Máster en Medicina Estética</strong>
                  <small>UDIMA · España</small>
                </span>
              </li>
              <li>
                <ShieldCheck size={17} aria-hidden="true" />
                <span>
                  <strong>5 años de experiencia</strong>
                  <small>Registro profesional · ReTHUS vigente</small>
                </span>
              </li>
            </ul>
          </div>

          <div className="hero-visual">
            <div className="hero-arch">
              <Image
                src="https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1200&q=85"
                alt="Aplicación de un tratamiento facial en un espacio cálido y profesional"
                fill
                priority
                sizes="(max-width: 960px) 88vw, 44vw"
                className="hero-img"
              />
            </div>
            <div className="hero-seal" aria-hidden="true">
              <Sparkles size={15} />
              <span>Esencia</span>
              <span>Belleza</span>
              <span>Bienestar</span>
            </div>
            <div className="hero-card">
              <span className="hero-card-icon">
                <MapPin size={17} />
              </span>
              <div>
                <strong>Atención bajo cita previa</strong>
                <small>Apartadó · Medellín · Frontino</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brand values band */}
      <div className="values-band" aria-label="Valores de marca">
        <div className="container values-inner">
          {values.map((value, index) => (
            <span className="value-wrap" key={value}>
              <span className="value-item">{value}</span>
              {index < values.length - 1 && (
                <span className="dot" aria-hidden="true">
                  ✦
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Sobre mí */}
      <section className="section about" id="sobre-mi">
        <div className="container about-grid">
          <div className="about-visual">
            <div className="about-image">
              <Image
                src="https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=1100&q=85"
                alt="Procedimiento estético facial realizado con criterio médico"
                fill
                sizes="(max-width: 960px) 88vw, 40vw"
                className="cover"
              />
            </div>
            <div className="about-logo">
              <Image
                src="/images/isologo.jpeg"
                alt="Isologo de Dra. Tania Andrade: Medicina estética, nutrición y antienvejecimiento"
                width={170}
                height={170}
              />
            </div>
          </div>

          <div className="about-copy">
            <div className="kicker">01 — Sobre mí</div>
            <h2>
              La belleza no necesita transformarse.{" "}
              <em>Necesita ser comprendida.</em>
            </h2>
            <p>
              Soy <strong>Tania Elizabeth Andrade Estrada</strong>, médica y
              cirujana de la Universidad de Antioquia, con máster en Medicina
              Estética, Nutrición y Antienvejecimiento por la Universidad a
              Distancia de Madrid (UDIMA), España.
            </p>
            <p>
              Con 5 años de experiencia médica, mi práctica se orienta al
              cuidado integral de la piel, la prevención de los signos del
              envejecimiento y la armonización facial. Ofrezco tratamientos
              personalizados, respetando la anatomía, la identidad y las
              características individuales de cada paciente, buscando
              resultados naturales, armónicos y progresivos bajo criterios de
              seguridad médica, ética profesional y evidencia científica.
            </p>

            <div className="credentials">
              <div>
                <strong>5 años</strong>
                <span>Experiencia médica</span>
              </div>
              <div>
                <strong>UdeA</strong>
                <span>Médica y Cirujana · Universidad de Antioquia</span>
              </div>
              <div>
                <strong>UDIMA</strong>
                <span>
                  Máster en Medicina Estética, Nutrición y Antienvejecimiento ·
                  España
                </span>
              </div>
              <div>
                <strong>1088736850</strong>
                <span>Registro profesional · ReTHUS vigente</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tratamientos */}
      <section className="section treatments" id="tratamientos">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="kicker">02 — Tratamientos</div>
              <h2>
                Cuidarte, desde <em>lo que necesitas.</em>
              </h2>
            </div>
            <p className="section-aside">
              Cada piel y cada persona son diferentes. Por eso, el primer paso
              siempre es una valoración médica individual que orienta el plan
              más adecuado para ti.
            </p>
          </div>

          <TreatmentExplorer />

          <p className="medical-note">
            Los procedimientos se realizan únicamente cuando existe indicación
            médica, tras una valoración individual. La disponibilidad y los
            resultados dependen de cada paciente.
          </p>
        </div>
      </section>

      {/* Resultados */}
      <section className="section results" id="resultados">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="kicker">03 — Resultados</div>
              <h2>
                Resultados que <em>hablan por sí solos.</em>
              </h2>
            </div>
            <p className="section-aside">
              Ejemplos de resultados de pacientes de la Dra. Tania Andrade.
              Cada piel responde de manera distinta: los resultados dependen de
              la valoración, la indicación médica y el seguimiento de cada
              persona.
            </p>
          </div>

          <ResultsGallery />

          <p className="medical-note">
            Imágenes de resultados con fines informativos. Los resultados varían
            según cada paciente y no constituyen una garantía de resultados
            idénticos.
          </p>
        </div>
      </section>

      {/* Mi enfoque */}
      <section className="section philosophy" id="enfoque">
        <div className="container philosophy-grid">
          <div className="philosophy-visual">
            <div className="philosophy-image">
              <Image
                src="https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=1200&q=85"
                alt="Espacio de bienestar y cuidado integral"
                fill
                sizes="(max-width: 960px) 88vw, 42vw"
                className="cover"
              />
            </div>
            <blockquote className="philosophy-quote">
              <Quote size={22} aria-hidden="true" />
              <p>
                Tu esencia es el punto de partida.{" "}
                <em>Tu bienestar, el camino.</em>
              </p>
            </blockquote>
          </div>

          <div className="philosophy-copy">
            <div className="kicker kicker-light">04 — Mi enfoque</div>
            <h2>
              Creo en una medicina estética que acompaña,{" "}
              <em>no que impone.</em>
            </h2>
            <p>
              Mi enfoque combina criterio médico, escucha y expectativas
              realistas para construir planes de tratamiento acordes con cada
              persona. Respeto la anatomía, la identidad y las características
              individuales de cada paciente.
            </p>

            <div className="pillars">
              {pillars.map((pillar) => (
                <article className="pillar" key={pillar.number}>
                  <span>{pillar.number}</span>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Proceso */}
      <section className="section process" id="proceso">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="kicker">05 — Tu proceso</div>
              <h2>
                Un plan pensado <em>para ti.</em>
              </h2>
            </div>
            <p className="section-aside">
              Acompañamos cada etapa con evaluación individualizada,
              comunicación clara y seguimiento médico posterior a los
              procedimientos.
            </p>
          </div>

          <ol className="steps">
            {steps.map((step) => (
              <li key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Ubicación */}
      <section className="section locations" id="ubicacion">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="kicker">06 — Ubicación</div>
              <h2>
                Un espacio para <em>cuidarte.</em>
              </h2>
            </div>
            <p className="section-aside">
              Atención bajo cita previa, de acuerdo con la disponibilidad y
              programación de jornadas en cada ciudad.
            </p>
          </div>

          <div className="city-grid">
            {cities.map((city, index) => (
              <article className="city-card" key={city.name}>
                <div className="city-top">
                  <span>0{index + 1}</span>
                  <MapPin size={18} aria-hidden="true" />
                </div>
                <h3>{city.name}</h3>
                <p className="city-region">Antioquia, Colombia</p>
                <p>{city.note}</p>
                <Link
                  href={`/agendar?city=${encodeURIComponent(city.name)}`}
                >
                  Agendar en {city.name} <ArrowUpRight size={15} />
                </Link>
              </article>
            ))}
          </div>

          <p className="appointment-note">
            <Clock size={15} aria-hidden="true" />
            Atención únicamente con cita previa. Agenda en línea o por WhatsApp
            Business.
          </p>
        </div>
      </section>

      {/* Antes de tu cita */}
      <section className="section before-visit" id="antes-de-tu-cita">
        <div className="container before-grid">
          <div>
            <div className="kicker">07 — Antes de tu cita</div>
            <h2>
              Agendar es <em>muy sencillo.</em>
            </h2>
            <p className="section-copy">
              La atención se realiza bajo cita previa, de acuerdo con la
              disponibilidad y programación de jornadas en cada ciudad. Puedes
              reservar en línea y pagar tu seña por Nequi o transferencia
              Bancolombia; también puedes escribirme por WhatsApp.
            </p>
            <div className="before-cta-row">
              <Link className="button button-primary" href="/agendar">
                <CalendarDays size={17} /> Agendar cita en línea
              </Link>
              <a
                className="button button-ghost"
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={17} /> Preguntar por WhatsApp
              </a>
            </div>
          </div>

          <ol className="visit-list">
            {visitSteps.map((item, index) => (
              <li key={item.title}>
                <span className="visit-number">0{index + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="section faq" id="preguntas">
        <div className="container faq-grid">
          <div className="faq-intro">
            <div className="kicker">08 — Preguntas frecuentes</div>
            <h2>
              Preguntas <em>frecuentes.</em>
            </h2>
            <p>
              Si tienes alguna duda que no encuentres aquí, escríbeme por
              WhatsApp y con gusto te respondo.
            </p>
            <a
              className="text-link"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
            >
              Preguntar por WhatsApp <ArrowUpRight size={15} />
            </a>
          </div>

          <div className="faq-list">
            {faqs.map((item) => (
              <details className="faq-item" key={item.question}>
                <summary>
                  <span>{item.question}</span>
                  <span className="faq-icon" aria-hidden="true" />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Contacto */}
      <section className="contact" id="contacto">
        <div className="contact-watermark" aria-hidden="true">
          <Image src="/images/isotipo.jpeg" alt="" width={520} height={390} />
        </div>
        <div className="container contact-inner">
          <p className="eyebrow-light">Empecemos por escucharte</p>
          <h2>
            Tu próximo paso empieza con <em>una conversación.</em>
          </h2>
          <p>
            Agenda tu valoración médica y hablemos de tus objetivos, tus
            necesidades y las opciones adecuadas para ti.
          </p>
          <div className="contact-actions">
            <Link className="button button-light" href="/agendar">
              <CalendarDays size={17} /> Agendar cita en línea{" "}
              <ArrowUpRight size={16} />
            </Link>
            <a
              className="button button-outline-light"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={17} /> Escríbeme por WhatsApp
            </a>
            <a
              className="button button-outline-light"
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
            >
              <Instagram size={17} /> @dra.tania_andrade
            </a>
          </div>
          <div className="contact-info">
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
              <MessageCircle size={15} aria-hidden="true" />{" "}
              {WHATSAPP_DISPLAY}
            </a>
            <a href={`mailto:${EMAIL}`}>
              <Mail size={15} aria-hidden="true" /> {EMAIL}
            </a>
            <span>
              <Clock size={15} aria-hidden="true" /> Atención bajo cita previa
            </span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <a className="brand" href="#inicio" aria-label="Volver al inicio">
              <Image
                src="/images/isotipo.jpeg"
                alt=""
                width={56}
                height={42}
                className="brand-isotipo"
              />
              <span className="brand-copy">
                <strong>Dra. Tania Andrade</strong>
                <small>
                  Medicina estética, nutrición y antienvejecimiento
                </small>
              </span>
            </a>
            <p>
              Realzamos tu belleza, <em>respetando tu esencia.</em>
            </p>
          </div>

          <div className="footer-col">
            <h4>Explora</h4>
            <a href="#sobre-mi">Sobre mí</a>
            <a href="#tratamientos">Tratamientos</a>
            <a href="#resultados">Resultados</a>
            <a href="#enfoque">Mi enfoque</a>
            <a href="#preguntas">Preguntas</a>
          </div>

          <div className="footer-col">
            <h4>Agenda</h4>
            <Link href="/agendar">Agendar cita</Link>
            <Link href="/cuenta">Mi cuenta</Link>
            <Link href="/ingresar">Iniciar sesión</Link>
            <Link href="/admin/login">Acceso Dra. Tania</Link>
          </div>

          <div className="footer-col">
            <h4>Contacto</h4>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
              WhatsApp · {WHATSAPP_DISPLAY}
            </a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
              Instagram · @dra.tania_andrade
            </a>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </div>

          <div className="footer-col">
            <h4>Ciudades</h4>
            <span>Apartadó, Antioquia</span>
            <span>Medellín, Antioquia</span>
            <span>Frontino, Antioquia</span>
            <small>Atención bajo cita previa</small>
          </div>
        </div>

        <div className="container footer-bottom">
          <div>
            <span>
              © {new Date().getFullYear()} Dra. Tania Andrade. Todos los
              derechos reservados.
            </span>
            <span>Registro profesional 1088736850 · ReTHUS vigente</span>
          </div>
          <p className="disclaimer">
            La información de este sitio es de carácter informativo y no
            sustituye una consulta médica, diagnóstico o recomendación
            individual. Los resultados de los tratamientos varían según cada
            paciente.
          </p>
        </div>
      </footer>

      <a
        className="whatsapp-float"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Escríbeme por WhatsApp"
      >
        <MessageCircle size={22} />
      </a>
    </main>
  );
}
