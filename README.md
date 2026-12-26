# Baigiamasis bakalauro darbas

[![Tests](https://github.com/Voldemortas/bakalauras2027/actions/workflows/test.yml/badge.svg?branch=master)](https://github.com/Voldemortas/bakalauras2027/actions/workflows/test.yml)
[![Coverage: lines](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/Voldemortas/a143dc3bb4fc17fcff8a5a7a232004a1/raw/bakalauras2027-coverage-lines.json)](https://github.com/Voldemortas/bakalauras2027/actions/workflows/test.yml)
[![Coverage: functions](https://img.shields.io/endpoint?url=https://gist.githubusercontent.com/Voldemortas/a143dc3bb4fc17fcff8a5a7a232004a1/raw/bakalauras2027-coverage-functions.json)](https://github.com/Voldemortas/bakalauras2027/actions/workflows/test.yml)

## Tematika

Baigiamoji darbo tema yra kalbinių žemėlapių nuotraukų skaitmenizacija ir suskaitmenintų duomenų agregacija bei
pateikimas vartotojui.

## Tikslas

Pagrindiniai projekto tikslai:

- Turėti internetinį puslapį, kurio pagalba būtų galima skaitmenizuoti žemėlapių duomenis (su ribota prieiga)
- Turėti puslapius, kuriuose būtų galima peržiūrėti suskaitmenintus žemėlapius
- Turėti galimybę peržiūrėti agreguotus duomenis (pavyzdžiui peržiūrėti visus persidengčius taškus pagal legendas iš
  skirtingų žemėlapių), tiek žemėlapio formatu, tiek pateiktus JSON formatu.
- Sukurti būdą, kuris leistų įterpti jau sugenuortus žemėlapius ir jų pjūvius į nesusijusius puslapius.

## Duomenys

Projektui naudojami duomenys yra tarminių žemėlapių nuotraukos iš
[Lietuvių kalbos instituto atvirųjų duomenų platformos](https://atviri-duomenys.lki.lt/).
![Žemėlapio pavyzdys](https://images.andriaus.lt/images/50e526a6-c4d8-49c9-bdce-07eb4feb523a/1301x962.webp)
Žemėlapio pavyzdys

Kiekviename žemėlapyje yra virš 700 kalbinių punktų, kurie naudojant įvairius raštus būna pažymėti pagal legendą.

### Naudojimo sąlygos

Naudojami duomenys atverti pagal [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.lt)
licenciją, todėl šiame projekte juos leidžiama naudoti ir dalintis. Naudojant duomenis nurodoma LKI atvertų duomenų
autorystė, pateikiama nuoroda į licenciją ir pažymimi atlikti pakeitimai (jei jų yra).

## Susiję projektai

Suskaitmenizuoti žemėlapiai taip pat yra pasiekimi ir
[Lietuvių kalbos instututo svetainėje](https://gis.lki.lt/portal/apps/experiencebuilder/experience/?id=7207c67234e14cf78e1e2384e408cc3a),
tačiau juos galima tik peržiūrėti akimis atskirai po vieną - nėra galimybių perdengti kelių žemėlapių ar operuoti
duomenis laisvai.

## Projekto struktūra ir implementacija

Projektas yra vystomas iteracijomis pagal [planą](https://github.com/users/Voldemortas/projects/5/views/1) ir kiekviena
užduotis yra padaroma savo branch'e, tada sumerg'inama į masterį

### Paleidimas

Prieš pirmą kartą paleidžiant serverį, projekto šakniniame `.env` faile reikia nurodyti
pirmojo administratoriaus duomenis:

```
ADMIN_USERNAME=admin
ADMIN_PASSWORD=pakeisk-mane
```

Slaptažodį rašykite viengubose kabutėse ir prieš kiekvieną `$` ženklą rašykite `\`, pvz.,
`ADMIN_PASSWORD='Pa\$word#1'`. Be kabučių viskas nuo `#` atmetama, o be `\` `Bun` tai, kas
eina po `$`, palaikys kintamuoju. Slaptažodyje negali būti `'` ženklo ir jis negali baigtis
`\`.

Tada:

```
bun install
bun run dev
```

Administratorius sukuriamas tik tada, kai duomenų bazėje nėra nė vieno, todėl vėliau šių
kintamųjų nebereikia.

### Failų struktūra

```
/docs - įvairios diagramos ir dokumentacija
/src - kodas
```

<!--
## Live peržiūra
Gyvai projektą galima peržiūrėti [https://bakalaurinis.andriaus.lt]
-->

<!--
## Naudojamos technologijos ir bibliotekos:

* [bun](https://bun.sh) (v 1.5.0)
* [typescript](https://www.typescriptlang.org/) (v 7.1.0)
* [sqlite](https://www.sqlite.org/releaselog/3_55_0.html) (v. 3.55.0)
* [react](https://react.dev/) (v 19.3)
--->

---

Andrius Simanaitis, 2026-2027
