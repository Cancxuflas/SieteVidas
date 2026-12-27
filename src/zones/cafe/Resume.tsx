import { useEffect, useRef } from 'react';
import { CONTACTS } from '../../config/contact';
import { CV } from '../../config/cv';
import { useStage } from '../../core/stage';
import { goBack } from './route';

/** El currículum como carta de la cafetería. Al imprimir sale solo la hoja, en una página. */
export function Resume() {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current!.focus();
    // La hoja tapa la barra: mientras se lee no se dibuja en 3D.
    const timer = setTimeout(() => useStage.setState({ paused: true }), 900);
    return () => {
      clearTimeout(timer);
      useStage.setState({ paused: false });
    };
  }, []);
  return (
    <section ref={panel} className="resume" role="dialog" aria-modal="true" aria-labelledby="cv-name" tabIndex={-1} onKeyDown={(event) => event.key === 'Escape' && goBack()}>
      <div className="resume-tools">
        <button type="button" className="ghost" onClick={goBack}>
          Volver a la barra
        </button>
        <button type="button" className="print" onClick={() => window.print()}>
          Imprimir o guardar en PDF
        </button>
      </div>
      <article className="sheet">
        <header>
          <h1 id="cv-name">{CV.name}</h1>
          <p className="role">{CV.role}</p>
          <ul className="reach">
            <li>{CV.place}</li>
            {CONTACTS.map(({ label, text, url }) => (
              <li key={url}>
                {label}:{' '}
                <a href={url} {...(url.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </header>
        <div className="columns">
          <div>
            <h2>Sobre mí</h2>
            {CV.about.map((text) => (
              <p key={text}>{text}</p>
            ))}
            <h2>Proyectos</h2>
            {CV.projects.map(({ title, text, points, stack }) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul className="points">
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <p className="stack">{stack.join(', ')}</p>
              </section>
            ))}
            <h2>Experiencia</h2>
            {CV.experience.map(({ title, text }) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </section>
            ))}
            <h2>Formación</h2>
            {CV.studies.map(({ title, when, text }) => (
              <section key={title}>
                <h3>{title}</h3>
                <p>
                  {text}, {when}
                </p>
              </section>
            ))}
          </div>
          <div>
            {CV.lists.map(({ title, items }) => (
              <section key={title}>
                <h2>{title}</h2>
                <ul>
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
