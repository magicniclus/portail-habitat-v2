import { Field, Input, Textarea } from '@ph/ui';

/** Coordonnées du client d'un projet : jamais publiées, données à l'artisan retenu seulement. */
export function ChampsClientProjet({
  client,
}: {
  client?: { nom: string; email?: string; telephone?: string; adresse?: string; notes?: string };
}) {
  return (
    <fieldset className="grid gap-4 rounded-[14px] border border-trait bg-neutre-50 p-4">
      <legend className="px-1 text-base font-bold">Le client (jamais publié)</legend>
      <p className="m-0 text-sm text-neutre-800">
        Donné à l’artisan retenu seulement, après votre décision.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom">
          <Input name="clientNom" defaultValue={client?.nom} required autoComplete="off" />
        </Field>
        <Field label="Téléphone (facultatif)">
          <Input
            name="clientTelephone"
            defaultValue={client?.telephone}
            type="tel"
            autoComplete="off"
          />
        </Field>
        <Field label="Email (facultatif)">
          <Input name="clientEmail" defaultValue={client?.email} type="email" autoComplete="off" />
        </Field>
        <Field label="Adresse du chantier (facultatif)">
          <Input name="clientAdresse" defaultValue={client?.adresse} autoComplete="off" />
        </Field>
      </div>
      <Field label="Notes internes (facultatif)">
        <Textarea name="clientNotes" defaultValue={client?.notes} rows={3} />
      </Field>
    </fieldset>
  );
}
