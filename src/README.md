# /src

Šiame kataloge yra projekto kodas (`Bun` + `React` aplikacija).

Aplikacija atvaizduojama kliento pusėje (be SSR ir be hidratacijos). Kiekvienas puslapis
grąžinamas kaip statinis HTML karkasas, o React paketas naršyklėje paleidžiamas kaip
modulis ir atvaizduoja puslapio komponentą į `<div id="root">`. Užklausos metu gauti
duomenys į puslapį perduodami per `globalThis.params` skriptą, o sugeneruotas kliento
įėjimo taškas pagal `page` reikšmę parenka tinkamą komponentą.

## Struktūra

- `server.ts` — `Bun` serveris: maršrutų prijungimas, 404 atsakymas ir portas iš
  `Bun.env.port` (numatytasis `3000`).
- `build.ts` — sugeneruoja `out/client-entry.jsx` pagal maršrutų lentelę ir su
  `Bun.build` sukuria `out/client.js`. `react`, `react-dom` ir `react/jsx-runtime`
  nėra įdedami į paketą (external), o HTML import žemėlapis juos nukreipia į esm.sh.
- `routes/routes.ts` — vienintelė maršrutų lentelė: kelias → HTTP metodas →
  `{component, getParams}`. `component` yra kelias iki komponento nuo projekto šaknies.
- `routes/types.ts` — bendri maršrutų tipai (`PageRoute`, `RouteMethods` ir pan.).
- `routes/common/` — bendri pagalbiniai moduliai:
  - `html.ts` — `renderHtml` (HTML karkasas su pasirenkamais `params` ir `script`),
    `cssLink`, `inlineScript`.
  - `renderReact.tsx` — `renderReact` (sukuria puslapio apdorotoją, perduoda parametrus,
    pagauna klaidas ir grąžina 500) ir `renderStatic` (statiniam klaidos puslapiui
    sugeneruoti).
  - `responses.ts` — `htmlResponse`, `cssResponse`, `jsResponse`, `fileResponse`.
  - `importMap.ts` — import žemėlapio HTML fragmentas išoriniams React moduliams.
  - `pageName.ts` — iš komponento kelio išveda puslapio pavadinimą.
  - `defineRoutes.ts` — paverčia maršrutų lentelę `Bun.serve` maršrutų objektais.
- `routes/landing/Landing.tsx` — pagrindinio puslapio (`/`) komponentas.
- `routes/example/Example.tsx` — pavyzdinio puslapio (`/example`) komponentas.
- `routes/404/NotFound.tsx` — 404 puslapio komponentas.
- `routes/500/InternalServerError.tsx` — 500 puslapio komponentas.
- `styles/main.css` — bendri stiliai, pasiekiami adresu `/styles/main.css`.

## Duomenų srautas

1. `src/build.ts` perskaito `src/routes/routes.ts`, sugeneruoja `out/client-entry.jsx`
   (kiekvienam maršruto komponentui sukuriamas importas ir įrašas registre) ir sukuria
   `out/client.js`.
2. `src/server.ts` per `renderRoutes(routes)` sukuria maršrutų apdorotojus. Kiekvienas
   apdorotojas iškviečia maršruto `getParams` (jei yra), priduria `{page}` (išvestą iš
   komponento kelio) ir grąžina HTML su įterptu kliento skriptu.
3. Kliento įėjimo taškas perskaito `globalThis.params`, pagal `page` suranda komponentą
   ir jį atvaizduoja, likusius parametrus perduodamas kaip props.

## Komandos

- `bun check` — tipų patikra.
- `bun test` — testai (`/test` katalogas atspindi `src` struktūrą).
- `bun test --coverage` — padengimo ataskaita.
- `bun src/server.ts` arba `bun --hot src/server.ts` — serveris (portas iš `Bun.env.port`,
  numatytasis `3000`).

`src/routes/routes.ts` yra pašalintas iš padengimo ataskaitos per `bunfig.toml`
(`coveragePathIgnorePatterns`).
