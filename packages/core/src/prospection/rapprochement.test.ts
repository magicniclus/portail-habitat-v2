import { describe, expect, it } from 'vitest';
import { cleNom, rapprocher } from './rapprochement';

describe('clé de rapprochement d’un nom d’entreprise', () => {
  it('ignore la casse, les accents, la ponctuation et la forme juridique', () => {
    expect(cleNom('SARL Côtri Expertise')).toBe('cotriexpertise');
    expect(cleNom('cotri-expertise (s.a.r.l.)')).toBe('cotriexpertise');
    expect(cleNom('EURL  ECO DIAGNOSTIC 31')).toBe('ecodiagnostic31');
  });

  it('nom vide ou réduit à une forme juridique : pas de clé', () => {
    expect(cleNom('SARL')).toBe('');
    expect(cleNom('  ')).toBe('');
  });
});

describe('rapprochement par nom et code postal', () => {
  const sirene = [
    { siret: '11111111100011', siren: '111111111', nom: 'COTRI EXPERTISE', codePostal: '66000' },
    { siret: '22222222200022', siren: '222222222', nom: 'ECO DIAG', codePostal: '31000' },
    { siret: '33333333300033', siren: '333333333', nom: 'ECO DIAG', codePostal: '31000' },
    { siret: '44444444400044', siren: '444444444', nom: 'DUPONT JEAN', codePostal: '40000' },
    { siret: '44444444400051', siren: '444444444', nom: 'DUPONT JEAN', codePostal: '40000' },
  ];
  const index = rapprocher(sirene);

  it('même nom, même code postal, une seule entreprise : retrouvée', () => {
    expect(index(['sarl cotri expertise'], '66000')).toBe('11111111100011');
  });

  it('deux entreprises différentes du même nom : trop incertain, rien', () => {
    expect(index(['eco diag'], '31000')).toBeNull();
  });

  it('autre commune du même département : retrouvée si le nom y est unique et assez long', () => {
    expect(index(['cotri expertise'], '66100')).toBe('11111111100011');
    expect(index(['eco diag'], '31200')).toBeNull();
  });

  it('autre département ou nom inconnu : rien', () => {
    expect(index(['cotri expertise'], '11000')).toBeNull();
    expect(index(['inconnue'], '66000')).toBeNull();
  });

  it('plusieurs écritures possibles (société, puis nom et prénom) ; deux établissements d’une même entreprise ne gênent pas', () => {
    expect(index(['agenda 40', 'jean dupont', 'dupont jean'], '40000')).toBe('44444444400044');
  });
});
