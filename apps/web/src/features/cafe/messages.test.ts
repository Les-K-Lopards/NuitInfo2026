import { describe, expect, it } from 'vitest';
import { loaderMessages, roomLoaderContext } from './messages';

describe('loaderMessages', () => {
  it('donne des messages intégrés pour chaque contexte', () => {
    expect(loaderMessages('default')).toEqual({
      title: 'Votre café se prépare',
      steps: ['Mouture des grains…', 'Tassage du café…', 'Le café coule…', 'Encore quelques gouttes…'],
    });
    expect(loaderMessages('casino')).toMatchObject({ title: 'Fortuna réfléchit', done: 'À vous de jouer !' });
  });

  it('préfère les textes du pack copy et ignore les étapes vides', () => {
    const copy = {
      'espace.title': 'Compte à rebours',
      'espace.step1': 'Dix…',
      'espace.step2': '   ',
      'espace.step3': 'Neuf…',
      'espace.done': 'Décollage !',
      'casino.title': 'Autre contexte',
    };
    expect(loaderMessages('espace', copy)).toEqual({
      title: 'Compte à rebours',
      steps: ['Dix…', 'Neuf…'],
      done: 'Décollage !',
    });
  });

  it('garde les étapes intégrées si le pack n’en fournit aucune', () => {
    expect(loaderMessages('argus', { 'argus.title': 'Argus enquête' }).steps).toHaveLength(3);
  });
});

describe('roomLoaderContext', () => {
  it.each([
    ['espace', 'espace'],
    ['cabinet-curiosites', 'cabinet-curiosites'],
    ['casino', 'default'],
    ['toString', 'default'],
  ])('associe la salle %s au contexte %s', (roomId, expected) => {
    expect(roomLoaderContext(roomId)).toBe(expected);
  });
});
