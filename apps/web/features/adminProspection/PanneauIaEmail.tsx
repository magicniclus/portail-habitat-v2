'use client';

import type { ModeleEmailEdite } from '@ph/core/prospection';
import { Banner, Button, Textarea } from '@ph/ui';
import { useState } from 'react';
import { proposerEmailProspection } from './actionsEmails';

const IDEES = [
  'Plus court et plus direct',
  'Ton plus chaleureux',
  'Insister sur la suppression de la fiche',
  'Plus formel',
];

/** Aide de l'IA : propose une nouvelle version à relire. Rien n'est enregistré ni envoyé. */
export function PanneauIaEmail({
  nom,
  contenu,
  onProposition,
  desactive,
}: {
  nom: string;
  contenu: ModeleEmailEdite;
  onProposition: (c: ModeleEmailEdite) => void;
  desactive: boolean;
}) {
  const [consigne, setConsigne] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<{ ton: 'ok' | 'danger'; texte: string } | null>(null);
  const demander = async (texte: string) => {
    setEnCours(true);
    setMessage(null);
    const r = await proposerEmailProspection(nom, contenu, texte);
    setEnCours(false);
    if ('erreur' in r) return setMessage({ ton: 'danger', texte: r.erreur });
    onProposition(r.contenu);
    setMessage({
      ton: 'ok',
      texte: 'Proposition chargée dans l’éditeur. Relisez-la : rien n’est enregistré.',
    });
  };
  return (
    <section className="grid gap-2 rounded-lg border border-neutre-300 bg-white p-3">
      <h3 className="m-0 text-sm font-semibold uppercase tracking-wide text-neutre-700">
        Écrire avec l’IA
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {IDEES.map((i) => (
          <Button
            key={i}
            type="button"
            variant="secondaire"
            disabled={desactive || enCours}
            onClick={() => void demander(i)}
          >
            {i}
          </Button>
        ))}
      </div>
      <Textarea
        aria-label="Votre consigne pour l’IA"
        rows={2}
        value={consigne}
        placeholder="Ou décrivez ce que vous voulez : « mets en avant la visibilité locale »…"
        onChange={(e) => setConsigne(e.target.value)}
      />
      <div>
        <Button
          type="button"
          disabled={desactive || enCours || consigne.trim().length < 3}
          onClick={() => void demander(consigne)}
        >
          {enCours ? 'L’IA rédige…' : 'Proposer une version'}
        </Button>
      </div>
      {message ? (
        <Banner tone={message.ton === 'ok' ? 'succes' : 'danger'}>{message.texte}</Banner>
      ) : null}
    </section>
  );
}
