import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Instagram,
  MapPin,
  Menu,
  MessageCircle,
  Sparkles,
  Stethoscope
} from "lucide-react";

const whatsapp = "https://wa.me/573105578968?text=Hola%2C%20Dra.%20Tania.%20Quisiera%20informaci%C3%B3n%20para%20agendar%20una%20valoraci%C3%B3n.";
const instagram = "https://www.instagram.com/dra.tania_andrade/";

const treatments = [
  {
    number: "01",
    title: "Armonización facial",
    description:
      "Tratamientos personalizados para acompañar la expresión y buscar equilibrio, respetando los rasgos y la identidad de cada rostro.",
    items: ["Líneas de expresión", "Labios y perfilado", "Surcos y restauración de volumen"]
  },
  {
    number: "02",
    title: "Bioestimulación y firmeza",
    description:
      "Opciones médicas orientadas a estimular procesos de la piel y mejorar progresivamente su firmeza, elasticidad y calidad.",
    items: ["Bioestimuladores", "Hilos PDO", "Polinucleótidos y PDRN"]
  },
  {
    number: "03",
    title: "Calidad y rejuvenecimiento de piel",
    description:
      "Protocolos para el cuidado integral de la piel, diseñados según sus necesidades y una valoración médica individual.",
    items: ["PRP y microneedling", "Mesoterapia facial", "Revitalización y peelings"]
  },
  {
    number: "04",
    title: "Manchas y acné",
    description:
      "Valoración y manejo médico de alteraciones frecuentes de la piel, con planes de cuidado y seguimiento.",
    items: ["Melasma e hiperpigmentación", "Acné y cicatrices", "Textura y poros"]
  },
  {
    number: "05",
    title: "Medicina capilar",
    description:
      "Evaluación de la salud capilar para orientar alternativas de manejo de acuerdo con el diagnóstico.",
    items: ["Valoración capilar", "PRP capilar", "Mesoterapia capilar"]
  },
  {
    number: "06",
    title: "Medicina estética corporal",
    description:
      "Alternativas seleccionadas para acompañar objetivos de firmeza y calidad cutánea, siempre bajo indicación médica.",
    items: ["Adiposidad localizada", "Bioestimulación corporal", "Firmeza y calidad de piel"]
  }
];

const cities = ["Medellín", "Apartadó", "Frontino"];

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="Dra. Tania Andrade, inicio">
          <span className="brand-mark">TA</span>
          <span className="brand-copy">
            <strong>Dra. Tania Andrade</strong>
            <small>MEDICINA ESTÉTICA</small>
          </span>
        </a>
        <nav className="desktop-nav" aria-label="Navegación principal">
          <a href="#sobre-mi">Sobre mí</a>
          <a href="#tratamientos">Tratamientos</a>
          <a href="#filosofia">Mi enfoque</a>
          <a href="#contacto">Contacto</a>
        </nav>
        <a className="header-cta" href={whatsapp} target="_blank" rel="noreferrer">
          Agendar valoración <ArrowUpRight size={15} />
        </a>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-copy">
          <p className="eyebrow"><span /> MEDICINA ESTÉTICA · NUTRICIÓN · ANTIENVEJECIMIENTO</p>
          <h1>Realzamos tu belleza, <em>respetando tu esencia.</em></h1>
          <p className="hero-description">
            Una mirada médica, cercana y personalizada para cuidar tu piel,
            acompañar tu bienestar y resaltar lo que te hace única.
          </p>
          <div className="hero-actions">
            <a className="button button-dark" href={whatsapp} target="_blank" rel="noreferrer">
              Agenda tu valoración <ArrowUpRight size={17} />
            </a>
            <a className="text-link" href="#tratamientos">Conoce los tratamientos <ArrowDown size={15} /></a>
          </div>
          <div className="hero-note">
            <span className="note-icon"><Stethoscope size={18} /></span>
            <span><strong>Atención médica personalizada</strong><small>Medellín · Apartadó · Frontino</small></span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-photo" role="img" aria-label="Fotografía de referencia de una médica en un consultorio">
            <div className="photo-overlay" />
          </div>
          <div className="hero-stamp">
            <span>ESTÉTICA</span>
            <span className="stamp-star">✳</span>
            <span>CONSCIENTE</span>
          </div>
          <div className="hero-caption">
            <span>01 / 03</span>
            <span>Naturalidad en cada detalle</span>
          </div>
        </div>
        <div className="hero-side-label">BELLEZA · EQUILIBRIO · BIENESTAR</div>
      </section>

      <section className="intro section-pad" id="sobre-mi">
        <div className="section-kicker">01 — CONÓCEME</div>
        <div className="intro-grid">
          <div>
            <p className="eyebrow">CIENCIA Y SENSIBILIDAD</p>
            <h2>La belleza no necesita transformarse. <em>Necesita ser comprendida.</em></h2>
          </div>
          <div className="intro-text">
            <p>
              Soy <strong>Tania Elizabeth Andrade</strong>, médica y cirujana de
              la Universidad de Antioquia, con formación de máster en Medicina
              Estética, Nutrición y Antienvejecimiento por la Universidad a
              Distancia de Madrid (UDIMA), España.
            </p>
            <p>
              Mi práctica se orienta al cuidado integral de la piel, la
              prevención de los signos del envejecimiento y la armonización
              facial, con tratamientos personalizados y una visión respetuosa
              de la belleza individual.
            </p>
            <a className="text-link" href="#filosofia">Conoce mi enfoque <ArrowRight size={15} /></a>
          </div>
        </div>
        <div className="credentials">
          <div><strong>5 años</strong><span>de experiencia médica</span></div>
          <div><strong>UdeA</strong><span>Médica y cirujana</span></div>
          <div><strong>UDIMA</strong><span>Máster en medicina estética, nutrición y antienvejecimiento</span></div>
        </div>
      </section>

      <section className="treatments section-pad" id="tratamientos">
        <div className="section-heading">
          <div>
            <div className="section-kicker">02 — QUÉ PODEMOS HACER</div>
            <p className="eyebrow">TRATAMIENTOS</p>
            <h2>Cuidarte, desde <em>lo que necesitas.</em></h2>
          </div>
          <p className="heading-aside">
            Cada piel y cada persona son diferentes. Por eso, el primer paso
            siempre es una valoración médica.
          </p>
        </div>
        <div className="treatment-grid">
          {treatments.map((t) => (
            <article className="treatment-card" key={t.number}>
              <div className="card-top"><span>{t.number}</span><Sparkles size={17} /></div>
              <h3>{t.title}</h3>
              <p>{t.description}</p>
              <ul>{t.items.map((item) => <li key={item}><Check size={13} />{item}</li>)}</ul>
              <a href={whatsapp} target="_blank" rel="noreferrer" aria-label={`Consultar por ${t.title}`}>
                Consultar <ArrowUpRight size={15} />
              </a>
            </article>
          ))}
        </div>
        <p className="medical-note">
          Los procedimientos se realizan únicamente cuando existe indicación
          médica y tras una valoración individual. La disponibilidad y los
          resultados dependen de cada paciente.
        </p>
      </section>

      <section className="philosophy" id="filosofia">
        <div className="philosophy-image" role="img" aria-label="Imagen de referencia de un espacio de consulta cálido" />
        <div className="philosophy-copy">
          <div className="section-kicker">03 — MI FILOSOFÍA</div>
          <p className="eyebrow">UN ENFOQUE PERSONAL</p>
          <h2>Tu esencia es el punto de partida. <em>Tu bienestar, el camino.</em></h2>
          <p>
            Creo en una medicina estética que acompaña, no que impone.
            Mi enfoque combina criterio médico, escucha y expectativas
            realistas para construir planes de tratamiento acordes con cada persona.
          </p>
          <div className="values">
            {["Seguridad médica", "Naturalidad", "Ética profesional", "Atención personalizada"].map((v) => (
              <span key={v}><Check size={14} />{v}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="locations section-pad">
        <div className="section-kicker">04 — DÓNDE ATIENDO</div>
        <div className="locations-row">
          <div>
            <p className="eyebrow">CERCA DE TI</p>
            <h2>Un espacio para <em>cuidarte.</em></h2>
          </div>
          <div className="city-list">
            {cities.map((city) => <div key={city}><MapPin size={17} /><span>{city}</span><small>Antioquia, Colombia</small></div>)}
          </div>
        </div>
        <p className="appointment-note">Atención bajo cita previa, de acuerdo con la disponibilidad y programación de jornadas en cada ciudad.</p>
      </section>

      <section className="contact" id="contacto">
        <div className="contact-inner">
          <p className="eyebrow">EMPECEMOS POR ESCUCHARTE</p>
          <h2>Tu próximo paso empieza con <em>una conversación.</em></h2>
          <p>Agenda tu valoración médica y conversemos sobre tus objetivos y las opciones adecuadas para ti.</p>
          <a className="button button-light" href={whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle size={17} /> Escríbeme por WhatsApp <ArrowUpRight size={16} />
          </a>
          <span className="contact-small">Atención únicamente con cita previa.</span>
        </div>
        <div className="contact-flower">✳</div>
      </section>

      <footer className="footer">
        <div className="footer-main">
          <a className="brand brand-footer" href="#inicio">
            <span className="brand-mark">TA</span>
            <span className="brand-copy"><strong>Dra. Tania Andrade</strong><small>MEDICINA ESTÉTICA</small></span>
          </a>
          <p>Realzamos tu belleza,<br /><em>respetando tu esencia.</em></p>
          <div className="footer-links">
            <a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
            <a href={instagram} target="_blank" rel="noreferrer"><Instagram size={16} /> Instagram</a>
            <a href="mailto:doctorataniaandrade@gmail.com">doctorataniaandrade@gmail.com</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Dra. Tania Andrade. Todos los derechos reservados.</span>
          <span>Medellín · Apartadó · Frontino, Colombia</span>
        </div>
        <p className="disclaimer">
          La información de este sitio es de carácter informativo y no sustituye
          una consulta médica, diagnóstico o recomendación individual.
        </p>
      </footer>

      <a className="whatsapp-float" href={whatsapp} target="_blank" rel="noreferrer" aria-label="Contactar por WhatsApp">
        <MessageCircle size={22} />
      </a>
    </main>
  );
}
