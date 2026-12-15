'use client';

import { useEffect, useState } from 'react';
import { demarrerAppCheck } from '@/features/firebase/AppCheck';

type Etat = { t: 'test' } | { t: 'ok' } | { t: 'ko'; detail: string };

const LIENS = [
  [
    'App Check (application enregistrée, clé reCAPTCHA)',
    'https://console.firebase.google.com/project/portailtravaux-production/appcheck',
  ],
  [
    'API reCAPTCHA Enterprise activée',
    'https://console.cloud.google.com/apis/library/recaptchaenterprise.googleapis.com?project=portailtravaux-production',
  ],
  [
    'Clé reCAPTCHA : domaines autorisés',
    'https://console.cloud.google.com/security/recaptcha?project=portailtravaux-production',
  ],
] as const;

/**
 * Santé de la vérification des navigateurs (App Check, 15/12/2026) : test en direct depuis ce
 * navigateur, et refus comptés côté serveur. Sans elle, inscriptions, candidatures et paiements
 * échouent tous avec « Votre navigateur n'a pas pu être vérifié ».
 */
export function SanteVerification({
  refus,
}: {
  refus: { aujourdhui: number; hier: number; sansJeton: number; actions: Record<string, number> };
}) {
  const [etat, setEtat] = useState<Etat>({ t: 'test' });
  useEffect(() => {
    void (async () => {
      try {
        const ac = await demarrerAppCheck();
        if (!ac)
          return setEtat({
            t: 'ko',
            detail: 'Aucune clé reCAPTCHA dans la configuration du site.',
          });
        const { getToken } = await import('firebase/app-check');
        const { token } = await getToken(ac, false);
        setEtat(token ? { t: 'ok' } : { t: 'ko', detail: 'Jeton vide.' });
      } catch (e) {
        setEtat({
          t: 'ko',
          detail: e instanceof Error ? e.message.slice(0, 200) : 'Erreur inconnue.',
        });
      }
    })();
  }, []);
  const alerte = etat.t === 'ko' || refus.aujourdhui > 0;
  return (
    <section
      aria-label="Vérification des navigateurs"
      data-sante-verification={etat.t}
      className={
        'grid gap-2 rounded-[14px] border p-4 ' +
        (alerte ? 'border-danger bg-danger-fond' : 'border-succes bg-succes-fond')
      }
    >
      <h2 className="m-0 text-base">Vérification des navigateurs (inscriptions, paiements)</h2>
      <p className="m-0 text-sm font-semibold">
        {etat.t === 'test'
          ? 'Test en cours depuis ce navigateur…'
          : etat.t === 'ok'
            ? 'Ce navigateur est bien vérifié par Google : inscriptions et paiements passent.'
            : `Ce navigateur n’a pas été vérifié par Google. ${etat.detail}`}
      </p>
      <p className="m-0 text-sm">
        Visiteurs bloqués (« navigateur non vérifié ») : <strong>{refus.aujourdhui}</strong>{' '}
        aujourd’hui, {refus.hier} hier
        {refus.aujourdhui
          ? ` · dont ${refus.sansJeton} sans jeton · ${Object.entries(refus.actions)
              .map(([a, n]) => `${a} ${n}`)
              .join(', ')}`
          : ''}
        . Quelques refus peuvent venir de robots ; beaucoup, ou un test rouge, signalent un réglage
        Google à corriger.
      </p>
      {alerte ? (
        <ul className="m-0 grid gap-1 pl-5 text-sm">
          {LIENS.map(([l, u]) => (
            <li key={u}>
              <a
                href={u}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent-700"
              >
                {l}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
