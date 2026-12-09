import { analyserRetour } from './message';
import { configuration } from './configuration';

/**
 * Lecteur des retours, appelé par Postfix pour chaque message reçu sur `rebond+{id}@…` ou
 * `plainte@…` (alias vers ce programme, voir installation). Un rebond définitif ou une plainte est
 * transmis au site (`POST /api/prospection/retours`), qui arrête la séquence de l'entreprise et
 * met l'adresse sur la liste de blocage. Toujours terminé avec le code 0 : Postfix ne doit jamais
 * renvoyer un avis de non-remise à propos d'un avis de non-remise.
 */
async function principal() {
  const morceaux: Buffer[] = [];
  for await (const m of process.stdin) morceaux.push(m as Buffer);
  const retour = analyserRetour(Buffer.concat(morceaux).toString('utf8'), process.env.EXTENSION);
  if (!retour) return;
  const config = configuration();
  const r = await fetch(`${config.urlSite}/api/prospection/retours`, {
    method: 'POST',
    headers: { authorization: `Bearer ${config.jeton}`, 'content-type': 'application/json' },
    body: JSON.stringify(retour),
  });
  console.log(`retour ${retour.type} ${retour.id} : ${r.status}`);
}

principal()
  .catch((e: unknown) => console.error('retour non transmis', (e as Error).message))
  .finally(() => process.exit(0));
