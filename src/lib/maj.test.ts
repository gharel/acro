// Mises à jour (spec 042) : états de la recherche, avec un service worker simulé. Le module garde son état : il est
// rechargé à chaque test.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FauxWorker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn();
  passer(etat: string) {
    this.state = etat;
    this.dispatchEvent(new Event('statechange'));
  }
}
class FausseInscription extends EventTarget {
  active: object | null = {};
  installing: FauxWorker | null = null;
  waiting: FauxWorker | null = null;
  update = vi.fn(async () => {});
}

let reg: FausseInscription;
let ecouteurs: EventListener[];
let maj: typeof import('./maj');
const tours = () => new Promise((f) => setTimeout(f));

beforeEach(async () => {
  reg = new FausseInscription();
  const conteneur = Object.assign(new EventTarget(), { register: vi.fn(async () => reg), getRegistration: vi.fn(async () => reg) });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: conteneur });
  // Les écouteurs d’un module rechargé resteraient sur le document : retirés après chaque test.
  ecouteurs = [];
  const ajouter = document.addEventListener.bind(document);
  vi.spyOn(document, 'addEventListener').mockImplementation((type: string, f: EventListenerOrEventListenerObject) => {
    if (type === 'visibilitychange') ecouteurs.push(f as EventListener);
    ajouter(type, f);
  });
  vi.resetModules();
  maj = await import('./maj');
  maj.demarrerMaj({ url: '/sw.js' });
  await tours();
});
afterEach(() => {
  for (const f of ecouteurs) document.removeEventListener('visibilitychange', f);
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'serviceWorker');
});

describe('recherche d’une mise à jour', () => {
  it('sans nouveauté, dit que la version est la dernière', async () => {
    expect(maj.etatMaj()).toBe('repos');
    const vus: string[] = [];
    maj.abonnerMaj(() => vus.push(maj.etatMaj()));
    await maj.rechercherMaj();
    expect(vus).toEqual(['recherche', 'a-jour']);
  });

  it('suit le téléchargement jusqu’à « prête », puis demande l’activation', async () => {
    const sw = new FauxWorker();
    reg.update.mockImplementation(async () => {
      reg.installing = sw;
    });
    await maj.rechercherMaj();
    expect(maj.etatMaj()).toBe('telechargement');
    reg.installing = null;
    reg.waiting = sw;
    sw.passer('installed');
    await tours();
    expect(maj.etatMaj()).toBe('prete');
    await maj.appliquerMaj();
    expect(sw.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('n’annonce pas la première installation', async () => {
    reg.active = null;
    reg.installing = new FauxWorker();
    await maj.rechercherMaj();
    expect(maj.etatMaj()).toBe('a-jour');
  });

  it('distingue l’absence de connexion d’un échec', async () => {
    reg.update.mockRejectedValue(new TypeError('réseau'));
    const enLigne = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await maj.rechercherMaj();
    expect(maj.etatMaj()).toBe('hors-ligne');
    enLigne.mockReturnValue(true);
    await maj.rechercherMaj();
    expect(maj.etatMaj()).toBe('echec');
  });

  it('signale un téléchargement interrompu', async () => {
    const sw = new FauxWorker();
    reg.installing = sw;
    await maj.rechercherMaj();
    sw.passer('redundant');
    expect(maj.etatMaj()).toBe('echec');
  });

  it('cherche au retour dans l’appli, pas plus d’une fois toutes les cinq minutes', async () => {
    const avant = reg.update.mock.calls.length;
    document.dispatchEvent(new Event('visibilitychange'));
    await tours();
    expect(reg.update).toHaveBeenCalledTimes(avant);
    const t = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(t + 6 * 60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    await tours();
    expect(reg.update).toHaveBeenCalledTimes(avant + 1);
  });
});
