'use client';

import { fichiers } from '@ph/firebase/chemins';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deposerFichier, EnvoiImpossible } from '@/lib/firebaseClient';
import { posterJson } from '@/lib/posterJson';
import { nomFichierSur, nouvelIdFichier, problemeFichier, TYPES_PIECE } from './fichiers';

export type MessageDepot = { ton: 'danger' | 'succes'; texte: string } | null;

/**
 * Envoi d'une pièce de l'entreprise : fichier contrôlé (PDF, JPEG, PNG, 10 Mo), déposé dans
 * Storage, puis enregistré et vérifié par le serveur (`/api/pro/documents`) ; page rafraîchie.
 */
export function useDepotDocument(artisanId: string) {
  const router = useRouter();
  const [enCours, setEnCours] = useState<string | null>(null);
  const [message, setMessage] = useState<MessageDepot>(null);

  const deposer = async (type: string, fichier: File) => {
    const probleme = problemeFichier(fichier, TYPES_PIECE, 10);
    if (probleme) return setMessage({ ton: 'danger', texte: probleme });
    setEnCours(type);
    setMessage(null);
    const docId = nouvelIdFichier();
    const nomFichier = nomFichierSur(fichier);
    try {
      await deposerFichier(fichiers.document(artisanId, docId, nomFichier), fichier);
      const r = await posterJson<{ enLigne: boolean }>('/api/pro/documents', {
        docId,
        type,
        nomFichier,
      });
      if (!r.ok) setMessage({ ton: 'danger', texte: r.message });
      else {
        setMessage({
          ton: 'succes',
          texte: 'Document reçu : nous le vérifions sous 48 h ouvrées.',
        });
        router.refresh();
      }
    } catch (e) {
      setMessage({
        ton: 'danger',
        texte:
          e instanceof EnvoiImpossible
            ? e.message
            : "L'envoi du fichier n'a pas abouti. Réessayez.",
      });
    }
    setEnCours(null);
  };

  return { deposer, enCours, message };
}
