# /src

Šiame kataloge yra projekto kodas (`Bun` + `React` aplikacija).

Aplikacija atvaizduojama kliento pusėje (be SSR ir be hidratacijos). Kiekvienas puslapis
grąžinamas kaip statinis HTML karkasas, o React naršyklėje paleidžiamas kaip modulis ir
atvaizduoja tik to maršruto komponentą į `<div id="root">`. Užklausos metu gauti duomenys
perduodami per `globalThis.params` skriptą.

## Struktūra

- `server.ts` - `Bun` serveris: maršrutų prijungimas, 404 atsakymas ir portas iš `Bun.env.port` (numatytasis `3000`).
- `db/database.ts` - `openDatabase`: atidaro `bun:sqlite` duomenų bazę, įjungia
  `foreign_keys` ir pritaiko trūkstamas migracijas.
- `db/id.ts` - `createBase58Id` (8 simbolių base58) ir `insertWithId`, kuris pasikartojus id
  bando dar kartą.
- `db/connection.ts` - `setDatabase` / `getDatabase`: serverio naudojama duomenų bazės
  jungtis. Ji laikoma `globalThis`, kad po
  `bun --hot` perkrovimo būtų uždaryta ankstesnė.
- `build.ts` - pagal užregistruotus puslapius sugeneruoja `out/entries/*.js` (puslapis, apgaubtas `withLayout`, nebent jis `isBare`) ir su
  `Bun.build` sukuria `out/client/*.js` (vienas modulis puslapiui). `react`, `react-dom`
  ir `react/jsx-runtime` nėra įdedami į paketą (external), o HTML import žemėlapis juos
  nukreipia į esm.sh.
- `routes/pages.ts` - vienintelis puslapių ir maršrutų (taip pat stilių ir
  `/client/:file`) šaltinis:
  `routes = defineRoutes({...})`, kuriame puslapis aprašomas per
  `renderReact('src/.../Page.tsx', {jsPathname?, guard?, params?, css?})`, ir `pageEntries`.
- `routes/types.ts` - bendri maršrutų tipai (`RouteHandler`, `RouteValue`, `Routes`).
- `routes/common/` - bendri pagalbiniai moduliai:
  - `cssHref.ts` - `cssHref` (failo kelias → adresas) ir `MAIN_CSS`.
  - `stylesheets.ts` - `stylesheetRoutes`: kiekvienas stilių failas aprašomas tik
    `pages.ts` ir išduodamas, jei praleidžia bent vieno jį naudojančio puslapio `guard`
    (kitaip 404). `main.css` pasiekiamas visiems.
  - `clientBundle.ts` - `/client/:file` atsakymas, saugomas to puslapio `guard`.
  - `Layout.tsx` - visų puslapių apvalkalas: antraštė (pavadinimas, navigacija, vartotojo
    rolė, prisijungimas arba atsijungimas) ir poraštė (autorius ir puslapio kelias).
    `withLayout` juo apgaubia kliento puslapius. „Žemėlapiai“ veda į `/`,
    „Persidengimai“ – į `/group`, „Skaitmeninimas“ (`/map/list`) rodomas `admin` ir `editor`,
    o „Administravimas“ – tik `admin`. `admin` sąrašuose `/map/list` ir `/base/list` po antrašte
    rodomos kortelės „Žemėlapiai“ ir „Pagrindai“.
  - `viewer.ts` - `getViewer`: užklausos vartotojo rolė apvalkalui. Ji perduodama per
    `globalThis.viewer`; 404 ir 500 puslapiai apvalkalą gauna atvaizduotą serveryje.
  - `html.ts` - `renderHtml` (HTML karkasas su pasirenkamais `params`, `viewer` ir `script`),
    `cssLink`, `inlineScript`.
  - `renderReact.tsx` - `renderReact`, `renderNotFound`, `renderInternalServerError`,
    `renderStatic`. `renderReact` parinktis `params` gali būti objektas arba (ir asinchroninė)
    funkcija, gaunanti užklausą; jai grąžinus `null`, atsakoma 404.
  - `pageConfig.ts` - `Guard`, `PageEntry`, `isPageRouteHandler`, `collectPages`.
  - `pageHelpers.ts` - `isLoggedIn`, `hasRole`, `all`, `any`.
  - `responses.ts` - `htmlResponse`, `cssResponse`, `jsResponse`, `fileResponse`.
  - `importMap.ts` - import žemėlapio HTML fragmentas išoriniams React moduliams.
  - `pageName.ts` - iš komponento kelio išveda kliento modulio pavadinimą.
  - `defineRoutes.ts` - maršrutų handlerių klaidų apdorojimas (500 puslapis).
- `routes/login/` - prisijungimo forma, `handleLoginPost`, `handleLogout`,
  `login.css`, sesijos duomenų bazėje (`auth.ts`) ir pirmojo administratoriaus
  sukūrimas (`admin.ts`). Nepavykus prisijungti, `POST /login` atsako `401` ir prisijungimo
  puslapiu su klaidos pranešimu.
- `routes/user/` - vartotojo skydelis `/user` (prisijungusiems `admin` ir `editor`, kitiems
  404), atveriamas paspaudus antraštės rolės ženklelį. Jame keičiama vieša informacija
  (`disclosed_info`, rodoma kaip žemėlapių autorius; tuščia – pašalinama) ir slaptažodis
  (`PUT /user/info`, `PUT /user/password`). Slaptažodžiui pakeisti reikia dabartinio, naujas
  turi būti bent 8 simbolių; pakeitus nutraukiamos visos kitos to vartotojo sesijos.
- `routes/admin/` - vartotojų valdymas `/admin` (tik `admin`, kitiems 404).
  Lentelėje rodomi visi vartotojai: rolė, paskutinė veikla ir ištrynimas, kurį reikia
  patvirtinti. Kas sukūrė žemėlapį, matyti sąraše `/map/list`. Naujam vartotojui (`POST /admin/users`)
  įrašomas tik vardas (iki 32 raidžių, skaitmenų ir `._-`, prasidedantis raide arba
  skaitmeniu, nesiskiriantis nuo esamo vien raidžių dydžiu); jis tampa `editor`, o sugeneruotas 16 simbolių slaptažodis parodomas tik vieną
  kartą. `DELETE /admin/users/:username` nutraukia vartotojo sesijas, o jo žemėlapiai lieka
  be autoriaus. Savęs ištrinti negalima.
  Paskutinė veikla skaičiuojama iš sesijų: galiojimo pabaiga minus savaitė. Atsijungus ar
  sesijas ištrynus, rodoma „Nėra sesijos“.
- `routes/map/` - vartotojų žemėlapiai (išskyrus peržiūras, prisijungusiems `admin` ir
  `editor`, kitiems 404).
  `/map/:id` - pagrindinis puslapis su pasirinktu šiuo žemėlapiu (žr. `routes/landing/`).
  Žemėlapio vaizdas (`MapViewer` faile `MapView.tsx`, `mapViewer.css`) pasiekiamas visiems.
  Virš žemėlapio – vienos eilutės antraštė (kodas, pavadinimas ir veiksmai; netilpęs
  pavadinimas nukerpamas „…“, o jį paspaudus išskleidžiamas – `common/ExpandableTitle.tsx`),
  po žemėlapiu nieko nėra, o visa kita – dešiniajame skydelyje: autorius (vartotojo
  `disclosed_info`, o ne prisijungimo vardas; jei jo nėra – „—“), redagavimo data, žymos,
  šaltiniai. Taip pat rodomas sugeneruotas žemėlapis su slankikliu „Originali
  nuotrauka“ (`PhotoSlider.tsx`; 0 % – tik sugeneruotas žemėlapis, 100 % – nuotrauka, o
  sugeneruotas žemėlapis 0,1 nepermatomumo; regionai spustelimi esant bet kokiai reikšmei;
  pagrindiniame puslapyje reikšmė išlieka keičiant žemėlapį; be nuotraukos slankiklio
  nėra), mastelis, legenda su kiekvienos
  reikšmės regionų skaičiumi (pažymėjus reikšmes skaičiuojama, kiek regionų liktų pridėjus tą
  reikšmę; matomi tik regionai, turintys visas pažymėtas reikšmes; reikšmės, kurių kartu neturi
  nė vienas regionas, pažymėti negalima) ir spustelėto regiono visos reikšmės (atžymima
  spustelėjus tą patį regioną dar kartą arba mygtuku „Atžymėti“). Pažymėjus vieną reikšmę, jos
  regionai nudažomi vientisai; dryžiai atsiranda tik pažymėjus antrą ir tik iš pažymėtų reikšmių
  spalvų. Prisijungusiems `admin` ir `editor` papildomai rodoma, ar paskelbtas, o antraštėje – mygtukas
  „⋮“ su redagavimo, kopijavimo ir ištrynimo veiksmais (įterpimui skirtame puslapyje
  nerodomi nei jie, nei autorius su data). Nepaskelbtas žemėlapis
  neprisijungusiems neegzistuoja (404). Šaltiniai rodomi atskirame langelyje (`MapSources.tsx`): eilutės laužomos, o adresai (`http(s)://`, `www.`) paverčiami
  nuorodomis.
  Sugeneruotame žemėlapyje pagrindo SVG piešiamas virš nudažytų regionų (nepermatomas,
  nereaguoja į pelę); regionai dažomi nepermatomai.
  `/map/new` - naujo žemėlapio vedlys ir `map.css`. Pirmiausia pasirenkamas paskelbtas
  pagrindas (jei tokių nėra ar jis nepasirinktas, toliau eiti negalima); iš jo imamas SVG,
  kalibravimo taškai ir regionai. Tada paveikslas derinamas su pagrindu pagal taškus,
  įrašomas pavadinimas ir legenda, regionai nudažomi legendos reikšmėmis, peržiūrima
  (galima eksportuoti SVG). Išsaugoti galima iš bet kurio lango (žr. skyrių „Išsaugojimas“). Juodraštis laikomas tik atmintyje, tad
  perkrovus puslapį jis prarandamas (prieš tai naršyklė perspėja).
  `/map/:id/copy` (mygtukas „Kopijuoti“ sąraše `/map/list` ir puslapyje `/map/:id`)
  atveria tą patį vedlį su iš anksto įrašytomis kito žemėlapio reikšmėmis; išsaugojus
  sukuriamas naujas žemėlapis, o kopijuotasis nekeičiamas. Puslapis neperkraunamas: adresas
  pakeičiamas į `/map/:naujasId/edit` (kortelė po `#` lieka), ir toliau redaguojamas naujasis
  žemėlapis. Nerastas žemėlapis – 404.
  Jei jo pagrindas nebepaskelbtas, reikia pasirinkti kitą ir regionus nudažyti iš naujo.
  Rodomas visas pagrindo SVG: dažymo lange ir sugeneruotame žemėlapyje (vedlio peržiūra,
  `/map/:id`, pagrindinis puslapis ir SVG eksportas) – virš regionų. Dažyti galima tik regionus.
  Pagrindo specialieji rašmenys rodomi mygtukais (`SpecialCharButtons.tsx`) legendos lange;
  jie įterpiami į pasirinktą laukelį (nepasirinkus – į pavadinimą). Šalia jų yra
  formatavimo mygtukai, kurie pažymėtą tekstą apgaubia žymomis.
  Dažymo langas aprašytas skyriuje „Dažymo langas“.
  Legendos lange pažymėta paveikslo sritis rodoma šalia reikšmių (`map-legend__columns`), o
  jei ji aiškiai horizontali (plotis daugiau nei 1,2 karto didesnis už aukštį) – virš jų (`map-legend__rows`).
  Peržiūroje legenda (`MapLegend.tsx`) braižoma `foreignObject` HTML pagrindo legendos
  srityje (ji apvedama rėmeliu): didesnis pavadinimas laužomas į eilutes, o reikšmės užpildo pirmą stulpelį, tada
  kitus. Netilpusi dalis nukerpama. Pavadinime ir reikšmėse galima formatuoti (`markup.tsx`):
  `**pusjuodis**`, `//kursyvas//`, `__pabrauktas__`, `^^viršutinis^^`, `,,apatinis,,`.
  Po reikšmėmis varnele pasirenkama, ar nenudažytus regionus rodyti kaip „Nėra duomenų“
  (žr. skyrių „Nėra duomenų“).
  `POST /map/new` patikrina duomenis ir vienoje transakcijoje įrašo žemėlapį, legendos
  reikšmes ir jų regionus. Išsaugojus naršyklė nukreipiama į `/map/:id`.
  `/map/:id/embedded` – įterpimui (pvz., `<iframe>`) skirtas puslapis (`MapEmbedded.tsx`):
  tik `/map/:id` žemėlapio kortelė, be svetainės antraštės, poraštės ir šaltinių, o
  legenda pavadinta žemėlapio vardu. Matomumo taisyklės tos pačios.
  `/map/:id` (taigi ir pagrindinio puslapio) bei persidengimų antraštė yra kortelė
  (`common/ViewerHeader.tsx`) su dalijimosi veiksmais. „Dalintis“ atveria langelį su
  tiesiogine nuoroda (laukelis „Tiesioginė nuoroda“) į patį žiūryklės puslapį (`/map/:id`, `/overlay/:maps` arba
  `/similarity/:maps/:region`) ir „Įterpti (iframe)“ kodu, rodančiu `…/embedded`; abu
  turi kopijavimo mygtukus. Langelis užsidaro dar kartą paspaudus „Dalintis“, `Esc`,
  spustelėjus šalia arba fokusui perėjus už langelio. „SVG“ ir „JSON“ naujoje kortelėje atveria `…/svg` ir `…/json`.
  Įterpimui skirtuose puslapiuose mygtukų nėra.
  Dalijimuisi skirti adresai (nerasti ir neprisijungusiems nepaskelbti žemėlapiai – 404):
  `/map/:id/json` (skaitomas ir iš kitų svetainių, CORS) – pavadinimas, kodas, šaltiniai, žymos, legenda su regionais,
  pagrindo SVG nuoroda ir regionai; `/map/:id/svg` – sugeneruotas žemėlapis su
  legenda. SVG braižomas serveryje (`mapArtifacts.tsx`, tas pats `MapCanvas`), pagrindo SVG
  nuskaitant su `Bun.XML` (`base/readBaseSvg.ts`). Pagrindo paveikslas lieka išorine
  nuoroda, todėl SVG įdėjus per `<img>` jis nerodomas.
  `/map/:id/edit` naudoja tuos pačius langus ir būseną, o išsaugotą žemėlapį ir jo
  pagrindą (net ir nebepaskelbtą) gauna per `params`. Redaguoti gali bet kurį žemėlapį
  tiek `admin`, tiek `editor`. Pagrindo keisti negalima, o atraminis taškas perkeliamas
  tik jį pirma pasirinkus sąraše. Išsaugojus liekama tame pačiame puslapyje ir lange.
  Paskutiniame lange „Informacija“ (ir kuriant, ir redaguojant) įrašomi žemėlapio kodas, šaltinis ir
  žymos (`MapDetails.tsx`). Šaltiniai rašomi daugiaeiliame laukelyje. Žyma
  pridedama mygtuku, `Enter` arba palikus laukelį; aplinkiniai tarpai pašalinami, tuščios
  ir pasikartojančios nepridedamos. Žymos lyginamos neskiriant didžiųjų ir mažųjų
  raidžių (`tags.ts`), o išsaugoma taip, kaip įrašyta. Tai tikrina tik programa, ne
  duomenų bazė. Laukelis siūlo visų žemėlapių žymas, kurių šis dar
  neturi; jos perduodamos tik kūrimo ir redagavimo puslapiams, ne viešai peržiūrai.
  Peržiūrai neperduodami ir paties žemėlapio kodas bei žymos.
  `PUT /map/:id` patikrina duomenis ir vienoje transakcijoje atnaujina žemėlapį bei
  iš naujo įrašo legendos reikšmes ir jų regionus; autorius nesikeičia.
  `DELETE /map/:id` ištrina žemėlapį kartu su legendos reikšmėmis ir jų regionais. Ištrinti bet
  kurį žemėlapį gali tiek `admin`, tiek `editor`; sąraše `/map/list` ištrynimą reikia patvirtinti.
  Abu žiūryklės variantus (`MapView.tsx` ir `group/GroupViewer.tsx`) sieja bendra būsena
  (`useRegionViewer.ts`: SVG, mastelis, atrankos ir pasirinktas punktas) bei komponentai
  `LegendFilter.tsx`, `SelectedPoint.tsx` ir `SvgStatus.tsx`.
- `routes/base/` - žemėlapių pagrindų puslapiai (tik `admin`, kitiems 404).
  `/base/list` - visų pagrindų lentelė, surikiuota pagal pavadinimą regionų ir juos naudojančių vartotojų žemėlapių skaičius, ar
  paskelbtas, peržiūros, redagavimo ir ištrynimo veiksmai. Ištrynimą reikia patvirtinti.
  Peržiūroje `/base/:id` rodomas pavadinimas, SVG nuoroda, ar paskelbtas, SVG su
  sunumeruotais kalibravimo taškais ir jų aprašymais (aprašymai dar išvardijami sąraše po
  žemėlapiu; SVG atsisiunčiamas naršyklėje, kad
  būtų žinomas jo `viewBox`), regionų skaičius ir lentelė su kodais bei pavadinimais.
  Iš jos galima redaguoti, ištrinti (grįžtama į sąrašą) arba grįžti į sąrašą.
  Kūrimo puslapio `/base/new` langai perjungiami ta pačia juosta kaip `/map/new`. Veikia šaltinio, kalibravimo,
  legendos (dviem kampais pažymima legendos sritis, pažymima geltonai kaip `/map/new`,
  nepažymėjus naudojamas visas žemėlapis,
  ir įrašomi tarpais atskirti specialieji rašmenys),
  peržiūros (peržiūroje galima keisti regionų pavadinimus; ištrintas pavadinimas
  pakeičiamas pradiniu; regionai žemėlapyje piešiami virš SVG iš jų `path`, pats SVG į
  puslapį neįterpiamas) ir išsaugojimo langai. Šaltinio lange SVG atsisiunčiamas ir išnagrinėjamas naršyklėje (todėl jo
  serveris turi leisti CORS), o regionai randami pagal regex, taikomą `path` id: regiono kodas yra visa regex atitikta id dalis.
  Būsena laikoma bendrame kontekste. Išsaugojimo lange rodoma
  santrauka ir pasirenkama, ar pagrindas paskelbtas. Išsaugoti galima iš bet kurio lango
  (žr. skyrių „Išsaugojimas“). `POST /base/new` patikrina duomenis tomis pačiomis
  taisyklėmis ir vienoje transakcijoje įrašo pagrindą su regionais. Išsaugojus naršyklė nukreipiama į
  `/base/:id`.
  `/base/:id/edit` naudoja tuos pačius
  langus ir būseną, o išsaugotus duomenis gauna per `params`.
  Regex nesaugomas, todėl regionų kontūrai randami pagal išsaugotus kodus `path` id:
  pirmiausia imami id, kurių pradžia iki kodo sutampa su daugumos regionų, o kiti –
  tik tiems kodams, kurių taip nerasta.
  Išsaugotus taškus galima atkurti; keičiant taškus
  pagrindo, kurį naudoja vartotojų žemėlapiai, paprašoma patvirtinimo.
  `PUT /base/:id` pakeičia pavadinimą, taškus, paskelbimą, legendos sritį, specialiuosius
  rašmenis ir regionų pavadinimus; SVG nuorodos ir regionų kodų keisti neleidžia.
- `routes/landing/` - pagrindinis puslapis (`/`), pasiekiamas visiems: žemėlapių sąrašas
  kairėje ir pasirinkto žemėlapio vaizdas (`MapViewer` iš `MapView.tsx`) dešinėje. Iš
  pradžių rodomas numatytasis žemėlapis (žr. „Numatytieji žemėlapiai ir pagrindas“). Sąrašas rikiuojamas pagal kodą (be kodo –
  gale), tada pagal pavadinimą; neprisijungusiems rodomi tik paskelbti. Sąraše
  rodomas tik kodas, pavadinimas ir „Numatytasis“ ženklelis. Virš jo – paieška, pagrindo
  išskleidžiamas sąrašas (`BaseFilter.tsx`, su žemėlapių skaičiumi), žymų varnelės
  (`TagFilter.tsx`) ir rodomų žemėlapių skaičius. Paieška
  (naršyklėje) ieško pavadinime, kode, žymose ir legendos reikšmėse, neskirdama didžiųjų
  raidžių ir nepaisydama formatavimo žymų; sąraše visada tik vieno pagrindo žemėlapiai
  (pradžioje – rodomo žemėlapio, o `/group` – numatytojo arba pirmo sąraše), tad „Rodoma X iš
  Y“ skaičiuojama pagrinde. Papildomai galima atrinkti pagal žymas: pažymėjus kelias,
  rodomi žemėlapiai, turintys bent vieną iš jų. Siūlomos
  pasirinkto pagrindo žymos (ir jau pažymėtos), o „Išvalyti“ jas atžymi. Abu sąrašai
  užsidaro kaip dalijimosi langelis (`common/useDismiss.ts`).
  Pasirinkto žemėlapio duomenys gaunami iš `GET /map/:id/json` (tos pačios matomumo
  taisyklės kaip `/map/:id`). Nepavykus įkelti, dar kartą spustelėjus tą patį
  žemėlapį bandoma iš naujo. `/map/:id` yra tas pats puslapis su iš anksto pasirinktu
  žemėlapiu (nerastas ar neprisijungusiems nepaskelbtas – 404), o pasirinkus žemėlapį
  sąraše adresas pasikeičia į jo `/map/:id`.
- `routes/group/` - persidengimai: kelių to paties pagrindo žemėlapių duomenys viename
  žemėlapyje, pasiekiami visiems. `/group` (`Groups.tsx`) – tas pats sąrašas ir filtrai kaip
  pagrindiniame puslapyje (`landing/MapBrowser.tsx`), tik galima pasirinkti kelis
  žemėlapius; pasirinkus pirmąjį, kitų pagrindų žemėlapiai paslepiami.
  Kiekvienas skirtingas regiono reikšmių derinys (`groupCombos.ts`), imant po vieną
  kiekvieno žemėlapio reikšmę, nudažomas atskira spalva (`comboColor.ts`), pradedant nuo
  dažniausio; regionas, turintis kelias to paties žemėlapio reikšmes, dryžuojamas kelių
  derinių spalvomis. Virš kortelės rodoma antraštė
  (`GroupHeader.tsx`): kiekvieno žemėlapio kodas (jei kodo nėra – pavadinimas; pavadinimas
  matomas ir užvedus pelę) su mygtuku „×“ ir „Išvalyti visus“ pirmoje eilutėje, o rodinio
  perjungiklis „Deriniai“ / „Panašumas“ ir dalijimosi veiksmai – antroje. Įterpimui skirtame puslapyje antraštės nėra.
  Žemėlapis, neturintis regione reikšmės, žymimas `∅`.
  Langelyje „Reikšmės“ pažymėjus derinius rodomi regionai,
  turintys bent vieną iš jų (ARBA, ne IR kaip `/map/:id`), dryžiuojant, kaip `/map/:id`, tik pažymėtų derinių
  spalvomis, o spustelėjus regioną –
  visų pasirinktų žemėlapių reikšmės. Jei visi pasirinkti žemėlapiai
  turi tą pačią įkeltos nuotraukos nuorodą (`sharedPhoto.ts`), abiejuose rodiniuose yra
  toks pat slankiklis kaip `/map/:id`, o pagrindas transformuojamas kaip pirmajame
  žemėlapyje; reikšmė išlieka keičiant žemėlapius ir rodinį. Kitaip nuotrauka nerodoma ir
  pagrindas netransformuojamas, kaip ir SVG faile. Dalijimosi adresai (`:maps` – žemėlapių id, atskirti kableliais):
  `/overlay/:maps/json` (su CORS), `…/svg`,
  `/overlay/:maps` ir `…/embedded`. `/overlay/:maps` yra `/group` puslapis su iš anksto pasirinktais
  žemėlapiais; jame nerasti, neprisijungusiems nepaskelbti ir kito nei pirmojo pagrindo
  žemėlapiai praleidžiami. Kituose adresuose dėl tokio žemėlapio grąžinama 404. 404
  grąžinama ir tada, kai žemėlapių daugiau nei 6 arba derinių daugiau nei 500 (`/overlay/:maps`
  puslapis vietoj to parodo pranešimą), kad viena užklausa neapkrautų serverio (tai galioja tik derinių
  rodiniui). Netilpusi SVG
  legendos dalis nukerpama.
  Antrasis rodinys – „Panašumas“ (`RegionViewer.tsx`): spustelėtas punktas tampa pagrindiniu,
  o kiekvienas punktas nudažomas cividis gradientu (`cividis.ts`) pagal tai, keliuose
  žemėlapiuose jis turi bent vieną tokią pat reikšmę kaip pagrindinis (`regionScores.ts`;
  žemėlapis, kuriame pagrindinis punktas reikšmės neturi, neskaičiuojamas). Jei pagrindinis
  punktas reikšmės neturi nė viename žemėlapyje, skaičiuojama, keliuose žemėlapiuose jos
  neturi ir kitas punktas. Gradientas
  eina nuo 0 iki pagrindinio punkto sumos. Žemėlapių skaičius neribojamas, bet suma gali būti
  daugiausia 255 (256 skirtingos reikšmės): didesnės pagrindinio punkto adresai grąžina 404.
  Pasirinktas punktas abiejuose rodiniuose išlieka pridedant ar pašalinant žemėlapius ir
  atžymimas tik pašalinus paskutinį.
  Duomenys – `/similarity/:maps/json`, dalijimosi adresai (`:region` – punkto id):
  `/similarity/:maps/:region/json`, `…/svg`, `/similarity/:maps/:region` ir
  `…/embedded`. `/similarity/:maps/:region` yra `/group` puslapis su pasirinktais žemėlapiais ir
  punktu, o `/similarity/:maps` – be punkto. Nepasirinkus punkto (arba kai jo suma per didelė), siūlomas tik
  `/similarity/:maps/json`. Seni adresai `/group/:maps/all…` ir `/group/:maps/…` tebeveikia
  ir atiduoda tą patį, ką ir nauji.
- Numatytieji žemėlapiai ir pagrindas: kiekvienas pagrindas turi daugiausia vieną
  numatytąjį žemėlapį, o sistema – vieną numatytąjį pagrindą
  (`user_maps.is_default`, `map_bases.is_default`, unikalumą užtikrina duomenų bazė).
  Juos nustato tik `admin` mygtuku „Nustatyti numatytuoju“ sąrašuose `/map/list`
  (`PUT /map/:id/default`, tik paskelbtas žemėlapis) ir `/base/list`
  (`PUT /base/:id/default`, tik pagrindas su paskelbtu žemėlapiu); `editor` mato tik
  ženklelį „Numatytasis“.
  Pagrindinio puslapio sąraše ženklelis matomas visiems, o `/group` jo nerodo. Nustatytą galima tik pakeisti kitu. Ištrynus ar paslėpus
  numatytąjį žemėlapį, o pagrindui netekus paskutinio paskelbto žemėlapio, žymė
  panaikinama (duomenų bazės trigeriais). Kopija žymės nepaveldi.
  `/` atveria numatytojo pagrindo numatytąjį žemėlapį (adresas lieka `/`), o
  filtre pasirinkus pagrindą – jo numatytąjį; pagrindui be jo – pirmą paskelbtą.
  Pasirinkus pagrindą be paskelbtų žemėlapių, rodomas tas pats
  žemėlapis. Nesant numatytojo pagrindo, `/` rodo pirmą sąrašo žemėlapį.
  `/map/:id` nuo numatytųjų nepriklauso.
- `routes/404/NotFound.tsx` - 404 puslapio komponentas.
- `routes/500/InternalServerError.tsx` - 500 puslapio komponentas.
- `styles/main.css` - bendri stiliai, pasiekiami adresu `/styles/main.css`.

## Išsaugojimas

Kuriant, kopijuojant ir redaguojant žemėlapį ar pagrindą, mygtukas „Išsaugoti“ visada
rodomas šalia žingsnių (`common/SaveBar.tsx`). Kol ko nors trūksta, jis neaktyvus, o šalia
yra mygtukas „Trūksta: N“, išskleidžiantis, ko trūksta. Ten pat rodoma būsena: yra neišsaugotų pakeitimų, išsaugota arba
išsaugoti nepavyko. Naujas žemėlapis ar pagrindas išsaugojus atveriamas savo puslapyje, o
redaguojant ir išsaugant kopiją liekama tame pačiame lange. Saugant negalima nei keisti lango, nei pildyti jo
laukų.

## Išdėstymas

Plačiuose ekranuose žemėlapių puslapiai (peržiūros, persidengimai, derinimas, dažymas,
peržiūra, pagrindo langai su žemėlapiu) užima visą lango aukštį: poraštė slepiama,
žemėlapis užima visą laisvą vietą, o valdikliai ir informacija – dešiniajame skydelyje
(dažymo lange kairėje lieka tik siaura įrankių juosta).

Peržiūrų, persidengimų ir dažymo puslapiuose tarp antraštės, žemėlapio ir skydelių nėra
tarpų – juos skiria tik linijos. Mastelis rodomas ant žemėlapio viršuje kairėje, nuotraukos
slankiklis – apačioje kairėje, o dažymo lange dar įrankio pavadinimas viršuje dešinėje ir
„× Išvalyti žymėjimą“ apačioje dešinėje.

Kūrimo ir redagavimo puslapiuose antraštė yra viena eilutė (`common/StepBar.tsx`): kodas,
pavadinimas, žingsniai, būsena ir „Išsaugoti“. Užpildytas žingsnis (išskyrus atvertą)
pažymimas „✓“ vietoj numerio: derinimas – pasirinktas pagrindas ir paveikslo nuoroda, legenda
– pavadinimas ir unikaliai pavadintos reikšmės, dažymas – nudažytas bent vienas regionas,
informacija – kodas ir šaltiniai; pagrindo šaltinis – nuoroda, pavadinimas ir regionai,
kalibravimas – pakankamai aprašytų taškų, legenda – pažymėta sritis. Peržiūrose ir pagrindo
išsaugojimo lange pildyti nėra ko, tad jie nežymimi.

## Kortelės adrese

Jei puslapyje yra kortelės, atverta kortelė įrašoma po `#` (`routes/common/useHashTab.ts`), o
atvėrus tokį adresą ar jį pakeitus, rodoma ta kortelė. Naršyklės istorija nepildoma.
Neprieinama ar nežinoma reikšmė pakeičiama atvertos kortelės reikšme.

| Puslapis                               | Reikšmės                                                  |
| -------------------------------------- | --------------------------------------------------------- |
| `/map/new`, `…/:id/copy`, `…/:id/edit` | `#adjust`, `#legend`, `#painting`, `#preview`, `#save`    |
| `/base/new`                            | `#source`, `#calibration`, `#regions`, `#legend`, `#save` |
| `/base/:id/edit`                       | `#calibration`, `#regions`, `#legend`, `#save`            |
| `/group` (nieko nepasirinkus)          | `#combos`, `#similarity`                                  |

Juodraštis į adresą neįrašomas, tad `/map/new` ir `/base/new` atvėrus iš naujo rodoma pirma
kortelė.

## Pasirinkti žemėlapiai adrese

Pasirinkus žemėlapius sąraše, adresas pakeičiamas neperkraunant puslapio ir nepildant
naršyklės istorijos (`routes/common/address.ts`), tad pasirinkimas išlieka perkrovus
puslapį ar grįžus atgal, o toks adresas atveria tą patį vaizdą su sąrašu.

| Vaizdas                     | Adresas                     |
| --------------------------- | --------------------------- |
| Pasirinktas žemėlapis       | `/map/:id`                  |
| Žemėlapis su punktu         | `/map/:id/:region`          |
| Persidengimų deriniai       | `/overlay/:maps`            |
| Deriniai su punktu          | `/overlay/:maps/:region`    |
| Panašumas be punkto         | `/similarity/:maps`         |
| Panašumas su punktu         | `/similarity/:maps/:region` |
| `/group` nieko nepasirinkus | `/group#combos` ir kt.      |

Pasirinktas punktas įrašomas ir į „Tiesioginę nuorodą“; SVG, JSON ir įterpimo kodas lieka
be jo, išskyrus „Panašumo“ rodinį. Pagrindiniame puslapyje pasirinkus kitą žemėlapį punktas
atžymimas.

Siauruose ekranuose, atvėrus adresą su pasirinkimu, žemėlapis rodomas virš sąrašo.

## Dažymo langas

`/map/new`, `/map/:id/copy` ir `/map/:id/edit` regionai dažomi tame pačiame lange
(`PaintingWindow.tsx`): kairėje įrankių juosta, viduryje žemėlapis, dešinėje paletė ir rankinio
redagavimo skydelis. Virš žemėlapio, kai įkelta nuotrauka, yra toks pat slankiklis kaip
žiūryklėje, tik iš pradžių ties 50 %. Regionas gali turėti kelias reikšmes, tada jis dryžuojamas.

### Paletė

Paspaudus reikšmę paletėje (`Palette.tsx`), ji tampa aktyvi. Prie kiekvienos rodomas jos
regionų skaičius ir akies mygtukas, o skaitiklis rodo nudažytus / visus regionus.

Režimas lemia, ką daro teptukas ir trintukas (bei „Pažymėti visus“ ir „Nužymėti visus“):

| Režimas   | Teptukas                             | Trintukas                             |
| --------- | ------------------------------------ | ------------------------------------- |
| „Dalinis“ | prideda aktyvią reikšmę, kitos lieka | pašalina aktyvią reikšmę, kitos lieka |
| „Pilnas“  | palieka tik aktyvią reikšmę          | pašalina visas reikšmes               |

Paslėpta reikšmė nerodoma dažymo žemėlapyje ir jos nepaiso stebuklinga lazdelė. Slėpimas
duomenų nekeičia, o „Pilnas“ režimas paslėptų reikšmių nepašalina. Kol aktyvi reikšmė
paslėpta, ja dažyti negalima, o trinti galima tik „Pilnu“ režimu.

„Pažymėti visus“ ir „Nužymėti visus“ taikomi visiems regionams, nepaisant žymėjimo. Prieš
pašalinant kitas reikšmes arba keičiant reikšmę, kurią turi tik dalis regionų, paprašoma
patvirtinimo.

### Įrankiai

Vienu metu aktyvus tik vienas įrankis (`Toolbar.tsx`), jo pavadinimas rodomas virš
žemėlapio.

- „Stumdymas“ (pasirinktas iš pradžių) – tempiant stumdomas žemėlapis, regionai
  nedažomi ir nežymimi.
- „Teptukas“ ir „Trintukas“ – spustelėjus regioną arba tempiant per regionus.
- „Stebuklinga lazdelė“ – pažymi spustelėtą regioną ir visus per kaimynus su juo
  susisiekiančius regionus, kurių matomų reikšmių rinkinys toks pat (tvarka nesvarbi).
  Regionas be matomų reikšmių laikomas tuščiu.
- „Lasas“ – kilpa brėžiama tempiant ir užsidaro atleidus pelę.
- „Daugiakampis“ – taškai dedami spustelėjimais. Regionai pažymimi nuo trečio taško, o
  brėžimas baigiamas spustelėjus pirmąjį tašką arba dukart.

Lasas ir daugiakampis pažymi regionus, kurių centras yra kilpos viduje
(`useLoopDrawing.ts`, `selectionLoop.ts`).

Kaimynais (`regionNeighbours.ts`, `pathPoints.ts`) laikomi regionai, turintys bendrą
sieną; susilietimas vien kampu nesiskaito. Maži tarpai tarp SVG kontūrų ryšio nenutraukia:
leistinas tarpas yra 3 % tipinio (medianinio) regiono dydžio.

### Žymėjimas

Lasas, daugiakampis ir stebuklinga lazdelė regionus tik pažymi, bet nedažo. Kol yra
žymėjimas, teptukas ir trintukas veikia tik jo viduje. Laso ir daugiakampio kilpa
rodoma punktyru tik kol brėžiama: atleidus pelę ar užbaigus daugiakampį ji paslepiama.
Pažymėti regionai apvedami, o kai jų keli, bendros jų sienos neapvedamos – lieka tik visos
grupės kontūras (`selectionBorders.ts`). Tas pats galioja iš kelių kontūrų sudarytam regionui, taip pat ir
žiūryklėse. Naujas žymėjimas pakeičia
ankstesnį, o mygtukas „× Išvalyti žymėjimą“ jį panaikina. Pakeitus regionų reikšmes ar
jas paslėpus, pažymėti regionai nesikeičia.

### Rankinis redagavimas

Skydelyje (`RegionSearch.tsx`) regionai ieškomi pagal numerį arba pavadinimą, o jų
reikšmės žymimos varnelėmis. Varnelės tik prideda arba nuima reikšmę, nepaisydamos režimo;
paslėptų reikšmių keisti negalima.

- „Vienas regionas“ – pasirinktas regionas, tarp regionų pereinama mygtukais „Ankst.“ ir
  „Kitas“.
- „Daug regionų“ – varnelė pažymėta, kai reikšmę turi visi pasirinkti regionai, ir
  neapibrėžta, kai tik dalis.

Pažymėjus kelis regionus įrankiu, atveriamas „Daug regionų“ rodinys, vieną – „Vienas
regionas“. Skydelyje rodomas pažymėtų regionų skaičius ir kodai, o pašalinus regioną iš
sąrašo, jis pašalinamas ir iš žymėjimo.

### Atšaukimas ir pakartojimas

Mygtukais „Atšaukti“ ir „Pakartoti“ (`paintHistory.ts`) grąžinami dažymo pakeitimai. Vienas
teptuko ar trintuko brūkšnys arba vienas masinis pakeitimas yra vienas žingsnis. Naujas
pakeitimas po atšaukimo išvalo pakartojimo žingsnius, o pakeitus pagrindą istorija
išvaloma visa. Istorija neišsaugoma.

Šalinant legendos reikšmę, kuria nudažytas bent vienas regionas, paprašoma patvirtinimo
ir nurodoma, kiek regionų jos neteks. Pašalinimo atšaukti negalima.

## Nėra duomenų

Jei žemėlapyje yra bent vienas nenudažytas regionas, paskutinė legendos eilutė yra „Nėra
duomenų“, o tokie regionai žemėlapyje dryžuojami pilkai (`noData.ts`). Tai rodoma peržiūroje,
žiūryklėje, įterpimui skirtame puslapyje ir SVG; eilutę galima pažymėti kaip ir kitas. Tai nėra
legendos reikšmė: ja negalima dažyti, jos negalima pervadinti ar pašalinti, o tokie regionai
nelaikomi nudažytais.

Rodymas įjungtas iš pradžių (ir seniems žemėlapiams), o išjungiamas varnele legendos lange
(`user_maps.show_no_data`), pvz., izoglosių žemėlapiams. JSON pateikiama tik `showNoData`
reikšmė.

Persidengimų deriniuose dryžuojami regionai, kurie nenudažyti visuose pasirinktuose
žemėlapiuose, jei rodymas įjungtas visuose juose. Derinių pavadinimuose ir pasirinkto punkto
reikšmėse lieka `∅`. „Panašumo“ rodinyje „Nėra duomenų“ nerodoma.

## Mastelis ir stumdymas

Visuose žemėlapio vaizduose (`useZoom.ts`, taip pat vedlio peržiūroje ir žymint legendos
sritį) mastelį keičia ir pelės ratukas:
artinama ties žymekliu, o puslapis tuo metu neslenka. Tempiant pele žemėlapis
stumdomas bet kuriuo masteliu (dalis jo visada lieka matoma), ir toks tempimas nelaikomas
paspaudimu. Slinkties juostų nėra – poslinkis taikomas CSS `translate`, o mygtukas „100%“
grąžina žemėlapį į pradinę vietą.
Keičiant mastelį rėmo aukštis nekinta; pakeitus lango dydį jis perskaičiuojamas. Pakeitus
pagrindą, mastelis ir poslinkis atstatomi. Viduriniu
pelės mygtuku stumdoma visada, o dažymo lange kairiuoju – tik pasirinkus „Stumdymas“.

## Pažymėtų regionų paryškinimas

Dažymo lange ir žiūryklėse (`/map/:id`, pagrindiniame, persidengimų ir įterpimui skirtuose
puslapiuose) pažymėti regionai paryškinami pulsuojančiu pusiau permatomu fonu (`RegionGlow`
faile `svgHelpers.tsx`, `.region-glow` faile `main.css`). Sugeneruotuose SVG failuose jo
nematyti.

## Duomenų srautas

1. `src/build.ts` perskaito `pageEntries`, sugeneruoja `out/entries/<jsPathname>.js`
   ir sukuria `out/client/<jsPathname>.js`.
2. `src/server.ts` perduoda `routes` tiesiai `Bun.serve`; `/client/:file` prieš išduodamas
   failą patikrina to puslapio `guard(req)`; jei jis nepraleidžia, grąžinamas 404.
3. HTML inline skriptas importuoja tik to puslapio `/client/<jsPathname>.js`, perskaito
   `globalThis.params` (apvalkalas – `globalThis.viewer`) ir atvaizduoja komponentą į `#root`.

## Duomenų bazė

Paleidžiant serverį sukuriama (jei jos nėra) ir atnaujinama `out-db/database.db`
(kelią galima pakeisti per `Bun.env.dbPath`). Migracijos yra `/migrations` kataloge,
numeruojamos iš eilės (`001_initial.sql`, `002_….sql`), o pritaikyta versija saugoma
`PRAGMA user_version`. Visos trūkstamos migracijos vykdomos vienoje transakcijoje, tad
klaidos atveju duomenų bazė nepasikeičia. Migracijų metu `foreign_keys` išjungiami, kad
perkuriant lentelę nedingtų susiję įrašai; prieš įrašant pakeitimus visos nuorodos
patikrinamos su `PRAGMA foreign_key_check`.

### Prisijungimas

Vartotojai ir sesijos saugomi duomenų bazėje. Sesija galioja savaitę nuo paskutinio
naudojimo (pratęsiama ne dažniau kaip kartą per minutę), saugoma tik jos žetono maiša, o pasibaigusios sesijos nebegalioja ir ištrinamos prisijungiant bei
paleidžiant serverį. Jei paleidžiant serverį nėra nė vieno
`admin` vartotojo, jis sukuriamas iš `.env` kintamųjų `ADMIN_USERNAME` ir
`ADMIN_PASSWORD` (slaptažodis išsaugomas tik kaip argon2id hash; `.env` faile jis
rašomas viengubose kabutėse, o `$` jame – kaip `\$`; jame negali būti `'` ir jis negali
baigtis `\`). Jei kurio nors trūksta arba vardą jau užėmė ne administratorius, serveris
nepasileidžia. Kai administratorius jau yra, šie kintamieji ignoruojami.

## Komandos

- `bun check` - tipų patikra.
- `bun test` - testai (`/test` katalogas atspindi `src` struktūrą).
- `bun test --coverage` - padengimo ataskaita.
- `bun src/server.ts` arba `bun --hot src/server.ts` - serveris (portas iš `Bun.env.port`,
  numatytasis `3000`).
