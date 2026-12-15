// The interface strings of each language: the Fumadocs UI keys, the site.* keys and the language's
// own name (displayName). One JSON file per language in lib/i18n/ui/, all with the keys of en.json.
import type { Language } from '../i18n';
import en from './ui/en.json';
import ar from './ui/ar.json';
import az from './ui/az.json';
import bs from './ui/bs.json';
import cs from './ui/cs.json';
import da from './ui/da.json';
import de from './ui/de.json';
import el from './ui/el.json';
import es from './ui/es.json';
import et from './ui/et.json';
import fa from './ui/fa.json';
import fi from './ui/fi.json';
import fil from './ui/fil.json';
import fr from './ui/fr.json';
import ha from './ui/ha.json';
import he from './ui/he.json';
import hi from './ui/hi.json';
import hr from './ui/hr.json';
import hy from './ui/hy.json';
import id from './ui/id.json';
import is from './ui/is.json';
import it from './ui/it.json';
import ja from './ui/ja.json';
import ka from './ui/ka.json';
import kk from './ui/kk.json';
import kn from './ui/kn.json';
import ko from './ui/ko.json';
import ku from './ui/ku.json';
import ky from './ui/ky.json';
import lv from './ui/lv.json';
import mg from './ui/mg.json';
import mk from './ui/mk.json';
import ms from './ui/ms.json';
import nl from './ui/nl.json';
import no from './ui/no.json';
import pl from './ui/pl.json';
import pt from './ui/pt.json';
import ro from './ui/ro.json';
import ru from './ui/ru.json';
import so from './ui/so.json';
import sq from './ui/sq.json';
import sr from './ui/sr.json';
import sv from './ui/sv.json';
import tg from './ui/tg.json';
import th from './ui/th.json';
import tk from './ui/tk.json';
import tr from './ui/tr.json';
import uk from './ui/uk.json';
import ur from './ui/ur.json';
import uz from './ui/uz.json';
import vi from './ui/vi.json';
import zh_Hant from './ui/zh-Hant.json';
import zh from './ui/zh.json';
import zu from './ui/zu.json';

export type UiStrings = typeof en;

export const uiStrings: Record<Language, UiStrings> = {
  en,
  ar,
  az,
  bs,
  cs,
  da,
  de,
  el,
  es,
  et,
  fa,
  fi,
  fil,
  fr,
  ha,
  he,
  hi,
  hr,
  hy,
  id,
  is,
  it,
  ja,
  ka,
  kk,
  kn,
  ko,
  ku,
  ky,
  lv,
  mg,
  mk,
  ms,
  nl,
  no,
  pl,
  pt,
  ro,
  ru,
  so,
  sq,
  sr,
  sv,
  tg,
  th,
  tk,
  tr,
  uk,
  ur,
  uz,
  vi,
  'zh-Hant': zh_Hant,
  zh,
  zu,
};

/** The strings of `lang`, English for an unknown code. */
export function uiOf(lang: string): UiStrings {
  return (uiStrings as Record<string, UiStrings>)[lang] ?? uiStrings.en;
}

/** The language switcher's list: each language by its own name. */
export const localeItems = Object.entries(uiStrings).map(([locale, strings]) => ({
  locale,
  name: strings.displayName,
}));
